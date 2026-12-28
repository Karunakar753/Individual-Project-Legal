import os
import uuid
import json
from reportlab.lib.pagesizes import letter
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib import colors
from sqlalchemy.orm import Session

from backend.app.core.config import settings
from backend.app.models.database_models import Document, DocumentChunk
from backend.app.services.pdf_service import PDFService
from backend.app.services.chunking_service import ChunkingService
from backend.app.services.embedding_service import embedding_service

def generate_synthetic_pdf(filepath: str, title: str, paragraphs_by_page: list) -> str:
    """Generates a multi-page synthetic legal PDF for testing and demonstration."""
    doc = SimpleDocTemplate(filepath, pagesize=letter, leftMargin=50, rightMargin=50, topMargin=50, bottomMargin=50)
    styles = getSampleStyleSheet()

    h_style = ParagraphStyle(
        'DocH',
        parent=styles['Heading1'],
        fontSize=15,
        leading=18,
        textColor=colors.HexColor('#0f172a'),
        alignment=1 # Center
    )
    b_style = ParagraphStyle(
        'DocB',
        parent=styles['Normal'],
        fontSize=10,
        leading=14,
        textColor=colors.HexColor('#1e293b'),
        spaceAfter=10
    )

    story = []
    for page_idx, page_paragraphs in enumerate(paragraphs_by_page):
        if page_idx == 0:
            story.append(Paragraph(title, h_style))
            story.append(Spacer(1, 15))

        for p_text in page_paragraphs:
            story.append(Paragraph(p_text, b_style))

        if page_idx < len(paragraphs_by_page) - 1:
            from reportlab.platypus import PageBreak
            story.append(PageBreak())

    doc.build(story)
    return filepath

def seed_sample_legal_documents(db: Session):
    """Checks if documents exist; if empty, creates and indexes 3 synthetic legal documents."""
    existing_count = db.query(Document).count()
    if existing_count > 0:
        return

    sample_dir = os.path.join(settings.UPLOAD_DIRECTORY, "sample_data")
    os.makedirs(sample_dir, exist_ok=True)

    # Document 1: Master Services Agreement
    doc1_path = os.path.join(sample_dir, "Synthetic_Master_Services_Agreement_2024.pdf")
    doc1_content = [
        # Page 1
        [
            "<b>[SYNTHETIC TEST DATA - FOR DEMONSTRATION & RESEARCH USE ONLY]</b>",
            "<b>MASTER SERVICES AGREEMENT</b>",
            "This Master Services Agreement ('Agreement') is entered into as of January 15, 2024, by and between Acme Enterprise Solutions Corp., a Delaware corporation ('Client'), and CloudTech Infrastructure Inc., a California corporation ('Provider').",
            "<b>RECITALS:</b> WHEREAS, Client desires to retain Provider to furnish cloud database orchestration and analytics services, and Provider agrees to render such services subject to the terms and covenants contained herein.",
            "<b>SECTION 1. SCOPE OF SERVICES:</b> Provider shall deliver enterprise software hosting, real-time data indexing, and 24/7 technical infrastructure maintenance as detailed in applicable Statements of Work ('SOW')."
        ],
        # Page 2
        [
            "<b>SECTION 4. SERVICE LEVEL AGREEMENT & PERFORMANCE:</b> Provider warrants that the SaaS platform will achieve a monthly service availability of 99.9%, excluding scheduled routine maintenance windows announced seventy-two (72) hours in advance.",
            "<b>SECTION 6. FEES AND PAYMENT TERMS:</b> Client shall pay monthly subscription fees in the sum of $25,000 within thirty (30) calendar days from receipt of Provider's invoice. Late remittances shall accrue interest at 1.5% per month.",
            "<b>SECTION 8. CONFIDENTIALITY:</b> Each party agrees to safeguard all proprietary materials and trade secrets disclosed by the other party. Receiving Party shall not disclose Confidential Information without prior written authorization."
        ],
        # Page 3
        [
            "<b>SECTION 9. TERM AND TERMINATION:</b>",
            "<b>9.1 Term:</b> This Agreement commences on the Effective Date and shall remain in effect for an initial term of two (2) years.",
            "<b>9.2 Termination for Convenience:</b> Either party may terminate this Agreement at any time without cause by providing at least thirty (30) days prior written notice to the other party.",
            "<b>SECTION 12. LIMITATION OF LIABILITY:</b> Except for indemnification obligations under Section 11 or willful misconduct, in no event shall either party's aggregate cumulative liability exceed the total fees paid by Client in the preceding twelve (12) months ($300,000 maximum).",
            "<b>SECTION 16. GOVERNING LAW:</b> This Agreement shall be governed by and construed under the laws of the State of Delaware, without giving effect to conflict of laws principles."
        ]
    ]

    # Document 2: Court Judgment
    doc2_path = os.path.join(sample_dir, "Synthetic_Supreme_Court_Judgment_Apex_v_Board.pdf")
    doc2_content = [
        # Page 1
        [
            "<b>[SYNTHETIC TEST DATA - FOR DEMONSTRATION & RESEARCH USE ONLY]</b>",
            "<b>IN THE SUPREME COURT OF APEXIA</b>",
            "<b>APPELLATE JURISDICTION - CIVIL APPEAL NO. 4182 OF 2023</b>",
            "<b>Apex Logistics Private Limited</b> ... Appellant",
            "<b>Versus</b>",
            "<b>State Environmental Compliance Board & Ors.</b> ... Respondents",
            "<b>CORAM:</b> HON'BLE JUSTICE R. K. MENON, HON'BLE JUSTICE S. C. SHARMA",
            "<b>JUDGMENT:</b> The appellant company challenges the judgment of the Appellate Tribunal affirming an environmental penalty order of $500,000 and mandatory site closure."
        ],
        # Page 2
        [
            "<b>FINDINGS OF FACT:</b> It is not in dispute that appellant operates a transport transshipment hub handling containerized freight. On June 12, 2023, the State Board conducted a surprise inspection and cited non-compliance with the Effluent Remediation Guidelines.",
            "The appellant contended that the statutory show-cause notice was defective as it failed to provide the mandatory fourteen (14) days response window required under Section 14(2) of the Environment Act.",
            "<b>OPERATIVE ORDER:</b> We find merit in the contention that procedural due process was compromised. Paragraph 42: The appellant company is directed to complete site drainage remediation within 90 days. The punitive monetary fine of $500,000 is hereby set aside. Appeal is allowed in part."
        ]
    ]

    # Document 3: Legal Notice
    doc3_path = os.path.join(sample_dir, "Synthetic_Legal_Notice_Demand_for_Cure.pdf")
    doc3_content = [
        # Page 1
        [
            "<b>[SYNTHETIC TEST DATA - FOR DEMONSTRATION & RESEARCH USE ONLY]</b>",
            "<b>FORMAL LEGAL NOTICE & DEMAND FOR CURE</b>",
            "Date: March 10, 2024",
            "<b>To:</b> Lexicon Technology Ventures LLC, Attention: Managing Director",
            "<b>From:</b> Legal Counsel for Meridian Capital Partners Ltd.",
            "<b>SUBJECT: NOTICE OF MATERIAL DEFAULT UNDER FINANCING FACILITY</b>",
            "PLEASE TAKE NOTICE that your organization is in material default of Clause 7.1 of the Credit Agreement dated August 1, 2022, due to non-payment of the quarterly interest installment of $120,000 due on February 28, 2024.",
            "DEMAND IS HEREBY MADE that you cure said monetary default within fifteen (15) business days following receipt of this registered notice. Failure to cure shall result in immediate loan acceleration."
        ]
    ]

    docs_to_seed = [
        (doc1_path, "Master Services Agreement (Acme Corp & CloudTech Inc) [Synthetic]", doc1_content),
        (doc2_path, "Supreme Court Judgment - Apex Logistics v. State Board [Synthetic]", doc2_content),
        (doc3_path, "Legal Notice - Material Default & Demand for Cure [Synthetic]", doc3_content)
    ]

    for fpath, title, pages_data in docs_to_seed:
        generate_synthetic_pdf(fpath, title, pages_data)
        pdf_meta = PDFService.extract_text_and_metadata(fpath)
        chunks = ChunkingService.chunk_pages(pdf_meta["pages"])

        doc_id = str(uuid.uuid4())
        doc_rec = Document(
            id=doc_id,
            filename=os.path.basename(fpath),
            original_name=os.path.basename(fpath),
            file_path=fpath,
            file_size_bytes=os.path.getsize(fpath),
            page_count=pdf_meta["page_count"],
            chunk_count=len(chunks),
            doc_type=pdf_meta["doc_type"],
            is_scanned=False,
            ocr_needed=False,
            title=title,
            parties=json.dumps(pdf_meta["parties"]),
            extracted_metadata=json.dumps(pdf_meta.get("raw_metadata", {}))
        )
        db.add(doc_rec)

        for c in chunks:
            chunk_db = DocumentChunk(
                id=str(uuid.uuid4()),
                document_id=doc_id,
                chunk_index=c["chunk_index"],
                page_number=c["page_number"],
                text=c["text"],
                token_count=c["token_count"],
                char_start=c["char_start"],
                char_end=c["char_end"]
            )
            db.add(chunk_db)

        embedding_service.add_chunks(doc_id, os.path.basename(fpath), chunks)

    db.commit()
    print("[SeedService] Successfully seeded 3 synthetic legal documents into DB and ChromaDB index.")
