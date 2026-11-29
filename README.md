# VaxVerify – Vaccine & Immunization Certificate Verifier

> **Enterprise-Grade Cryptographic Immunization Ledger & Digital Signature Verifier**  
> *Built with React.js, Tailwind CSS, Python Flask, SQLite, RSA-2048, RSA-PSS (MGF1/SHA-256), ReportLab PDF Engine, and Optical QR Verification.*

---

## 🛡️ Project Overview

**VaxVerify** is a full-stack cybersecurity application designed to issue, manage, and cryptographically verify tamper-proof vaccination certificates. It replaces static paper credentials with mathematically verifiable digital records backed by **asymmetric cryptography (RSA-2048 / RSA-PSS)** and **cryptographic hashing (SHA-256)**.

The platform prevents credential fraud, ensures non-repudiation, protects patient privacy by never exposing plain PII in public QR codes, and includes an interactive **Cryptography Demonstration Lab** that visualizes the SHA-256 Avalanche Effect and shows in real-time why RSA-PSS signature verification fails when any bit is altered.

---

## 🏛️ System Architecture & Cryptography

```
+-----------------------------------------------------------------------------------------+
|                                     FRONTEND (React)                                    |
|   Dashboard  |  Issue Cert  |  QR Scanner (Camera/Upload)  |  Crypto Lab  |  Key Mgmt   |
+--------------------------------------------+--------------------------------------------+
                                             | REST APIs (JSON / JWT)
+--------------------------------------------v--------------------------------------------+
|                                  BACKEND (Python Flask)                                 |
|  - Auth Middleware (JWT + Werkzeug Password Hashing)                                    |
|  - CryptoEngine (RSA-2048 Keygen, Canonical JSON, SHA-256, RSA-PSS Sign & Verify)       |
|  - PDF Generator (ReportLab: Secure Certificate with QR and Signature Attestation)       |
|  - Optical QR Code Generator (Privacy-Preserving Verification Parameters)               |
+--------------------------------------------+--------------------------------------------+
                                             |
                         +-------------------+-------------------+
                         |                                       |
                         v                                       v
          +-----------------------------+         +-----------------------------+
          |       SQLite Database       |         |     Secure Keys Vault       |
          |  - Admins (Hashed Pwds)     |         |  - RSA Private Keys (PKCS#8)|
          |  - Certificates & Hashes    |         |  - RSA Public Keys (X.509)  |
          |  - Verification Logs        |         |  - SHA-256 Fingerprints     |
          |  - Key Registry             |         |  (Private keys never leave) |
          +-----------------------------+         +-----------------------------+
```

### Cryptographic Security Model

1. **Deterministic Canonicalization**:
   Before hashing, certificate attributes (`certificate_id`, `patient_name`, `patient_id`, `age`, `vaccine_name`, `dose_number`, `vaccination_date`, `healthcare_center`, `healthcare_professional`, `issuer`, `issued_at`, `key_id`) are sorted alphabetically and serialized using minimal separators (`separators=(',', ':')`). This ensures bit-for-bit deterministic reproducibility across any operating system.

2. **SHA-256 Cryptographic Digest**:
   A 256-bit cryptographic hash is calculated over the canonical payload. Any modification—even changing a single punctuation mark—triggers the **Avalanche Effect**, drastically changing the resultant digest.

3. **RSA-PSS Digital Signatures**:
   The digest is signed using an active **RSA-2048 private key** using **Probabilistic Signature Scheme (PSS)** with **MGF1 (Mask Generation Function)** and **SHA-256**, using `salt_length = PSS.MAX_LENGTH` per **RFC 8017**. PSS eliminates signature malleability and provides provable security against padding-oracle vulnerabilities.

4. **Public Key Infrastructure (PKI) & Key Rotation**:
   - The private key is held securely on the server (`backend/keys/`) and is **never** sent to the client or browser.
   - Public keys are indexed with unique Key IDs and SHA-256 fingerprints.
   - Administrators can rotate keys at any time. When rotated, new certificates use the new active key, while historical certificates continue to verify seamlessly against their registered public key in the trust store.

5. **Privacy-Preserving QR Codes**:
   Per strict privacy standards, sensitive patient PII is **not** exposed in plaintext QR code strings. The QR code contains an authorized verification pointer (`VAXVERIFY://cert?id=...&kid=...&hash=...`) that directs verifiers to the cryptographic trust engine.

---

## 🚀 Key Features

### 1. Admin Authentication & Role-Based Access
- Secure administrator authentication using **salted PBKDF2/SHA-256 password hashing**.
- Protected administrative endpoints enforced via **JSON Web Tokens (JWT)**.
- Default Admin: `admin` / `AdminPassword123!` (with a 1-click test credential button).

### 2. Live Security Dashboard & Telemetry
- Real DB data metrics: Total Issued, Active Verifiable Credentials, Revoked Credentials, and Verifications Executed.
- **Recharts Interactive Visualizations**:
  - Daily Verification Activity Timeline (Valid vs Invalid vs Revoked).
  - Vaccine Brand Distribution breakdown.
- Live stream of recent certificate issuances and optical scan attempts.

### 3. Certificate Issuance Engine
- Form with validation for patient identity, vaccine details, dose number, and clinic info.
- Auto-generates unique certificate IDs (`VAX-2026-XXXXXX`).
- Computes SHA-256 digest and applies RSA-PSS digital signature.
- Automatically compiles a downloadable **ReportLab PDF Certificate** with official layout, verification seals, and embedded QR code.

### 4. Multi-Modal QR Verification Terminal
- **Live Camera Scanner**: Real-time barcode/QR detection from device webcams or cameras powered by `html5-qrcode`.
- **QR Image File Upload**: Drag-and-drop or upload photo/screenshot of any certificate QR code.
- **Manual ID Query**: Direct certificate lookup and validation.
- **Instant Cryptographic Verdicts**:
  - 🟢 **VALID**: Authentic certificate, verified RSA-PSS signature, SHA-256 digest match, and celebration confetti.
  - 🔴 **INVALID**: Cryptographic signature failure (tampering detected) or unregistered certificate.
  - 🟡 **REVOKED**: Authentic signature, but revoked by health authorities (displays official revocation reason and timestamp).

### 5. Interactive Cryptography Lab (Tamper Demonstration)
- Load any issued certificate.
- Inspect original canonical JSON, original SHA-256 hash, and original RSA-PSS signature.
- Live editor allows mutating any field (e.g. changing patient name from "Eleanor Vance" to "Fake Name", changing dose from 1 to 2, or modifying the clinic).
- Real-time side-by-side comparison:
  - Demonstrates the **SHA-256 Avalanche Effect** (hash comparison).
  - Demonstrates **RSA-PSS Signature Verification Failure** with exact cryptographic exceptions.
  - Educational deep-dive explaining why non-repudiation protects public health credentials.

### 6. Certificate Registry & Management
- Searchable and filterable registry (search by patient name, ID, cert ID, vaccine; filter by VALID, REVOKED, ALL).
- Modal inspection with full details, QR viewer, and one-click ReportLab PDF download.
- Administrative revocation dialog requiring official revocation reason.

### 7. Forensic Verification History Logs
- Immutable audit log tracking every verification event:
  - Event ID and timestamp
  - Scanned target certificate ID
  - Verification method (`CAMERA_QR`, `IMAGE_UPLOAD`, `MANUAL_ID`, `ISSUANCE`, `REVOCATION_ACTION`)
  - Verification verdict (`VALID`, `INVALID`, `REVOKED`)
  - Recalculated SHA-256 hash
  - Client user-agent and audit notes

### 8. RSA Key Management & Rotation
- Displays active RSA-2048 root key, creation timestamp, and SHA-256 fingerprint.
- Formatted PEM SubjectPublicKeyInfo viewer with 1-click clipboard copy.
- 1-Click Key Rotation generates a fresh 2048-bit keypair, updates active status, and archives older keys into the historical trust store.

---

## 💻 Tech Stack

| Component | Technology | Description |
|-----------|------------|-------------|
| **Frontend** | React 19, JavaScript, Vite | High performance single-page application |
| **Styling** | Tailwind CSS v4, Lucide Icons | Modern cybersecurity theme (Navy, Teal, Cyan, Slate) |
| **Data Viz** | Recharts | Dynamic interactive verification and distribution charts |
| **Optical QR** | `html5-qrcode`, `canvas-confetti` | Real-time webcam scanning & image file QR decoding |
| **Backend** | Python 3.12, Flask, Flask-CORS | REST API server with JWT authentication |
| **Cryptography** | Python `cryptography` library | Real RSA-2048, RSA-PSS padding, MGF1, SHA-256 |
| **Database** | SQLite3 | ACID-compliant relational storage with foreign keys |
| **PDF Engine** | ReportLab 5.1 | Professional vector PDF certificate rendering |
| **QR Engine** | Python `qrcode`, Pillow | Deterministic verification QR code image generation |

---

## 🛠️ Step-by-Step Windows Installation & Execution

### Prerequisites
Make sure **Python 3.10+** and **Node.js 18+** are installed on your Windows machine:
```powershell
python --version
node --version
npm --version
```

---

### Method 1: One-Click Quick Launch (Recommended)

1. Open **PowerShell** in the `crypto` folder:
   ```powershell
   cd C:\Users\Dhruthi\Desktop\crypto
   ```
2. Run the included PowerShell launcher:
   ```powershell
   .\start.ps1
   ```
   *This automatically seeds the database, launches the Flask backend on port 5000, launches Vite on port 5173, and opens both service windows.*
3. Open your browser and navigate to:
   ```
   http://localhost:5173
   ```

---

### Method 2: Manual Step-by-Step Terminal Launch

#### Step 1: Set Up and Run the Python Backend
Open a terminal in `backend/`:
```powershell
cd C:\Users\Dhruthi\Desktop\crypto\backend

# Install Python dependencies
python -m pip install -r requirements.txt

# Seed sample certificates, keys, and admin account
python seed_data.py

# Start the Flask API server
python app.py
```
*The backend API will start on `http://127.0.0.1:5000`.*

#### Step 2: Set Up and Run the React Frontend
Open a **second terminal** in `frontend/`:
```powershell
cd C:\Users\Dhruthi\Desktop\crypto\frontend

# Install node dependencies (if not already installed)
npm install

# Start the Vite development server
npm run dev
```
*The React UI will start on `http://localhost:5173`.*

---

## 🔑 Default Administrator Credentials

| Role | Username | Password |
|------|----------|----------|
| **Chief Cryptographic Officer** | `admin` | `AdminPassword123!` |

*(A convenient "Autofill Default Admin Account" button is also provided on the login page for instantaneous testing).*

---

## 🧪 Pre-Configured Test Scenarios

The system includes pre-seeded certificates and keys for immediate verification testing:

| Scenario | Certificate ID | Patient Name | Expected Result | Description |
|----------|----------------|--------------|-----------------|-------------|
| **Authentic Certificate** | `VAX-2026-A0019` | Eleanor Vance | 🟢 **VALID** | Real RSA-PSS signature verified, SHA-256 intact. |
| **Authentic Certificate** | `VAX-2026-A0039` | Priya Sharma | 🟢 **VALID** | Real Novavax record with verified signature. |
| **Revoked Batch Record** | `VAX-2026-A0069` | Gabriel Rossi | 🟡 **REVOKED** | Signature matches, but batch recalled due to cold-chain breach. |
| **Superseded Record** | `VAX-2026-A0089` | Tariq Thorne | 🟡 **REVOKED** | Revoked in favor of unified international registry record. |
| **Forged / Unregistered** | `VAX-FORGED-99999`| Unknown | 🔴 **INVALID** | Certificate identifier not found in trust store. |

---

## 🔬 Automated End-to-End Cryptographic Test Suite

An automated test suite (`test_e2e.py`) validates the entire cryptographic pipeline:
```powershell
cd C:\Users\Dhruthi\Desktop\crypto\backend
python test_e2e.py
```

### Test Suite Output:
```
============================================================
      VAXVERIFY END-TO-END CRYPTOGRAPHIC TEST SUITE
============================================================

--- TEST 1: Admin Authentication & Password Hashing ---
[PASS] Reject invalid credentials 
[PASS] Accept valid admin credentials 
[PASS] JWT Token returned 

--- TEST 2: Dashboard Telemetry & Analytics ---
[PASS] Dashboard stats 200 OK 
[PASS] Total issued > 0 (Total: 8)
[PASS] Vaccine distribution present 
[PASS] Active signing key reported 

--- TEST 3: Issue New Certificate with Real RSA-PSS Signature ---
[PASS] Certificate issuance 201 Created 
[PASS] Valid Certificate ID format (VAX-2026-XXXXXX)
[PASS] SHA-256 Hash present 
[PASS] RSA-PSS Signature present 
[PASS] QR code path exists 
[PASS] PDF file exists 

--- TEST 4: Verification of Authentic, Revoked & Forged Certificates ---
[PASS] Newly issued cert is VALID 
[PASS] Hash matches in audit 
[PASS] Signature verified 
[PASS] Known revoked cert returns REVOKED 
[PASS] Revocation reason provided 
[PASS] Unregistered ID returns INVALID 

--- TEST 5: Cryptography Lab & Tamper Detection ---
[PASS] Tamper audit 200 OK 
[PASS] Avalanche effect: hashes do NOT match 
[PASS] RSA-PSS signature verification FAILS for altered payload 
[PASS] Fraud detected verdict 

--- TEST 6: Certificate Revocation Workflow ---
[PASS] Revoke action 200 OK 
[PASS] Re-verification now returns REVOKED 
[PASS] PDF download endpoint returns 200 application/pdf 

--- TEST 7: RSA Key Management & Rotation ---
[PASS] Keys list 200 OK 
[PASS] Keys returned 
[PASS] Private key NEVER exposed in public API 
[PASS] Key rotation 200 OK 
[PASS] New key is ACTIVE 
[PASS] New key fingerprint generated 
[PASS] Cert with retired key still successfully verifies in trust store 

============================================================
RESULTS: 33 PASSED, 0 FAILED
============================================================
```

---

## 📁 Repository Directory Structure

```
crypto/
├── backend/
│   ├── app.py                     # Flask REST API & static SPA server
│   ├── config.py                  # Server configuration, paths, JWT secrets
│   ├── crypto_engine.py           # RSA-2048, RSA-PSS, SHA-256, Canonical JSON
│   ├── database.py                # SQLite schema, queries, admin auth, logs
│   ├── pdf_generator.py           # ReportLab PDF certificate compiler
│   ├── seed_data.py               # Realistic dataset seed script
│   ├── test_e2e.py                # 33-point automated cryptographic test suite
│   ├── requirements.txt           # Python dependencies
│   ├── vaxverify.db               # SQLite database file
│   ├── keys/                      # RSA private and public PEM files
│   ├── certificates_pdf/          # Generated PDF certificates
│   └── qrcodes/                   # Generated QR code image files
├── frontend/
│   ├── package.json
│   ├── vite.config.js             # Vite configuration with API proxy
│   ├── src/
│   │   ├── main.jsx               # React DOM entry point
│   │   ├── App.jsx                # Layout, routes, global state
│   │   ├── index.css              # Tailwind CSS & cybersecurity theme
│   │   ├── api.js                 # Unified API client
│   │   ├── context/
│   │   │   └── AuthContext.jsx    # Authentication & JWT state
│   │   ├── components/
│   │   │   ├── Navbar.jsx         # App header & active key indicator
│   │   │   ├── Sidebar.jsx        # Navigation sidebar
│   │   │   ├── CertificateBadge.jsx # High-fidelity status badges
│   │   │   ├── QRScannerModal.jsx # Camera & image upload QR scanner
│   │   │   ├── CertificateDetailModal.jsx # Certificate inspection drawer
│   │   │   └── RevokeModal.jsx    # Administrative revocation dialog
│   │   └── pages/
│   │       ├── Dashboard.jsx      # Telemetry, metrics, Recharts trends
│   │       ├── IssueCertificate.jsx # Issuance form & instant PDF download
│   │       ├── VerifyCertificate.jsx# Camera/Image/Manual QR verification
│   │       ├── CryptoLab.jsx      # Interactive Avalanche Effect playground
│   │       ├── CertificateList.jsx# Certificate registry & management
│   │       ├── VerificationHistory.jsx # Forensic audit logs
│   │       ├── KeyManagement.jsx  # RSA key rotation & fingerprint viewer
│   │       └── Login.jsx          # Secure admin login portal
├── run_backend.bat                # Windows Batch launcher for backend
├── run_frontend.bat               # Windows Batch launcher for frontend
├── start.ps1                      # Windows PowerShell unified launcher
└── README.md                      # Comprehensive documentation
```

---

## 📜 License & Compliance
This software adheres to **RFC 8017 (PKCS #1 v2.2)** for RSA-PSS digital signatures and NIST FIPS 180-4 for Secure Hash Standard (SHA-256). Designed for high-assurance healthcare and public health environments.

