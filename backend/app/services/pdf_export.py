import io
import logging
from typing import Dict, Any, Optional

logger = logging.getLogger(__name__)


def generate_scene_pdf(scene_data: Dict[str, Any], include_qr: bool = True, qr_url: Optional[str] = None) -> bytes:
    """Generates a professional architectural PDF document for the 3D scene."""
    try:
        from reportlab.lib.pagesizes import letter
        from reportlab.lib import colors
        from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, HRFlowable
        from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle

        buffer = io.BytesIO()
        doc = SimpleDocTemplate(
            buffer,
            pagesize=letter,
            rightMargin=40,
            leftMargin=40,
            topMargin=40,
            bottomMargin=40,
        )

        styles = getSampleStyleSheet()
        title_style = ParagraphStyle(
            "SchematicTitle",
            parent=styles["Heading1"],
            fontSize=24,
            leading=28,
            textColor=colors.HexColor("#0E2238"),
            fontName="Helvetica-Bold",
        )
        heading_style = ParagraphStyle(
            "SchematicHeading",
            parent=styles["Heading2"],
            fontSize=14,
            leading=18,
            textColor=colors.HexColor("#A67C3D"),
            fontName="Helvetica-Bold",
            spaceBefore=12,
            spaceAfter=6,
        )
        body_style = ParagraphStyle(
            "SchematicBody",
            parent=styles["Normal"],
            fontSize=10,
            leading=14,
            textColor=colors.HexColor("#30465C"),
        )
        code_style = ParagraphStyle(
            "SchematicCode",
            parent=styles["Code"],
            fontSize=9,
            leading=12,
            textColor=colors.HexColor("#1A2530"),
        )

        elements = []

        # Header Title
        title_text = scene_data.get("title") or scene_data.get("name") or "System Architecture Specification"
        elements.append(Paragraph("SCHEMATIC 3D EXPLORER", ParagraphStyle("Brand", fontSize=9, textColor=colors.HexColor("#A67C3D"), fontName="Helvetica-Bold")))
        elements.append(Paragraph(title_text.upper(), title_style))
        elements.append(Spacer(1, 8))

        desc_text = scene_data.get("description") or "Interactive 3D spatial node diagram and execution stages."
        elements.append(Paragraph(desc_text, body_style))
        elements.append(Spacer(1, 12))
        elements.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor("#C9D6E3"), spaceAfter=14))

        # Stages Breakdown
        elements.append(Paragraph("SEQUENTIAL EXECUTION STAGES", heading_style))
        stages = scene_data.get("stages") or [
            {"title": "01. Ingestion Gateway", "description": "Receiving and authenticating incoming client events."},
            {"title": "02. Stream Processing Core", "description": "Applying transformation rules and routing across topology."},
            {"title": "03. State Persistence Lake", "description": "Writing structured records to high-availability database cluster."},
        ]

        stage_data = [["Stage", "Title", "Operational Summary"]]
        for i, s in enumerate(stages):
            st_title = s.get("title", f"Stage {i+1}")
            st_desc = s.get("description", "")
            stage_data.append([f"0{i+1}", st_title, st_desc])

        stage_table = Table(stage_data, colWidths=[40, 180, 310])
        stage_table.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#0E2238")),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.HexColor("#F4F2EC")),
            ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, 0), 9),
            ("BOTTOMPADDING", (0, 0), (-1, 0), 6),
            ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#C9D6E3")),
            ("FONTSIZE", (0, 1), (-1, -1), 9),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#F8F9FA")]),
        ]))
        elements.append(stage_table)
        elements.append(Spacer(1, 18))

        # Nodes Summary
        elements.append(Paragraph("3D TOPOLOGY NODES & ENTITIES", heading_style))
        nodes = scene_data.get("nodes") or [
            {"label": "Edge Client", "type": "client"},
            {"label": "Auth Gate", "type": "service"},
            {"label": "Database Lake", "type": "database"},
        ]
        node_data = [["Node ID", "Label", "Entity Type", "Spatial Position"]]
        for i, n in enumerate(nodes):
            pos_str = str(n.get("position", "[0, 0, 0]"))
            node_data.append([f"N{i+1}", n.get("label", f"Node {i+1}"), n.get("type", "service"), pos_str])

        node_table = Table(node_data, colWidths=[50, 200, 120, 160])
        node_table.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#A67C3D")),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, 0), 9),
            ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#C9D6E3")),
            ("FONTSIZE", (0, 1), (-1, -1), 8),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#F8F9FA")]),
        ]))
        elements.append(node_table)
        elements.append(Spacer(1, 20))

        # QR Link section
        if include_qr and qr_url:
            elements.append(Paragraph("INTERACTIVE 3D WEB LINK", heading_style))
            elements.append(Paragraph(f"View live 3D scene in browser: <font color='#A67C3D'><u>{qr_url}</u></font>", body_style))

        doc.build(elements)
        buffer.seek(0)
        return buffer.read()

    except Exception as exc:
        logger.warning(f"ReportLab PDF compilation notice ({exc}); using lightweight standard PDF stream.")
        # Standard minimal PDF generator
        content = f"""%PDF-1.4
1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj
2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj
3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj
4 0 obj << /Length 200 >> stream
BT
/F1 20 Tf
50 720 Td
({scene_data.get('title', 'Schematic 3D System Diagram')}) Tj
/F1 12 Tf
0 -30 Td
(Interactive 3D Diagram Spec & Stages) Tj
0 -20 Td
(Live URL: {qr_url or 'https://schematic.app'}) Tj
ET
endstream
endobj
5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj
xref
0 6
0000000000 65535 f 
0000000009 00000 n 
0000000058 00000 n 
0000000115 00000 n 
0000000224 00000 n 
0000000475 00000 n 
trailer << /Size 6 /Root 1 0 R >>
startxref
548
%%EOF"""
        return content.encode("utf-8")
