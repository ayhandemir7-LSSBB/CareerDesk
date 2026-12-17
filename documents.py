"""Render selectable text to A4, then check page count and extracted claims."""
from io import BytesIO
from pathlib import Path
from threading import RLock
import re
from xml.sax.saxutils import escape

from pypdf import PdfReader
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas
from reportlab.platypus import Paragraph

FONTS = [
    ("/System/Library/Fonts/Supplemental", ["Arial", "Arial Bold", "Arial Italic"]),
    ("/usr/share/fonts/truetype/liberation2", ["LiberationSans-" + x for x in ("Regular", "Bold", "Italic")]),
    ("/usr/share/fonts/truetype/liberation", ["LiberationSans-" + x for x in ("Regular", "Bold", "Italic")]),
]
for folder, names in FONTS:
    files = [Path(folder) / (n + ".ttf") for n in names]
    if all(f.is_file() for f in files):
        for style, src in zip(["Desk", "DeskB", "DeskI"], files):
            pdfmetrics.registerFont(TTFont(style, str(src)))
        break
else:
    raise RuntimeError("Install Arial or Liberation Sans before running Career Desk.")
pdfmetrics.registerFontFamily("Desk", normal="Desk", bold="DeskB", italic="DeskI", boldItalic="DeskB")
SIZES = dict(name=20, section=11.5, tag=10.5, role=10.5, firm=10.5, contact=9, links=9,
             italic=9, foot=8, letter=11, subject=12)
SPACE = dict(name=0, tag=2, contact=2, links=0, section=9, firm=5, role=4, italic=0,
             foot=6, skill=5, letter=14, subject=22)
LOCK = RLock()


def render(rows, pages, rules):
    if not isinstance(rows, list) or not 5 < len(rows) <= 120:
        raise ValueError("Invalid document length.")
    with LOCK:
        return _render(rows, pages, rules)


def _render(rows, pages, rules):
    out = BytesIO()
    width, height = A4
    margin, page = 28.45, 1
    pdf = Canvas(out, pagesize=A4)
    pdf.setTitle("Curriculum Vitae" if pages == 2 else "Cover Letter")
    pdf.setAuthor(rows[0]["text"][:100])
    y = height - margin
    for row in rows:
        kind, text = row["kind"], row["text"].strip()
        if kind == "page":
            pdf.showPage()
            page += 1
            y = height - margin
            continue
        if not text:
            continue
        if len(text) > 5500:
            raise ValueError("Please shorten the draft before downloading.")
        font = "DeskB" if kind in {"name", "firm", "role", "section", "subject"} else (
            "DeskI" if kind in {"italic", "tag", "foot"} else "Desk")
        glyphs = pdfmetrics.getFont(font).face.charToGlyph
        missing = {c for c in text if ord(c) not in glyphs and not c.isspace()}
        if missing:
            raise ValueError("Remove unsupported symbols before export " + " ".join(sorted(missing))[:20])
        size = SIZES.get(kind, 9.5)
        step = 15.6 if kind == "letter" else size * 1.22
        pad = 15.5 if kind in ("lead", "bullet") else 0
        center = kind in ("name", "tag", "contact", "links")
        y -= SPACE.get(kind, 3)
        if kind == "foot":
            pdf.setLineWidth(0.7)
            pdf.line(margin, y, width - margin, y)
            y -= 6
        style = ParagraphStyle(kind, fontName=font, fontSize=size, leading=step, alignment=int(center))
        body = escape(text).replace("\n", "<br/>")
        if kind in ("lead", "skill") and ":" in body:
            left, right = body.split(":", 1)
            body = "<b>" + left + ":</b>" + right
        para = Paragraph(body, style)
        _, h = para.wrap(width - 2 * margin - pad, height)
        if y - h < 22:
            raise ValueError(f"Page {page} overflows near {kind}. Shorten the summary, bullet points or letter.")
        if pad:
            pdf.setFont("Desk", size)
            pdf.drawString(margin, y - size, "•")
        para.drawOn(pdf, margin + pad, y - h)
        y -= h
        if kind in ("links", "section"):
            y -= 3
            pdf.setLineWidth(1.2 if kind == "section" else 0.9)
            pdf.line(margin, y, width - margin, y)
            y -= 3
    pdf.save()
    doc = PdfReader(BytesIO(out.getvalue()))
    text = "\n".join(p.extract_text() for p in doc.pages)
    if len(doc.pages) != pages or len(text.strip()) < 220:
        raise ValueError("Check document length before export.")
    if pages == 2 and not all(s in text for s in ("CAREER TRAJECTORY", rules["total"], rules["control"], rules["opportunity"], "synthetic")):
        raise ValueError("Check the career section, synthetic test label and locked impact figures.")
    if re.search(r"—|\bL[4-7]\b|fully compliant|\$8B\b", text, re.I):
        raise ValueError("Review internal levels, compliance guarantees, broad estimates or em dashes.")
    return out.getvalue()
