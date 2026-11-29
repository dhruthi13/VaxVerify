import os
import json
import base64
import hashlib
from datetime import datetime, timezone
from typing import Tuple, Dict, Any, Optional

from cryptography.hazmat.primitives.asymmetric import rsa, padding
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.exceptions import InvalidSignature

from config import KEYS_DIR, Config

CANONICAL_FIELDS = [
    "certificate_id",
    "patient_name",
    "patient_id",
    "age",
    "vaccine_name",
    "dose_number",
    "vaccination_date",
    "healthcare_center",
    "healthcare_professional",
    "issuer",
    "issued_at",
    "key_id"
]

class CryptoEngine:
    @staticmethod
    def generate_rsa_keypair(key_id: Optional[str] = None) -> Dict[str, Any]:
        """
        Generate a fresh RSA-2048 keypair, compute fingerprint, and save to secure keys directory.
        """
        if not key_id:
            timestamp_str = datetime.now(timezone.utc).strftime("%Y%m%d%H%M%S")
            key_id = f"KEY-RSA2048-{timestamp_str}"

        private_key = rsa.generate_private_key(
            public_exponent=65537,
            key_size=2048
        )
        public_key = private_key.public_key()

        # Serialize private key (PKCS#8 PEM)
        private_pem = private_key.private_bytes(
            encoding=serialization.Encoding.PEM,
            format=serialization.PrivateFormat.PKCS8,
            encryption_algorithm=serialization.NoEncryption()
        )

        # Serialize public key (SubjectPublicKeyInfo PEM)
        public_pem = public_key.public_bytes(
            encoding=serialization.Encoding.PEM,
            format=serialization.PublicFormat.SubjectPublicKeyInfo
        )

        # Compute SHA-256 fingerprint over DER encoding
        der_bytes = public_key.public_bytes(
            encoding=serialization.Encoding.DER,
            format=serialization.PublicFormat.SubjectPublicKeyInfo
        )
        raw_fingerprint = hashlib.sha256(der_bytes).hexdigest().upper()
        formatted_fingerprint = ":".join(raw_fingerprint[i:i+2] for i in range(0, len(raw_fingerprint), 2))

        # Save PEM files to backend/keys/
        priv_path = KEYS_DIR / f"{key_id}_private.pem"
        pub_path = KEYS_DIR / f"{key_id}_public.pem"

        with open(priv_path, "wb") as f:
            f.write(private_pem)
        with open(pub_path, "wb") as f:
            f.write(public_pem)

        return {
            "key_id": key_id,
            "algorithm": "RSA-2048 / RSA-PSS / SHA-256",
            "public_key_pem": public_pem.decode("utf-8"),
            "fingerprint": formatted_fingerprint,
            "private_path": str(priv_path),
            "public_path": str(pub_path),
            "created_at": datetime.now(timezone.utc).isoformat()
        }

    @staticmethod
    def load_private_key(key_id: str):
        priv_path = KEYS_DIR / f"{key_id}_private.pem"
        if not priv_path.exists():
            raise FileNotFoundError(f"Private key for {key_id} not found at {priv_path}")
        with open(priv_path, "rb") as f:
            return serialization.load_pem_private_key(f.read(), password=None)

    @staticmethod
    def load_public_key(key_id: str):
        pub_path = KEYS_DIR / f"{key_id}_public.pem"
        if not pub_path.exists():
            raise FileNotFoundError(f"Public key for {key_id} not found at {pub_path}")
        with open(pub_path, "rb") as f:
            return serialization.load_pem_public_key(f.read())

    @staticmethod
    def load_public_key_from_pem(pem_str: str):
        return serialization.load_pem_public_key(pem_str.encode("utf-8"))

    @staticmethod
    def get_public_key_fingerprint(public_pem: str) -> str:
        pub_key = serialization.load_pem_public_key(public_pem.encode("utf-8"))
        der_bytes = pub_key.public_bytes(
            encoding=serialization.Encoding.DER,
            format=serialization.PublicFormat.SubjectPublicKeyInfo
        )
        raw = hashlib.sha256(der_bytes).hexdigest().upper()
        return ":".join(raw[i:i+2] for i in range(0, len(raw), 2))

    @staticmethod
    def canonicalize_data(data: Dict[str, Any]) -> Tuple[bytes, str, Dict[str, Any]]:
        """
        Produce a canonical JSON byte string and its pretty JSON string representation.
        Ensures deterministic field ordering and representation across systems.
        """
        canonical_dict = {}
        for field in CANONICAL_FIELDS:
            val = data.get(field, "")
            # Ensure age and dose_number are converted consistently
            if field == "age":
                try:
                    val = int(val) if val is not None and str(val).strip() != "" else 0
                except (ValueError, TypeError):
                    val = 0
            elif field == "dose_number":
                try:
                    val = int(val) if val is not None and str(val).strip() != "" else 1
                except (ValueError, TypeError):
                    val = 1
            else:
                val = str(val).strip() if val is not None else ""
            canonical_dict[field] = val

        # Deterministic JSON with alphabetical keys and minimal separators
        canonical_json_str = json.dumps(canonical_dict, sort_keys=True, separators=(',', ':'))
        canonical_bytes = canonical_json_str.encode('utf-8')
        pretty_json = json.dumps(canonical_dict, sort_keys=True, indent=2)

        return canonical_bytes, pretty_json, canonical_dict

    @staticmethod
    def compute_sha256(data_bytes: bytes) -> str:
        """
        Calculate SHA-256 hash in hexadecimal.
        """
        return hashlib.sha256(data_bytes).hexdigest()

    @classmethod
    def sign_certificate_data(cls, cert_data: Dict[str, Any], key_id: str) -> Dict[str, Any]:
        """
        1. Canonicalize certificate fields
        2. Compute SHA-256 hash
        3. Sign hash using RSA-PSS with private key corresponding to key_id
        4. Return signature in Base64 along with hash and canonical JSON
        """
        cert_data["key_id"] = key_id
        if "issuer" not in cert_data or not cert_data["issuer"]:
            cert_data["issuer"] = Config.ISSUER_NAME
        if "issued_at" not in cert_data or not cert_data["issued_at"]:
            cert_data["issued_at"] = datetime.now(timezone.utc).isoformat()

        canonical_bytes, pretty_json, canonical_dict = cls.canonicalize_data(cert_data)
        data_hash = cls.compute_sha256(canonical_bytes)

        private_key = cls.load_private_key(key_id)

        # Sign using RSA-PSS with SHA256 and MGF1
        raw_signature = private_key.sign(
            canonical_bytes,
            padding.PSS(
                mgf=padding.MGF1(hashes.SHA256()),
                salt_length=padding.PSS.MAX_LENGTH
            ),
            hashes.SHA256()
        )

        signature_b64 = base64.b64encode(raw_signature).decode("utf-8")

        return {
            "canonical_data": canonical_dict,
            "canonical_json": pretty_json,
            "data_hash": data_hash,
            "signature": signature_b64,
            "key_id": key_id,
            "algorithm": "RSA-2048 / RSA-PSS / SHA-256"
        }

    @classmethod
    def verify_signature(
        cls,
        cert_data: Dict[str, Any],
        signature_b64: str,
        public_key_pem: Optional[str] = None,
        key_id: Optional[str] = None
    ) -> Tuple[bool, str, Dict[str, Any]]:
        """
        Verify an RSA-PSS signature against canonicalized data using provided public key or key_id.
        Returns: (is_valid, reason, audit_details)
        """
        try:
            canonical_bytes, pretty_json, canonical_dict = cls.canonicalize_data(cert_data)
            recalculated_hash = cls.compute_sha256(canonical_bytes)

            try:
                raw_signature = base64.b64decode(signature_b64)
            except Exception:
                return False, "Malformed Base64 signature encoding", {
                    "recalculated_hash": recalculated_hash,
                    "canonical_json": pretty_json
                }

            if public_key_pem:
                public_key = cls.load_public_key_from_pem(public_key_pem)
            elif key_id:
                public_key = cls.load_public_key(key_id)
            else:
                return False, "No public key or Key ID provided for verification", {
                    "recalculated_hash": recalculated_hash
                }

            public_key.verify(
                raw_signature,
                canonical_bytes,
                padding.PSS(
                    mgf=padding.MGF1(hashes.SHA256()),
                    salt_length=padding.PSS.MAX_LENGTH
                ),
                hashes.SHA256()
            )

            return True, "Cryptographic RSA-PSS signature successfully verified. Payload is authentic and untampered.", {
                "recalculated_hash": recalculated_hash,
                "canonical_json": pretty_json,
                "signature_algorithm": "RSA-PSS (MGF1/SHA-256)"
            }

        except InvalidSignature:
            return False, "Digital signature verification failed! The cryptographic signature does not match the certificate data (Payload tampered or signature forged).", {
                "recalculated_hash": recalculated_hash,
                "canonical_json": pretty_json,
                "error_type": "InvalidSignature"
            }
        except Exception as e:
            return False, f"Verification error: {str(e)}", {
                "error": str(e)
            }

