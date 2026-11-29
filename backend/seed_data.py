import random
from config import Config
from database import (
    init_db,
    get_active_crypto_key,
    save_crypto_key,
    create_admin_user,
    save_certificate,
    revoke_certificate,
    log_verification,
    get_db
)
from crypto_engine import CryptoEngine
from pdf_generator import generate_qr_code, generate_certificate_pdf

def seed_database():
    print("[*] Initializing Database Schema...")
    init_db()

    # 1. Setup RSA Signing Key
    active_key = get_active_crypto_key()
    if not active_key:
        print("[*] Generating Initial RSA-2048 Root Signing Key...")
        key_data = CryptoEngine.generate_rsa_keypair("KEY-RSA2048-PRIMARY-01")
        save_crypto_key(key_data, set_active=True)
        active_key = key_data
        print(f"[+] Active Key Initialized: {active_key['key_id']} (Fingerprint: {active_key['fingerprint']})")
    else:
        print(f"[+] Existing Active Key Found: {active_key['key_id']}")

    # 2. Setup Admin User
    conn = get_db()
    admin_exists = conn.execute("SELECT id FROM admins WHERE username = 'admin'").fetchone()
    conn.close()

    if not admin_exists:
        print("[*] Creating Default Administrator Account...")
        create_admin_user(
            username="admin",
            password="AdminPassword123!",
            email="security.admin@vaxverify.gov",
            full_name="Dr. Aris Thorne (Chief Cryptographic Officer)",
            role="Administrator"
        )
        print("[+] Admin user created: admin / AdminPassword123!")
    else:
        print("[+] Admin user already exists.")

    # 3. Seed Realistic Certificates
    conn = get_db()
    cert_count = conn.execute("SELECT COUNT(*) FROM certificates").fetchone()[0]
    conn.close()

    if cert_count == 0:
        print("[*] Generating Sample Immunization Certificates with Real RSA-PSS Signatures...")

        sample_patients = [
            ("Eleanor Vance", "P-847291", 32, "Pfizer-BioNTech Comirnaty", 2, "2026-01-14", "Metro Memorial Immunization Center", "Dr. David Sterling, MD"),
            ("Marcus Aurelius Thorne", "P-109244", 45, "Moderna Spikevax mRNA-1273", 1, "2026-02-01", "St. Jude Biomedical Hub", "Dr. Patricia Gomez, RN"),
            ("Priya Sharma", "P-672901", 28, "Novavax Nuvaxovid", 2, "2026-02-18", "Apex Health Science Pavilion", "Dr. Vikram Patel, MD"),
            ("Lucas Vance-Hayes", "P-340192", 52, "Pfizer-BioNTech Comirnaty", 3, "2026-02-25", "Pacific Health Regional Clinic", "Dr. Linda Zhao, DO"),
            ("Sophia Chen", "P-902184", 24, "Moderna Spikevax mRNA-1273", 2, "2026-03-02", "Northwest Medical Center", "Dr. Brian Miller, MD"),
            ("Gabriel Rossi", "P-554109", 61, "AstraZeneca Vaxzevria", 2, "2026-01-20", "Capital District Health Facility", "Dr. Rebecca Vance, MD"),
            ("Amira Al-Mansoor", "P-771239", 39, "Pfizer-BioNTech Comirnaty", 1, "2026-03-10", "Grand View Healthcare Annex", "Dr. Kevin Brooks, MD"),
            ("Tariq Thorne", "P-448102", 48, "Moderna Spikevax mRNA-1273", 2, "2026-01-05", "Eastern Seaboard Medical Vault", "Dr. Cynthia Taylor, RN"),
        ]

        issued_cert_ids = []

        for i, p in enumerate(sample_patients, 1):
            cert_id = f"VAX-2026-A{i:03d}9"
            patient_name, patient_id, age, vaccine_name, dose_no, vax_date, center, doc = p

            cert_payload = {
                "certificate_id": cert_id,
                "patient_name": patient_name,
                "patient_id": patient_id,
                "age": age,
                "vaccine_name": vaccine_name,
                "dose_number": dose_no,
                "vaccination_date": vax_date,
                "healthcare_center": center,
                "healthcare_professional": doc,
                "issuer": Config.ISSUER_NAME,
                "issued_at": f"{vax_date}T10:30:00Z"
            }

            # Sign with real RSA-PSS
            signed_meta = CryptoEngine.sign_certificate_data(cert_payload, active_key["key_id"])

            cert_record = {
                **cert_payload,
                "data_hash": signed_meta["data_hash"],
                "signature": signed_meta["signature"],
                "key_id": active_key["key_id"]
            }

            # Generate QR code & PDF
            qr_file = generate_qr_code(cert_id, cert_record)
            cert_record["qr_code_path"] = qr_file
            pdf_file = generate_certificate_pdf(cert_record, active_key["fingerprint"])
            cert_record["pdf_path"] = pdf_file

            # Save in database
            save_certificate(cert_record)
            issued_cert_ids.append(cert_id)

        print(f"[+] Successfully generated and cryptographically signed {len(issued_cert_ids)} certificates.")

        # Revoke 2 certificates for testing
        print("[*] Setting up Revocation test cases...")
        revoke_certificate(
            issued_cert_ids[5], # Gabriel Rossi
            "Vaccination batch serial #AZ-4902 recalled by health authority due to cold-chain transport breach.",
            "admin"
        )
        revoke_certificate(
            issued_cert_ids[7], # Tariq Thorne
            "Duplicate administration entry discovered. Revoked in favor of unified international registry record.",
            "admin"
        )
        print("[+] Revocation records applied.")

        # 4. Seed Verification Logs
        print("[*] Seeding Verification History Logs...")
        methods = ["CAMERA_QR", "IMAGE_UPLOAD", "MANUAL_ID"]
        results = ["VALID", "VALID", "VALID", "INVALID", "REVOKED", "VALID"]

        for j in range(25):
            picked_cert = random.choice(issued_cert_ids)
            method = random.choice(methods)
            r = random.choice(results)

            if picked_cert in [issued_cert_ids[5], issued_cert_ids[7]]:
                r = "REVOKED"
                notes = "Certificate revoked by administrator"
            elif r == "INVALID":
                notes = "RSA-PSS digital signature verification failed: payload mismatch"
            else:
                notes = "RSA-PSS signature authentic. SHA-256 integrity intact."

            log_verification(
                cert_id=picked_cert,
                method=method,
                result=r,
                recalculated_hash=CryptoEngine.compute_sha256(f"test_payload_{j}".encode()),
                signature_status="MATCH" if r == "VALID" else "FAILED",
                client_info="Chrome 130 / Win64 Client",
                notes=notes
            )
        print("[+] Verification logs populated.")

    print("[SUCCESS] Database seeding complete!")

if __name__ == "__main__":
    seed_database()
