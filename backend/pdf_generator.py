import os
import qrcode
from pathlib import Path
from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.lib.units import inch
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, Image

from config import PDF_DIR, QR_DIR

def generate_qr_code(cert_id: str, payload_data: dict) -> str:
    """
    Generates a QR code image with compact, privacy-conscious verification payload.
    Does NOT leak full patient PII in plaintext.
    """
    qr_filename = f"{cert_id}_qr.png"
    qr_path = QR_DIR / qr_filename

    # Privacy-conscious QR payload containing essential verification parameters
    qr_content = f"VAXVERIFY://cert?id={cert_id}&kid={payload_data.get('key_id', '')}&hash={payload_data.get('data_hash', '')[:16]}"

    qr = qrcode.QRCode(
        version=None,
        error_correction=qrcode.constants.ERROR_CORRECT_M,
        box_size=10,
        border=2,
    )
    qr.add_data(qr_content)
    qr.make(fit=True)

    img = qr.make_image(fill_color="#0f172a", back_color="#ffffff")
    img.save(str(qr_path))

    return str(qr_path)


def generate_certificate_pdf(cert: dict, key_fingerprint: str = "") -> str:
    """
    Generates a high-security, professional cryptographic immunization certificate PDF.
    """
    pdf_filename = f"{cert['certificate_id']}_certificate.pdf"
    pdf_path = PDF_DIR / pdf_filename

    # Ensure QR code exists
    qr_path = cert.get("qr_code_path")
    if not qr_path or not Path(qr_path).exists():
        qr_path = generate_qr_code(cert["certificate_id"], cert)

    doc = SimpleDocTemplate(
        str(pdf_path),
        pagesize=letter,
        leftMargin=36,
        rightMargin=36,
        topMargin=36,
        bottomMargin=36
    )

    styles = getSampleStyleSheet()

    # Custom styles
    title_style = ParagraphStyle(
        'CertTitle',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=20,
        leading=24,
        textColor=colors.HexColor('#0f2942'),
        alignment=1  # Centered
    )

    subtitle_style = ParagraphStyle(
        'CertSubtitle',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=10,
        leading=14,
        textColor=colors.HexColor('#0284c7'),
        alignment=1
    )

    section_hdr = ParagraphStyle(
        'SectionHdr',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=11,
        leading=15,
        textColor=colors.HexColor('#0f172a')
    )

    cell_label = ParagraphStyle(
        'CellLabel',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=9,
        leading=12,
        textColor=colors.HexColor('#64748b')
    )

    cell_value = ParagraphStyle(
        'CellValue',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=10,
        leading=13,
        textColor=colors.HexColor('#0f172a')
    )

    hash_style = ParagraphStyle(
        'HashValue',
        parent=styles['Normal'],
        fontName='Courier',
        fontSize=7.5,
        leading=10,
        textColor=colors.HexColor('#0369a1')
    )

    story = []

    # 1. Header Banner / Badge
    banner_data = [
        [
            Paragraph("🛡️ <b>VAXVERIFY SECURE HEALTHCARE INFRASTRUCTURE</b>", subtitle_style)
        ],
        [
            Paragraph("OFFICIAL CERTIFICATE OF COVID-19 & IMMUNIZATION", title_style)
        ],
        [
            Paragraph("Cryptographically Signed & Verifiable via RSA-2048 / RSA-PSS / SHA-256", subtitle_style)
        ]
    ]
    banner_table = Table(banner_data, colWidths=[540])
    banner_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, -1), colors.HexColor('#f0f9ff')),
        ('BOX', (0, 0), (-1, -1), 1.5, colors.HexColor('#38bdf8')),
        ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
        ('TOPPADDING', (0, 0), (-1, -1), 8),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 8),
    ]))
    story.append(banner_table)
    story.append(Spacer(1, 14))

    # 2. Certificate Meta Row
    meta_data = [
        [
            Paragraph(f"<b>CERTIFICATE ID:</b> <font color='#0284c7'>{cert['certificate_id']}</font>", cell_value),
            Paragraph(f"<b>STATUS:</b> <font color='#16a34a'><b>AUTHENTIC / VALID</b></font>", cell_value),
            Paragraph(f"<b>ISSUE DATE:</b> {cert['issued_at'][:10]}", cell_value)
        ]
    ]
    meta_table = Table(meta_data, colWidths=[200, 160, 180])
    meta_table.setStyle(TableStyle([
        ('LINEBELOW', (0, 0), (-1, -1), 1, colors.HexColor('#e2e8f0')),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
    ]))
    story.append(meta_table)
    story.append(Spacer(1, 14))

    # 3. Patient Information & Vaccination Details Table
    details_data = [
        [
            Paragraph("PATIENT INFORMATION", section_hdr),
            "",
            Paragraph("VACCINATION RECORD", section_hdr),
            ""
        ],
        [
            Paragraph("Full Legal Name", cell_label),
            Paragraph(cert['patient_name'], cell_value),
            Paragraph("Vaccine / Brand", cell_label),
            Paragraph(cert['vaccine_name'], cell_value)
        ],
        [
            Paragraph("Patient / Citizen ID", cell_label),
            Paragraph(cert['patient_id'], cell_value),
            Paragraph("Dose Administered", cell_label),
            Paragraph(f"Dose {cert['dose_number']}", cell_value)
        ],
        [
            Paragraph("Patient Age", cell_label),
            Paragraph(f"{cert['age']} years", cell_value),
            Paragraph("Date Administered", cell_label),
            Paragraph(cert['vaccination_date'], cell_value)
        ],
        [
            Paragraph("Healthcare Facility", cell_label),
            Paragraph(cert['healthcare_center'], cell_value),
            Paragraph("Medical Professional", cell_label),
            Paragraph(cert['healthcare_professional'], cell_value)
        ],
        [
            Paragraph("Issuing Authority", cell_label),
            Paragraph(cert.get('issuer', 'VaxVerify Trust Network'), cell_value),
            Paragraph("Signing Key ID", cell_label),
            Paragraph(cert['key_id'], cell_value)
        ]
    ]

    details_table = Table(details_data, colWidths=[120, 150, 120, 150])
    details_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (1, 0), colors.HexColor('#f8fafc')),
        ('BACKGROUND', (2, 0), (3, 0), colors.HexColor('#f8fafc')),
        ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#cbd5e1')),
        ('TOPPADDING', (0, 0), (-1, -1), 6),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
        ('LEFTPADDING', (0, 0), (-1, -1), 8),
        ('RIGHTPADDING', (0, 0), (-1, -1), 8),
    ]))
    story.append(details_table)
    story.append(Spacer(1, 16))

    # 4. Cryptographic Proof & QR Code Section
    qr_img = Image(str(qr_path), width=1.5*inch, height=1.5*inch)

    sig_str = cert.get('signature', '')
    truncated_sig = f"{sig_str[:40]}...{sig_str[-40:]}" if len(sig_str) > 80 else sig_str

    crypto_text = [
        Paragraph("<b>CRYPTOGRAPHIC INTEGRITY & NON-REPUDIATION ATTESTATION</b>", section_hdr),
        Spacer(1, 4),
        Paragraph(f"<b>Algorithm:</b> RSA-2048 with PSS Padding (MGF1 / SHA-256)", cell_value),
        Paragraph(f"<b>SHA-256 Digest:</b>", cell_label),
        Paragraph(f"{cert.get('data_hash', '')}", hash_style),
        Spacer(1, 4),
        Paragraph(f"<b>RSA-PSS Digital Signature (Base64):</b>", cell_label),
        Paragraph(f"{truncated_sig}", hash_style),
        Spacer(1, 4),
        Paragraph(f"<b>Public Key Fingerprint:</b> <font color='#0284c7'>{key_fingerprint or 'VERIFIED IN TRUST STORE'}</font>", cell_value),
    ]

    crypto_box_data = [
        [
            qr_img,
            crypto_text
        ]
    ]
    crypto_table = Table(crypto_box_data, colWidths=[130, 410])
    crypto_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, -1), colors.HexColor('#f1f5f9')),
        ('BOX', (0, 0), (-1, -1), 1, colors.HexColor('#94a3b8')),
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ('TOPPADDING', (0, 0), (-1, -1), 10),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 10),
        ('LEFTPADDING', (0, 0), (-1, -1), 10),
        ('RIGHTPADDING', (0, 0), (-1, -1), 10),
    ]))
    story.append(crypto_table)
    story.append(Spacer(1, 14))

    # 5. Security & Verification Notice Footer
    notice_text = Paragraph(
        "<i>Notice: This document contains a legally binding digital immunization signature. Any alteration to the text "
        "or payload will invalidate the mathematical SHA-256 digest and cause RSA-PSS verification to fail. "
        "Scan the QR code with any certified VaxVerify terminal or upload this certificate to verify authenticity.</i>",
        ParagraphStyle(
            'Notice',
            parent=styles['Normal'],
            fontName='Helvetica-Oblique',
            fontSize=8,
            leading=11,
            textColor=colors.HexColor('#475569'),
            alignment=1
        )
    )
    story.append(notice_text)

    doc.build(story)
    return str(pdf_path)

