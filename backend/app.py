import os
import uuid
import jwt
from functools import wraps
from datetime import datetime, timedelta, timezone
from pathlib import Path
from flask import Flask, request, jsonify, send_file
from flask_cors import CORS

from config import Config, BASE_DIR
from database import (
    init_db,
    authenticate_admin,
    get_active_crypto_key,
    get_crypto_key_by_id,
    get_all_crypto_keys,
    rotate_crypto_key,
    save_certificate,
    get_certificate_by_id,
    get_all_certificates,
    revoke_certificate,
    log_verification,
    get_verification_logs,
    get_dashboard_metrics,
    get_db
)
from crypto_engine import CryptoEngine
from pdf_generator import generate_qr_code, generate_certificate_pdf

FRONTEND_DIST = BASE_DIR.parent / "frontend" / "dist"

app = Flask(
    __name__,
    static_folder=str(FRONTEND_DIST / "assets") if (FRONTEND_DIST / "assets").exists() else None,
    static_url_path="/assets"
)
app.config.from_object(Config)

# Enable CORS for frontend Vite dev server (e.g. localhost:5173, localhost:3000, 127.0.0.1:*)
CORS(app, resources={r"/api/*": {"origins": "*"}}, supports_credentials=True)

# ----------------- JWT Authentication Decorator ----------------- #

def admin_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        auth_header = request.headers.get("Authorization", "")
        if not auth_header or not auth_header.startswith("Bearer "):
            return jsonify({"error": "Authorization token required"}), 401
        
        token = auth_header.split(" ")[1]
        try:
            payload = jwt.decode(token, Config.JWT_SECRET, algorithms=["HS256"])
            request.current_user = payload
        except jwt.ExpiredSignatureError:
            return jsonify({"error": "Session expired. Please log in again."}), 401
        except jwt.InvalidTokenError:
            return jsonify({"error": "Invalid authentication token."}), 401

        return f(*args, **kwargs)
    return decorated

# ----------------- Auth Routes ----------------- #

@app.route("/api/auth/login", methods=["POST"])
def login():
    data = request.get_json() or {}
    username = data.get("username", "").strip()
    password = data.get("password", "").strip()

    if not username or not password:
        return jsonify({"error": "Username and password are required"}), 400

    admin = authenticate_admin(username, password)
    if not admin:
        return jsonify({"error": "Invalid credentials. Please verify your administrative username and password."}), 401

    payload = {
        "id": admin["id"],
        "username": admin["username"],
        "email": admin["email"],
        "full_name": admin["full_name"],
        "role": admin["role"],
        "exp": datetime.now(timezone.utc) + timedelta(hours=Config.JWT_EXPIRY_HOURS)
    }
    token = jwt.encode(payload, Config.JWT_SECRET, algorithm="HS256")

    return jsonify({
        "message": "Authentication successful",
        "token": token,
        "user": admin
    })

@app.route("/api/auth/me", methods=["GET"])
@admin_required
def get_current_user():
    return jsonify({"user": request.current_user})

# ----------------- Dashboard & Analytics Routes ----------------- #

@app.route("/api/dashboard/stats", methods=["GET"])
def dashboard_stats():
    metrics = get_dashboard_metrics()
    active_key = get_active_crypto_key()
    metrics["active_key"] = {
        "key_id": active_key["key_id"] if active_key else None,
        "algorithm": active_key["algorithm"] if active_key else None,
        "fingerprint": active_key["fingerprint"] if active_key else None
    }
    return jsonify(metrics)

# ----------------- Certificate Issuance Routes ----------------- #

@app.route("/api/certificates/issue", methods=["POST"])
@admin_required
def issue_certificate():
    data = request.get_json() or {}
    
    required_fields = [
        "patient_name", "patient_id", "age", "vaccine_name",
        "dose_number", "vaccination_date", "healthcare_center", "healthcare_professional"
    ]
    for field in required_fields:
        if field not in data or str(data[field]).strip() == "":
            return jsonify({"error": f"Field '{field}' is required"}), 400

    # Ensure active key exists
    active_key = get_active_crypto_key()
    if not active_key:
        return jsonify({"error": "No active RSA signing key available. Please initialize or rotate a key."}), 500

    # Generate Unique Certificate ID (e.g. VAX-2026-X7B89)
    unique_suffix = uuid.uuid4().hex[:6].upper()
    cert_id = f"VAX-2026-{unique_suffix}"

    now_iso = datetime.now(timezone.utc).isoformat()

    cert_payload = {
        "certificate_id": cert_id,
        "patient_name": str(data["patient_name"]).strip(),
        "patient_id": str(data["patient_id"]).strip(),
        "age": int(data["age"]),
        "vaccine_name": str(data["vaccine_name"]).strip(),
        "dose_number": int(data["dose_number"]),
        "vaccination_date": str(data["vaccination_date"]).strip(),
        "healthcare_center": str(data["healthcare_center"]).strip(),
        "healthcare_professional": str(data["healthcare_professional"]).strip(),
        "issuer": Config.ISSUER_NAME,
        "issued_at": now_iso
    }

    # Cryptographic signing using RSA-PSS
    signed_meta = CryptoEngine.sign_certificate_data(cert_payload, active_key["key_id"])

    cert_record = {
        **cert_payload,
        "data_hash": signed_meta["data_hash"],
        "signature": signed_meta["signature"],
        "key_id": active_key["key_id"]
    }

    # Generate QR Code & PDF
    qr_path = generate_qr_code(cert_id, cert_record)
    cert_record["qr_code_path"] = qr_path

    pdf_path = generate_certificate_pdf(cert_record, active_key["fingerprint"])
    cert_record["pdf_path"] = pdf_path

    # Save to SQLite database
    save_certificate(cert_record)

    # Log issuance
    log_verification(
        cert_id=cert_id,
        method="ISSUANCE",
        result="VALID",
        recalculated_hash=signed_meta["data_hash"],
        signature_status="SIGNED",
        client_info=request.headers.get("User-Agent", "System Admin"),
        notes=f"Certificate issued by {request.current_user.get('username')}"
    )

    return jsonify({
        "message": "Certificate issued and cryptographically signed successfully",
        "certificate": cert_record,
        "canonical_json": signed_meta["canonical_json"],
        "key_fingerprint": active_key["fingerprint"],
        "pdf_url": f"/api/certificates/{cert_id}/pdf",
        "qr_url": f"/api/certificates/{cert_id}/qr"
    }), 201

# ----------------- Verification Routes ----------------- #

@app.route("/api/verify", methods=["POST"])
def verify_certificate():
    """
    Core Verification Engine:
    Accepts:
    - certificate_id: Direct lookup in database
    - qr_payload: Formatted string from scanned QR code
    - raw_certificate + signature (optional for custom offline verification)
    """
    data = request.get_json() or {}
    cert_id = data.get("certificate_id", "").strip()
    qr_payload = data.get("qr_payload", "").strip()
    method = data.get("method", "MANUAL_ID")
    client_info = request.headers.get("User-Agent", "Unknown Client")

    # If QR payload provided, parse it
    if qr_payload and not cert_id:
        # Expected formats:
        # 1. "VAXVERIFY://cert?id=VAX-2026-XXXXX&..."
        # 2. JSON string: '{"vax_id": "VAX-...", ...}'
        # 3. Direct cert_id
        if "id=" in qr_payload:
            try:
                cert_id = qr_payload.split("id=")[1].split("&")[0].strip()
            except Exception:
                cert_id = qr_payload.strip()
        elif qr_payload.startswith("{") and "vax_id" in qr_payload:
            import json
            try:
                parsed = json.loads(qr_payload)
                cert_id = parsed.get("vax_id", "")
            except Exception:
                cert_id = qr_payload.strip()
        else:
            cert_id = qr_payload.strip()

    if not cert_id:
        return jsonify({
            "result": "INVALID",
            "message": "Certificate ID or QR payload is required.",
            "error_type": "MissingIdentifier"
        }), 400

    # Retrieve certificate from database
    cert = get_certificate_by_id(cert_id)
    if not cert:
        log_verification(
            cert_id=cert_id,
            method=method,
            result="INVALID",
            signature_status="NOT_FOUND",
            client_info=client_info,
            notes="Certificate ID not registered in database"
        )
        return jsonify({
            "result": "INVALID",
            "certificate_id": cert_id,
            "message": f"Certificate '{cert_id}' was not found in the official registry. It may be fraudulent or unregistered.",
            "error_type": "NotFound"
        }), 404

    # Fetch Public Key used to sign this certificate
    key_record = get_crypto_key_by_id(cert["key_id"])
    if not key_record:
        return jsonify({
            "result": "INVALID",
            "certificate_id": cert_id,
            "message": f"Signing key '{cert['key_id']}' is not registered in the cryptographic trust store.",
            "error_type": "KeyNotFound"
        }), 500

    # Recalculate SHA-256 hash & verify RSA-PSS digital signature
    cert_dict = {
        "certificate_id": cert["certificate_id"],
        "patient_name": cert["patient_name"],
        "patient_id": cert["patient_id"],
        "age": cert["age"],
        "vaccine_name": cert["vaccine_name"],
        "dose_number": cert["dose_number"],
        "vaccination_date": cert["vaccination_date"],
        "healthcare_center": cert["healthcare_center"],
        "healthcare_professional": cert["healthcare_professional"],
        "issuer": cert["issuer"],
        "issued_at": cert["issued_at"],
        "key_id": cert["key_id"]
    }

    is_sig_valid, sig_msg, audit_details = CryptoEngine.verify_signature(
        cert_data=cert_dict,
        signature_b64=cert["signature"],
        public_key_pem=key_record["public_key_pem"]
    )

    recalculated_hash = audit_details.get("recalculated_hash", "")
    hashes_match = (recalculated_hash == cert["data_hash"])

    if not is_sig_valid or not hashes_match:
        log_verification(
            cert_id=cert_id,
            method=method,
            result="INVALID",
            recalculated_hash=recalculated_hash,
            signature_status="FAILED",
            client_info=client_info,
            notes=f"Signature verification failure: {sig_msg}"
        )
        return jsonify({
            "result": "INVALID",
            "certificate_id": cert_id,
            "message": "DIGITAL SIGNATURE FAILED: The cryptographic signature does not match the certificate data. The certificate record has been tampered with or forged.",
            "error_type": "TamperedSignature",
            "crypto_audit": {
                "stored_hash": cert["data_hash"],
                "recalculated_hash": recalculated_hash,
                "hash_match": hashes_match,
                "signature_valid": is_sig_valid,
                "key_id": cert["key_id"],
                "fingerprint": key_record["fingerprint"],
                "details": sig_msg
            }
        })

    # Check Revocation Status
    if cert["status"] == "REVOKED":
        log_verification(
            cert_id=cert_id,
            method=method,
            result="REVOKED",
            recalculated_hash=recalculated_hash,
            signature_status="AUTHENTIC_BUT_REVOKED",
            client_info=client_info,
            notes=f"Revoked certificate presented. Reason: {cert.get('revocation_reason')}"
        )
        return jsonify({
            "result": "REVOKED",
            "certificate_id": cert_id,
            "message": "CERTIFICATE REVOKED: This certificate was legitimately issued and cryptographically authentic, but has been revoked by health authorities.",
            "certificate": cert,
            "revocation": {
                "status": "REVOKED",
                "reason": cert.get("revocation_reason"),
                "revoked_at": cert.get("revoked_at"),
                "revoked_by": cert.get("revoked_by")
            },
            "crypto_audit": {
                "stored_hash": cert["data_hash"],
                "recalculated_hash": recalculated_hash,
                "hash_match": True,
                "signature_valid": True,
                "key_id": cert["key_id"],
                "fingerprint": key_record["fingerprint"],
                "algorithm": "RSA-2048 / RSA-PSS / SHA-256"
            }
        })

    # Certificate is fully VALID
    log_verification(
        cert_id=cert_id,
        method=method,
        result="VALID",
        recalculated_hash=recalculated_hash,
        signature_status="AUTHENTIC",
        client_info=client_info,
        notes="Authentic certificate and verified RSA-PSS signature"
    )

    return jsonify({
        "result": "VALID",
        "certificate_id": cert_id,
        "message": "AUTHENTIC & VERIFIED: RSA-PSS digital signature valid and SHA-256 cryptographic integrity confirmed.",
        "certificate": cert,
        "crypto_audit": {
            "stored_hash": cert["data_hash"],
            "recalculated_hash": recalculated_hash,
            "hash_match": True,
            "signature_valid": True,
            "key_id": cert["key_id"],
            "fingerprint": key_record["fingerprint"],
            "algorithm": "RSA-2048 / RSA-PSS / SHA-256",
            "canonical_json": audit_details.get("canonical_json")
        }
    })

# ----------------- Cryptography Demonstration / Playground ----------------- #

@app.route("/api/crypto/audit-tamper", methods=["POST"])
def audit_tamper():
    """
    Live Tamper Lab:
    Accepts original and modified payload, recalculates SHA-256 and tests RSA-PSS verification.
    """
    data = request.get_json() or {}
    cert_id = data.get("certificate_id")
    custom_data = data.get("modified_data", {})
    signature_b64 = data.get("signature")
    key_id = data.get("key_id")

    # If cert_id provided, fetch original
    original_cert = get_certificate_by_id(cert_id) if cert_id else None
    if not original_cert and not custom_data:
        return jsonify({"error": "Certificate ID or modified data required"}), 400

    if original_cert:
        orig_dict = {
            "certificate_id": original_cert["certificate_id"],
            "patient_name": original_cert["patient_name"],
            "patient_id": original_cert["patient_id"],
            "age": original_cert["age"],
            "vaccine_name": original_cert["vaccine_name"],
            "dose_number": original_cert["dose_number"],
            "vaccination_date": original_cert["vaccination_date"],
            "healthcare_center": original_cert["healthcare_center"],
            "healthcare_professional": original_cert["healthcare_professional"],
            "issuer": original_cert["issuer"],
            "issued_at": original_cert["issued_at"],
            "key_id": original_cert["key_id"]
        }
        # Merge custom_data over orig_dict so unedited/system fields are preserved
        custom_data = {**orig_dict, **custom_data}
        signature_to_test = signature_b64 or original_cert["signature"]
        signing_key_id = key_id or original_cert["key_id"]
    else:
        orig_dict = data.get("original_data", {})
        signature_to_test = signature_b64
        signing_key_id = key_id

    # Get Public Key
    key_record = get_crypto_key_by_id(signing_key_id) or get_active_crypto_key()
    pub_pem = key_record["public_key_pem"] if key_record else None

    # 1. Evaluate Original
    orig_bytes, orig_json, _ = CryptoEngine.canonicalize_data(orig_dict)
    orig_hash = CryptoEngine.compute_sha256(orig_bytes)
    orig_valid, orig_msg, _ = CryptoEngine.verify_signature(orig_dict, signature_to_test, public_key_pem=pub_pem)

    # 2. Evaluate Modified Data
    mod_bytes, mod_json, mod_dict = CryptoEngine.canonicalize_data(custom_data)
    mod_hash = CryptoEngine.compute_sha256(mod_bytes)
    mod_valid, mod_msg, mod_audit = CryptoEngine.verify_signature(custom_data, signature_to_test, public_key_pem=pub_pem)

    # Calculate field diffs
    diffs = []
    for k, v in mod_dict.items():
        orig_val = orig_dict.get(k)
        if str(orig_val) != str(v):
            diffs.append({
                "field": k,
                "original": orig_val,
                "modified": v
            })

    return jsonify({
        "original": {
            "canonical_json": orig_json,
            "sha256": orig_hash,
            "signature_valid": orig_valid,
            "status_message": orig_msg
        },
        "modified": {
            "canonical_json": mod_json,
            "sha256": mod_hash,
            "signature_valid": mod_valid,
            "status_message": mod_msg
        },
        "comparison": {
            "hashes_match": (orig_hash == mod_hash),
            "tampered_fields_count": len(diffs),
            "tampered_fields": diffs,
            "cryptographic_verdict": "AUTHENTIC" if mod_valid else "TAMPERED / FRAUD DETECTED",
            "avalanche_effect_demonstrated": (orig_hash != mod_hash),
            "explanation": (
                "Due to the Avalanche Effect of SHA-256, even a single character alteration completely changes the hash digest. "
                "Because the RSA-PSS signature was computed over the original digest using the private key, the signature mathematically fails "
                "to verify against the new hash when checked with the public key."
            )
        },
        "key_info": {
            "key_id": key_record["key_id"] if key_record else None,
            "fingerprint": key_record["fingerprint"] if key_record else None,
            "algorithm": "RSA-2048 / RSA-PSS / SHA-256"
        }
    })

# ----------------- Certificate Management Routes ----------------- #

@app.route("/api/certificates", methods=["GET"])
def list_certificates():
    search = request.args.get("search", "")
    status = request.args.get("status", "")
    limit = int(request.args.get("limit", 100))
    offset = int(request.args.get("offset", 0))

    certs = get_all_certificates(search=search, status=status, limit=limit, offset=offset)
    return jsonify({
        "count": len(certs),
        "certificates": certs
    })

@app.route("/api/certificates/<cert_id>", methods=["GET"])
def get_certificate_detail(cert_id):
    cert = get_certificate_by_id(cert_id)
    if not cert:
        return jsonify({"error": "Certificate not found"}), 404
    
    key_record = get_crypto_key_by_id(cert["key_id"])
    return jsonify({
        "certificate": cert,
        "key": {
            "key_id": key_record["key_id"] if key_record else None,
            "fingerprint": key_record["fingerprint"] if key_record else None,
            "algorithm": key_record["algorithm"] if key_record else None
        } if key_record else None
    })

@app.route("/api/certificates/<cert_id>/revoke", methods=["POST"])
@admin_required
def revoke_cert(cert_id):
    data = request.get_json() or {}
    reason = data.get("reason", "").strip()
    if not reason:
        return jsonify({"error": "Revocation reason is required"}), 400

    cert = get_certificate_by_id(cert_id)
    if not cert:
        return jsonify({"error": "Certificate not found"}), 404

    if cert["status"] == "REVOKED":
        return jsonify({"error": "Certificate has already been revoked"}), 400

    revoked_by = request.current_user.get("username", "admin")
    success = revoke_certificate(cert_id, reason, revoked_by)

    # Log revocation event
    log_verification(
        cert_id=cert_id,
        method="REVOCATION_ACTION",
        result="REVOKED",
        recalculated_hash=cert["data_hash"],
        signature_status="REVOKED_BY_ADMIN",
        client_info=request.headers.get("User-Agent", "Admin Console"),
        notes=f"Revocation invoked by {revoked_by}. Reason: {reason}"
    )

    return jsonify({
        "message": f"Certificate {cert_id} successfully revoked.",
        "certificate_id": cert_id,
        "revocation_reason": reason,
        "revoked_by": revoked_by
    })

@app.route("/api/certificates/<cert_id>/pdf", methods=["GET"])
def download_pdf(cert_id):
    cert = get_certificate_by_id(cert_id)
    if not cert:
        return jsonify({"error": "Certificate not found"}), 404

    pdf_path = cert.get("pdf_path")
    if not pdf_path or not Path(pdf_path).exists():
        key_record = get_crypto_key_by_id(cert["key_id"])
        fp = key_record["fingerprint"] if key_record else ""
        pdf_path = generate_certificate_pdf(cert, fp)

    return send_file(
        pdf_path,
        mimetype="application/pdf",
        as_attachment=True,
        download_name=f"{cert_id}_Immunization_Certificate.pdf"
    )

@app.route("/api/certificates/<cert_id>/qr", methods=["GET"])
def download_qr(cert_id):
    cert = get_certificate_by_id(cert_id)
    if not cert:
        return jsonify({"error": "Certificate not found"}), 404

    qr_path = cert.get("qr_code_path")
    if not qr_path or not Path(qr_path).exists():
        qr_path = generate_qr_code(cert_id, cert)

    return send_file(
        qr_path,
        mimetype="image/png",
        as_attachment=False
    )

# ----------------- Verification History Logs ----------------- #

@app.route("/api/verifications", methods=["GET"])
def list_verifications():
    limit = int(request.args.get("limit", 100))
    logs = get_verification_logs(limit=limit)
    return jsonify({
        "count": len(logs),
        "logs": logs
    })

# ----------------- Key Management Routes ----------------- #

@app.route("/api/keys", methods=["GET"])
def list_keys():
    """
    Returns public key list. NEVER exposes private keys.
    """
    keys = get_all_crypto_keys()
    active_key = get_active_crypto_key()
    return jsonify({
        "keys": keys,
        "active_key_id": active_key["key_id"] if active_key else None
    })

@app.route("/api/keys/rotate", methods=["POST"])
@admin_required
def rotate_key():
    """
    Rotates the active RSA-2048 signing key.
    Generates a new key pair, marks it ACTIVE, and marks previous keys RETIRED.
    """
    new_key = CryptoEngine.generate_rsa_keypair()
    rotate_crypto_key(new_key)

    return jsonify({
        "message": "Cryptographic RSA-2048 keypair rotated successfully",
        "new_key": {
            "key_id": new_key["key_id"],
            "algorithm": new_key["algorithm"],
            "fingerprint": new_key["fingerprint"],
            "public_key_pem": new_key["public_key_pem"],
            "created_at": new_key["created_at"],
            "status": "ACTIVE"
        }
    })

# ----------------- Frontend SPA Catch-All Serving ----------------- #

@app.route("/", defaults={"path": ""})
@app.route("/<path:path>")
def serve_frontend(path):
    if path.startswith("api/"):
        return jsonify({"error": "API route not found"}), 404
    file_path = FRONTEND_DIST / path
    if file_path.exists() and file_path.is_file():
        return send_file(file_path)
    index_file = FRONTEND_DIST / "index.html"
    if index_file.exists():
        return send_file(index_file)
    return jsonify({"message": "VaxVerify Cryptographic Backend API Running"}), 200

if __name__ == "__main__":
    init_db()
    app.run(host="127.0.0.1", port=5000, debug=True)
