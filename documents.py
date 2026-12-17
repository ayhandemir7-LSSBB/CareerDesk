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


# Agency log exports deliberately use a small allow-list. A discovery source
# such as Greenhouse does not tell us how an application was submitted.
METHODS = {
    "": ("Keine Angabe", "Not recorded"),
    "online": ("Online", "Online"),
    "email": ("E-Mail", "Email"),
    "post": ("Post", "Post"),
    "phone": ("Telefonisch", "Phone"),
    "person": ("Persönlich", "In person"),
    "other": ("Sonstige", "Other"),
}
RESULTS = {
    "applied": ("Beworben", "Applied"),
    "interview": ("Gespräch", "Interview"),
    "offer": ("Angebot", "Offer"),
    "rejected": ("Absage", "Rejected"),
    "withdrawn": ("Zurückgezogen", "Withdrawn"),
}


def log_export(state, request):
    """Export a reviewed selection from the same private revision as the screen."""
    import csv
    from io import StringIO
    from datetime import date, datetime
    from zoneinfo import ZoneInfo
    now = datetime.now(ZoneInfo("Europe/Berlin")).date()
    if not state or request.get("revision") != state["revision"]:
        raise ValueError("Your board changed. Reload and review the log before downloading.")
    ids = request["ids"]
    if not isinstance(ids, list) or not ids or len(ids) != len(set(ids)):
        raise ValueError("Choose at least one dated application without duplicate IDs.")
    by_id = {j["id"]: j for j in state["jobs"]}
    start, end = (date.fromisoformat(request[k]) for k in ("start", "end"))
    if start > end:
        raise ValueError("Check your report dates.")
    rows = []
    for key in ids:
        job = by_id[key]
        try:
            d = date.fromisoformat(job["date"])
        except (ValueError,TypeError):
            raise ValueError("Check the application dates before exporting.") from None
        if not (start <= d <= min(end,now) and job["stage"] in RESULTS
                and job["title"].strip() and job["company"].strip()):
            raise ValueError("Only dated applications in the selected period can be exported.")
        rows.append((d,job["company"].strip(),job["title"].strip(),
                     METHODS[job.get("method","")],RESULTS[job["stage"]]))
    rows.sort(key=lambda x:(x[0],x[1].casefold(),x[2].casefold()))
    if request["format"] == "csv":
        def cell(v):
            clean=" ".join(v.split())
            return "'"+clean if clean.startswith(("=","+","-","@","＝","＋","－","＠")) else clean
        data=StringIO(newline="")
        writer=csv.writer(data,delimiter=";",lineterminator="\r\n")
        writer.writerow(["Datum / Date","Arbeitgeber / Employer","Tätigkeit / Role",
                         "Art der Bewerbung / Method","Stand / Status"])
        for d,firm,role,method,result in rows:
            writer.writerow([d.isoformat(),cell(firm),cell(role),
                             " / ".join(dict.fromkeys(method))," / ".join(result)])
        return data.getvalue().encode("utf-8-sig")
    if request["format"] != "pdf":
        raise ValueError("Choose PDF or CSV.")
    with LOCK:
        return _log_pdf(state["profile"]["head"][0],start,end,rows,now)


def _log_pdf(name,start,end,rows,now):
    from reportlab.lib.colors import HexColor
    from reportlab.lib.pagesizes import landscape
    size=landscape(A4)
    w,h=size
    margin=31
    navy,teal,muted="#18363D","#086557","#50656B"
    out=BytesIO()
    pdf=Canvas(out,pagesize=size)
    pdf.setTitle("Nachweis der Bewerbungen / Application log")
    pdf.setAuthor(name)
    labels=[("Datum","Date"),("Arbeitgeber","Employer"),("Tätigkeit","Role"),
            ("Bewerbungsart","Method"),("Stand","Status")]
    widths=[83,186,w-2*margin-83-186-108-107,108,107]
    rows_top=h-132
    date_text=lambda d:d.strftime("%d.%m.%Y")

    def paragraph(text,width,bold=False,small=False):
        font="DeskB" if bold else "Desk"
        text=" ".join(text.split())
        if len(text)>1500 or any(ord(c) not in pdfmetrics.getFont(font).face.charToGlyph for c in text):
            raise ValueError("Review long fields and unsupported characters before export.")
        p=Paragraph(escape(text),ParagraphStyle("log",fontName=font,fontSize=8.5 if small else 9.5,
                    textColor=HexColor(muted if small else navy),leading=10.6 if small else 12.2))
        p.wrap(width-18,9999)
        return p

    # Measure before painting. Never split one application between pages.
    pages=[[]]
    remaining=rows_top-48
    for d,firm,role,method,result in rows:
        cells=[]
        for i,v in enumerate([(date_text(d),),(firm,),(role,),method,result]):
            cells.append([paragraph(t,widths[i],i==1,j==1)
                          for j,t in enumerate(dict.fromkeys(v))])
        row_h=max(sum(p.height for p in cell) for cell in cells)+12
        if row_h>rows_top-48:
            raise ValueError("Shorten the employer name or job title before export.")
        if remaining<row_h:
            pages.append([])
            remaining=rows_top-48
        pages[-1].append((row_h,cells))
        remaining-=row_h

    def line(x,y,value,sz=9,font="Desk",color=navy,right=False):
        pdf.setFillColor(HexColor(color))
        pdf.setFont(font,sz)
        (pdf.drawRightString if right else pdf.drawString)(x,y,value)

    for number,page in enumerate(pages,1):
        line(margin,h-36,"Nachweis der Bewerbungen",19,"DeskB")
        line(margin,h-52,"Application log",10,"Desk",teal)
        line(w-margin,h-34,date_text(start)+"  –  "+date_text(end),13,"DeskB",teal,True)
        line(w-margin,h-51,f"{len(rows)} Bewerbungen / Applications",9,"Desk",muted,True)
        line(margin,h-79,"Name",9,"Desk",muted)
        line(margin+40,h-79,name,11,"DeskB")
        line(w-337,h-79,"Kundennummer / Customer number",9,"Desk",muted)
        pdf.setStrokeColor(HexColor("#AFBDBB"))
        pdf.line(w-180,h-81,w-margin,h-81)
        pdf.setFillColor(HexColor(navy))
        pdf.roundRect(margin,rows_top,w-2*margin,34,4,fill=1,stroke=0)
        x=margin
        for width,(de,en) in zip(widths,labels):
            line(x+9,rows_top+20,de,9.5,"DeskB","#FFFFFF")
            line(x+9,rows_top+8,en,8,"Desk","#C5E7E1")
            x+=width
        y=rows_top
        for i,(height,cells) in enumerate(page):
            if i%2:
                pdf.setFillColor(HexColor("#F0F6F4"))
                pdf.rect(margin,y-height,w-2*margin,height,fill=1,stroke=0)
            x=margin
            for width,cell in zip(widths,cells):
                top=y-6
                for p in cell:
                    top-=p.height
                    p.drawOn(pdf,x+9,top)
                x+=width
            y-=height
            pdf.setStrokeColor(HexColor("#D7E2DF"))
            pdf.setLineWidth(.4)
            pdf.line(margin,y,w-margin,y)
        line(margin,25,"Eigene Angaben / Self-reported     ·     Stand / As of "+date_text(now),8.5,"Desk",muted)
        line(w-margin,25,f"Seite / Page {number} / {len(pages)}",8.5,"DeskB",navy,True)
        pdf.showPage()
    pdf.save()
    result=out.getvalue()
    if len(PdfReader(BytesIO(result)).pages)!=len(pages):
        raise ValueError("Could not verify the log. Try a shorter period.")
    return result
