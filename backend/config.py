import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
KEYS_DIR = BASE_DIR / "keys"
PDF_DIR = BASE_DIR / "certificates_pdf"
QR_DIR = BASE_DIR / "qrcodes"
DATABASE_PATH = BASE_DIR / "vaxverify.db"

KEYS_DIR.mkdir(parents=True, exist_ok=True)
PDF_DIR.mkdir(parents=True, exist_ok=True)
QR_DIR.mkdir(parents=True, exist_ok=True)

class Config:
    SECRET_KEY = os.environ.get("SECRET_KEY", "vaxverify-super-secure-admin-secret-key-2026")
    JWT_SECRET = os.environ.get("JWT_SECRET", "jwt-vaxverify-cryptographic-token-secret-2026")
    JWT_EXPIRY_HOURS = 24
    DATABASE_URI = str(DATABASE_PATH)
    ISSUER_NAME = "VaxVerify National Immunization Trust Network"
    ISSUER_ID = "GOV-TRUST-SEC-AUTH-01"

