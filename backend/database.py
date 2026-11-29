import sqlite3
from datetime import datetime, timezone
from typing import Dict, Any, List, Optional
from werkzeug.security import generate_password_hash, check_password_hash
from config import DATABASE_PATH

def get_db():
    conn = sqlite3.connect(DATABASE_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn

def init_db():
    conn = get_db()
    cursor = conn.cursor()

    # 1. Administrators Table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS admins (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        full_name TEXT NOT NULL,
        role TEXT DEFAULT 'Admin',
        created_at TEXT NOT NULL
    );
    """)

    # 2. Cryptographic RSA Keys Table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS crypto_keys (
        key_id TEXT PRIMARY KEY,
        algorithm TEXT NOT NULL,
        public_key_pem TEXT NOT NULL,
        fingerprint TEXT NOT NULL,
        is_active INTEGER DEFAULT 0,
        status TEXT DEFAULT 'ACTIVE',
        created_at TEXT NOT NULL
    );
    """)

    # 3. Vaccine Certificates Table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS certificates (
        certificate_id TEXT PRIMARY KEY,
        patient_name TEXT NOT NULL,
        patient_id TEXT NOT NULL,
        age INTEGER NOT NULL,
        vaccine_name TEXT NOT NULL,
        dose_number INTEGER NOT NULL,
        vaccination_date TEXT NOT NULL,
        healthcare_center TEXT NOT NULL,
        healthcare_professional TEXT NOT NULL,
        issuer TEXT NOT NULL,
        issued_at TEXT NOT NULL,
        data_hash TEXT NOT NULL,
        signature TEXT NOT NULL,
        key_id TEXT NOT NULL,
        qr_code_path TEXT,
        pdf_path TEXT,
        status TEXT DEFAULT 'VALID',
        revocation_reason TEXT,
        revoked_at TEXT,
        revoked_by TEXT,
        FOREIGN KEY (key_id) REFERENCES crypto_keys (key_id)
    );
    """)

    # 4. Verification History Logs Table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS verification_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        certificate_id TEXT,
        timestamp TEXT NOT NULL,
        method TEXT NOT NULL,
        result TEXT NOT NULL,
        recalculated_hash TEXT,
        signature_status TEXT,
        client_info TEXT,
        notes TEXT
    );
    """)

    # Indexes for fast lookup
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_cert_patient_id ON certificates (patient_id);")
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_cert_status ON certificates (status);")
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_vlogs_timestamp ON verification_logs (timestamp);")
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_vlogs_cert_id ON verification_logs (certificate_id);")

    conn.commit()
    conn.close()

# Database Helper Functions

def get_active_crypto_key() -> Optional[Dict[str, Any]]:
    conn = get_db()
    row = conn.execute("SELECT * FROM crypto_keys WHERE is_active = 1 LIMIT 1").fetchone()
    conn.close()
    return dict(row) if row else None

def get_crypto_key_by_id(key_id: str) -> Optional[Dict[str, Any]]:
    conn = get_db()
    row = conn.execute("SELECT * FROM crypto_keys WHERE key_id = ?", (key_id,)).fetchone()
    conn.close()
    return dict(row) if row else None

def get_all_crypto_keys() -> List[Dict[str, Any]]:
    conn = get_db()
    rows = conn.execute("SELECT * FROM crypto_keys ORDER BY created_at DESC").fetchall()
    conn.close()
    return [dict(r) for r in rows]

def save_crypto_key(key_dict: Dict[str, Any], set_active: bool = False):
    conn = get_db()
    cursor = conn.cursor()
    if set_active:
        cursor.execute("UPDATE crypto_keys SET is_active = 0 WHERE is_active = 1")
    cursor.execute("""
        INSERT INTO crypto_keys (key_id, algorithm, public_key_pem, fingerprint, is_active, status, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    """, (
        key_dict["key_id"],
        key_dict["algorithm"],
        key_dict["public_key_pem"],
        key_dict["fingerprint"],
        1 if set_active else 0,
        "ACTIVE",
        key_dict["created_at"]
    ))
    conn.commit()
    conn.close()

def rotate_crypto_key(new_key_dict: Dict[str, Any]):
    conn = get_db()
    cursor = conn.cursor()
    # Mark old active keys as RETIRED
    cursor.execute("UPDATE crypto_keys SET is_active = 0, status = 'RETIRED' WHERE is_active = 1")
    cursor.execute("""
        INSERT INTO crypto_keys (key_id, algorithm, public_key_pem, fingerprint, is_active, status, created_at)
        VALUES (?, ?, ?, ?, 1, 'ACTIVE', ?)
    """, (
        new_key_dict["key_id"],
        new_key_dict["algorithm"],
        new_key_dict["public_key_pem"],
        new_key_dict["fingerprint"],
        new_key_dict["created_at"]
    ))
    conn.commit()
    conn.close()

def create_admin_user(username: str, password: str, email: str, full_name: str, role: str = "Administrator"):
    conn = get_db()
    cursor = conn.cursor()
    pwd_hash = generate_password_hash(password)
    now = datetime.now(timezone.utc).isoformat()
    cursor.execute("""
        INSERT INTO admins (username, password_hash, email, full_name, role, created_at)
        VALUES (?, ?, ?, ?, ?, ?)
    """, (username, pwd_hash, email, full_name, role, now))
    conn.commit()
    conn.close()

def authenticate_admin(username: str, password: str) -> Optional[Dict[str, Any]]:
    conn = get_db()
    row = conn.execute("SELECT * FROM admins WHERE username = ?", (username,)).fetchone()
    conn.close()
    if row and check_password_hash(row["password_hash"], password):
        return {
            "id": row["id"],
            "username": row["username"],
            "email": row["email"],
            "full_name": row["full_name"],
            "role": row["role"]
        }
    return None

def save_certificate(cert_record: Dict[str, Any]):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("""
        INSERT INTO certificates (
            certificate_id, patient_name, patient_id, age, vaccine_name, dose_number,
            vaccination_date, healthcare_center, healthcare_professional, issuer, issued_at,
            data_hash, signature, key_id, qr_code_path, pdf_path, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        cert_record["certificate_id"],
        cert_record["patient_name"],
        cert_record["patient_id"],
        cert_record["age"],
        cert_record["vaccine_name"],
        cert_record["dose_number"],
        cert_record["vaccination_date"],
        cert_record["healthcare_center"],
        cert_record["healthcare_professional"],
        cert_record["issuer"],
        cert_record["issued_at"],
        cert_record["data_hash"],
        cert_record["signature"],
        cert_record["key_id"],
        cert_record.get("qr_code_path", ""),
        cert_record.get("pdf_path", ""),
        "VALID"
    ))
    conn.commit()
    conn.close()

def get_certificate_by_id(cert_id: str) -> Optional[Dict[str, Any]]:
    conn = get_db()
    row = conn.execute("SELECT * FROM certificates WHERE certificate_id = ?", (cert_id,)).fetchone()
    conn.close()
    return dict(row) if row else None

def get_all_certificates(search: str = "", status: str = "", limit: int = 100, offset: int = 0) -> List[Dict[str, Any]]:
    conn = get_db()
    query = "SELECT * FROM certificates WHERE 1=1"
    params = []

    if status and status != "ALL":
        query += " AND status = ?"
        params.append(status)

    if search:
        query += " AND (certificate_id LIKE ? OR patient_name LIKE ? OR patient_id LIKE ? OR vaccine_name LIKE ?)"
        s = f"%{search}%"
        params.extend([s, s, s, s])

    query += " ORDER BY issued_at DESC LIMIT ? OFFSET ?"
    params.extend([limit, offset])

    rows = conn.execute(query, params).fetchall()
    conn.close()
    return [dict(r) for r in rows]

def revoke_certificate(cert_id: str, reason: str, revoked_by: str) -> bool:
    conn = get_db()
    cursor = conn.cursor()
    now = datetime.now(timezone.utc).isoformat()
    cursor.execute("""
        UPDATE certificates
        SET status = 'REVOKED',
            revocation_reason = ?,
            revoked_at = ?,
            revoked_by = ?
        WHERE certificate_id = ?
    """, (reason, now, revoked_by, cert_id))
    affected = cursor.rowcount
    conn.commit()
    conn.close()
    return affected > 0

def log_verification(cert_id: Optional[str], method: str, result: str, recalculated_hash: str = "", signature_status: str = "", client_info: str = "", notes: str = ""):
    conn = get_db()
    cursor = conn.cursor()
    now = datetime.now(timezone.utc).isoformat()
    cursor.execute("""
        INSERT INTO verification_logs (
            certificate_id, timestamp, method, result, recalculated_hash, signature_status, client_info, notes
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    """, (cert_id, now, method, result, recalculated_hash, signature_status, client_info, notes))
    conn.commit()
    conn.close()

def get_verification_logs(limit: int = 100) -> List[Dict[str, Any]]:
    conn = get_db()
    rows = conn.execute("SELECT * FROM verification_logs ORDER BY timestamp DESC LIMIT ?", (limit,)).fetchall()
    conn.close()
    return [dict(r) for r in rows]

def get_dashboard_metrics() -> Dict[str, Any]:
    conn = get_db()

    total_issued = conn.execute("SELECT COUNT(*) FROM certificates").fetchone()[0]
    total_revoked = conn.execute("SELECT COUNT(*) FROM certificates WHERE status = 'REVOKED'").fetchone()[0]
    total_active = conn.execute("SELECT COUNT(*) FROM certificates WHERE status = 'VALID'").fetchone()[0]

    successful_verifications = conn.execute("SELECT COUNT(*) FROM verification_logs WHERE result = 'VALID'").fetchone()[0]
    failed_verifications = conn.execute("SELECT COUNT(*) FROM verification_logs WHERE result = 'INVALID'").fetchone()[0]
    revoked_verifications = conn.execute("SELECT COUNT(*) FROM verification_logs WHERE result = 'REVOKED'").fetchone()[0]
    total_verifications = conn.execute("SELECT COUNT(*) FROM verification_logs").fetchone()[0]

    # Vaccine distribution
    vaccine_counts_rows = conn.execute("""
        SELECT vaccine_name, COUNT(*) as count
        FROM certificates
        GROUP BY vaccine_name
        ORDER BY count DESC
    """).fetchall()
    vaccine_distribution = [{"name": r["vaccine_name"], "count": r["count"]} for r in vaccine_counts_rows]

    # Recent activities (certificates issued and verifications)
    recent_verifications = conn.execute("""
        SELECT id, certificate_id, timestamp, method, result, notes
        FROM verification_logs
        ORDER BY timestamp DESC LIMIT 6
    """).fetchall()

    recent_certificates = conn.execute("""
        SELECT certificate_id, patient_name, vaccine_name, dose_number, issued_at, status
        FROM certificates
        ORDER BY issued_at DESC LIMIT 6
    """).fetchall()

    # Timeline stats (last 7 days activity)
    timeline_rows = conn.execute("""
        SELECT date(timestamp) as date, result, COUNT(*) as count
        FROM verification_logs
        GROUP BY date(timestamp), result
        ORDER BY date DESC LIMIT 30
    """).fetchall()

    timeline_data = {}
    for r in timeline_rows:
        d = r["date"] or "unknown"
        if d not in timeline_data:
            timeline_data[d] = {"date": d, "valid": 0, "invalid": 0, "revoked": 0}
        if r["result"] == "VALID":
            timeline_data[d]["valid"] += r["count"]
        elif r["result"] == "INVALID":
            timeline_data[d]["invalid"] += r["count"]
        elif r["result"] == "REVOKED":
            timeline_data[d]["revoked"] += r["count"]

    conn.close()

    return {
        "total_issued": total_issued,
        "total_active": total_active,
        "total_revoked": total_revoked,
        "successful_verifications": successful_verifications,
        "failed_verifications": failed_verifications,
        "revoked_verifications": revoked_verifications,
        "total_verifications": total_verifications,
        "vaccine_distribution": vaccine_distribution,
        "recent_verifications": [dict(r) for r in recent_verifications],
        "recent_certificates": [dict(r) for r in recent_certificates],
        "verification_timeline": list(timeline_data.values())[::-1]
    }

