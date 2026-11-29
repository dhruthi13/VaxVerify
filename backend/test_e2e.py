import os
import json
from pathlib import Path
from app import app

def run_e2e_tests():
    print("=" * 60)
    print("      VAXVERIFY END-TO-END CRYPTOGRAPHIC TEST SUITE")
    print("=" * 60)

    client = app.test_client()
    passed = 0
    failed = 0

    def assert_test(name, condition, extra=""):
        nonlocal passed, failed
        if condition:
            print(f"[PASS] {name} {extra}")
            passed += 1
        else:
            print(f"[FAIL] {name} {extra}")
            failed += 1

    # 1. Admin Authentication
    print("\n--- TEST 1: Admin Authentication & Password Hashing ---")
    bad_login = client.post("/api/auth/login", json={"username": "admin", "password": "WrongPassword"})
    assert_test("Reject invalid credentials", bad_login.status_code == 401)

    login_res = client.post("/api/auth/login", json={"username": "admin", "password": "AdminPassword123!"})
    assert_test("Accept valid admin credentials", login_res.status_code == 200)
    token = login_res.get_json().get("token")
    assert_test("JWT Token returned", bool(token))
    headers = {"Authorization": f"Bearer {token}"}

    # 2. Dashboard Metrics
    print("\n--- TEST 2: Dashboard Telemetry & Analytics ---")
    stats_res = client.get("/api/dashboard/stats")
    assert_test("Dashboard stats 200 OK", stats_res.status_code == 200)
    stats = stats_res.get_json()
    assert_test("Total issued > 0", stats.get("total_issued", 0) > 0, f"(Total: {stats.get('total_issued')})")
    assert_test("Vaccine distribution present", len(stats.get("vaccine_distribution", [])) > 0)
    assert_test("Active signing key reported", bool(stats.get("active_key", {}).get("key_id")))

    # 3. Certificate Issuance
    print("\n--- TEST 3: Issue New Certificate with Real RSA-PSS Signature ---")
    issue_payload = {
        "patient_name": "Cassandra Blake",
        "patient_id": "P-992104",
        "age": 29,
        "vaccine_name": "Pfizer-BioNTech Comirnaty BNT162b2",
        "dose_number": 2,
        "vaccination_date": "2026-03-20",
        "healthcare_center": "Global Cyber Immunization Clinic",
        "healthcare_professional": "Dr. Alan Turing, MD"
    }

    issue_res = client.post("/api/certificates/issue", json=issue_payload, headers=headers)
    assert_test("Certificate issuance 201 Created", issue_res.status_code == 201)
    new_cert_data = issue_res.get_json()
    new_cert = new_cert_data.get("certificate", {})
    cert_id = new_cert.get("certificate_id")
    assert_test("Valid Certificate ID format", cert_id.startswith("VAX-2026-"), f"({cert_id})")
    assert_test("SHA-256 Hash present", len(new_cert.get("data_hash", "")) == 64)
    assert_test("RSA-PSS Signature present", len(new_cert.get("signature", "")) > 100)
    assert_test("QR code path exists", Path(new_cert.get("qr_code_path", "")).exists())
    assert_test("PDF file exists", Path(new_cert.get("pdf_path", "")).exists())

    # 4. Verification Engine
    print("\n--- TEST 4: Verification of Authentic, Revoked & Forged Certificates ---")
    
    # 4a: Verify Newly Issued Certificate
    v_valid = client.post("/api/verify", json={"certificate_id": cert_id})
    assert_test("Newly issued cert is VALID", v_valid.get_json().get("result") == "VALID")
    assert_test("Hash matches in audit", v_valid.get_json().get("crypto_audit", {}).get("hash_match") is True)
    assert_test("Signature verified", v_valid.get_json().get("crypto_audit", {}).get("signature_valid") is True)

    # 4b: Verify Revoked Certificate
    v_rev = client.post("/api/verify", json={"certificate_id": "VAX-2026-A0069"})
    assert_test("Known revoked cert returns REVOKED", v_rev.get_json().get("result") == "REVOKED")
    assert_test("Revocation reason provided", bool(v_rev.get_json().get("revocation", {}).get("reason")))

    # 4c: Verify Non-existent / Forged ID
    v_fake = client.post("/api/verify", json={"certificate_id": "VAX-NONEXISTENT-000"})
    assert_test("Unregistered ID returns INVALID", v_fake.get_json().get("result") == "INVALID")

    # 5. Cryptography Demonstration & Tamper Detection
    print("\n--- TEST 5: Cryptography Lab & Tamper Detection ---")
    tampered_dict = dict(new_cert)
    tampered_dict["dose_number"] = 4 # Tampering from 2 to 4 doses!

    tamper_res = client.post("/api/crypto/audit-tamper", json={
        "certificate_id": cert_id,
        "modified_data": tampered_dict
    })
    assert_test("Tamper audit 200 OK", tamper_res.status_code == 200)
    tamper_data = tamper_res.get_json()
    assert_test("Avalanche effect: hashes do NOT match", tamper_data["comparison"]["hashes_match"] is False)
    assert_test("RSA-PSS signature verification FAILS for altered payload", tamper_data["modified"]["signature_valid"] is False)
    assert_test("Fraud detected verdict", tamper_data["comparison"]["cryptographic_verdict"] == "TAMPERED / FRAUD DETECTED")

    # 6. Certificate Management & Revocation
    print("\n--- TEST 6: Certificate Revocation Workflow ---")
    revoke_res = client.post(f"/api/certificates/{cert_id}/revoke", json={
        "reason": "Patient presented inconsistent identification documentation during retrospective audit."
    }, headers=headers)
    assert_test("Revoke action 200 OK", revoke_res.status_code == 200)

    # Re-verify the certificate to confirm status changed to REVOKED
    reverify_res = client.post("/api/verify", json={"certificate_id": cert_id})
    assert_test("Re-verification now returns REVOKED", reverify_res.get_json().get("result") == "REVOKED")

    # Test PDF download endpoint
    pdf_res = client.get(f"/api/certificates/{cert_id}/pdf")
    assert_test("PDF download endpoint returns 200 application/pdf", pdf_res.status_code == 200 and pdf_res.mimetype == "application/pdf")

    # 7. Key Management & Rotation
    print("\n--- TEST 7: RSA Key Management & Rotation ---")
    keys_res = client.get("/api/keys")
    assert_test("Keys list 200 OK", keys_res.status_code == 200)
    keys_data = keys_res.get_json()
    assert_test("Keys returned", len(keys_data.get("keys", [])) >= 1)
    
    # Verify private key is NEVER exposed in the JSON response
    response_str = json.dumps(keys_data)
    assert_test("Private key NEVER exposed in public API", "PRIVATE KEY" not in response_str)

    # Rotate Key
    rotate_res = client.post("/api/keys/rotate", headers=headers)
    assert_test("Key rotation 200 OK", rotate_res.status_code == 200)
    new_active_key = rotate_res.get_json().get("new_key", {})
    assert_test("New key is ACTIVE", new_active_key.get("status") == "ACTIVE")
    assert_test("New key fingerprint generated", bool(new_active_key.get("fingerprint")))

    # Verify that previously signed certificate still verifies with its original key
    cert_with_old_key = client.post("/api/verify", json={"certificate_id": "VAX-2026-A0019"})
    assert_test("Cert with retired key still successfully verifies in trust store", cert_with_old_key.get_json().get("result") == "VALID")

    # Summary
    print("\n" + "=" * 60)
    print(f"RESULTS: {passed} PASSED, {failed} FAILED")
    print("=" * 60)
    return failed == 0

if __name__ == "__main__":
    success = run_e2e_tests()
    exit(0 if success else 1)

