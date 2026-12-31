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


def _portfolio_cv(rows):
    """Two left-aligned A4 pages. Keep the explicit page break and typed hierarchy."""
    if (sum(r["kind"] == "lead" for r in rows) != 3 or sum(r["kind"] == "page" for r in rows) != 1
            or any(not r["text"].strip() for r in rows if r["kind"] != "page")):
        raise ValueError("Check both CV pages and all three highlights.")
    width, height = A4
    margin = 36
    sizes = dict(name=16, tag=9, contact=8, links=8, section=10.5, role=10, foot=7.5)
    gaps = dict(name=0, tag=2, contact=2, links=0, section=9, firm=4, role=4, foot=6, lead=5, skill=3)
    for scale in (1, .975, .95, .925, .9, .875):
        out = BytesIO()
        pdf = Canvas(out, pagesize=A4)
        pdf.setTitle("Curriculum Vitae")
        pdf.setAuthor(rows[0]["text"][:100])
        pdf.setLineWidth(.65)
        y, page = height - 33, 1
        for row in rows:
            kind, text = row["kind"], row["text"].strip()
            if kind == "page":
                pdf.showPage()
                pdf.setLineWidth(.65)
                y, page = height - 31, 2
                continue
            if len(text) > 5500 or any(ord(c) not in pdfmetrics.getFont("Desk").face.charToGlyph
                                      for c in text if not c.isspace()):
                raise ValueError("Check unsupported characters or long text in the CV.")
            y -= (0 if page == 2 and y == height - 31 else gaps.get(kind, 4)) * scale
            if kind == "foot":
                pdf.line(margin, y, width - margin, y)
                y -= 3
            face = "DeskB" if kind in ("name", "firm", "role", "section") else (
                "DeskI" if kind in ("tag", "foot") else "Desk")
            size = sizes.get(kind, 9.5) * scale
            pad = 13 if kind in ("lead", "bullet") else 0
            body = escape(text)
            if kind == "lead" and ":" in body:
                label, rest = body.split(":", 1)
                body = "<b>" + label + "</b><br/>" + rest.strip()
            if kind == "role":
                body = re.sub(r"(\([^()]+\))$", r'<font size="8.5">\1</font>', body)
            if kind == "firm":
                date = re.search(r" [A-Za-z]{3} \d{4} [–-] [A-Za-z]{3} \d{4}$", body)
                if date and pdfmetrics.stringWidth(text, face, size) < width - 2*margin - 6:
                    pdf.setFont(face, size)
                    pdf.drawRightString(width - margin, y - size, date.group().strip())
                    body = body[:date.start()]
            style = ParagraphStyle(kind, fontName=face, fontSize=size, leading=size * 1.33)
            para = Paragraph(body, style)
            _, h = para.wrap(width - 2*margin - pad, height)
            if y - h < 28:
                break
            if pad:
                pdf.setFont("Desk", size)
                pdf.drawString(margin + 3, y - size, "•")
            para.drawOn(pdf, margin + pad, y - h)
            y -= h
            if kind in ("section", "links"):
                y -= 2
                pdf.line(margin, y, width - margin, y)
                y -= 3
        else:
            pdf.save()
            doc = PdfReader(BytesIO(out.getvalue()))
            text = "\n".join(p.extract_text() for p in doc.pages)
            if re.search(r"—|\bL[4-7]\b|fully compliant|\$8B\b", text, re.I):
                raise ValueError("Check internal levels, compliance claims, estimates or punctuation.")
            if len(doc.pages) != 2 or not all(k in text for k in ("EXECUTIVE SUMMARY", "CAREER TRAJECTORY", "CERTIFICATIONS")):
                raise ValueError("Check the imported CV sections before export.")
            return out.getvalue()
    raise ValueError(f"Page {page} overflows. Shorten the summary or highlights.")


def render(rows, pages, rules):
    if not isinstance(rows, list) or not 5 < len(rows) <= 120:
        raise ValueError("Invalid document length.")
    with LOCK:
        if pages == 2 and rows[0].get("layout") == "portfolio-2027":
            return _portfolio_cv(rows)
        # A longer role title or extra lines of evidence can change a page
        # break. Try the more readable layout first, then the original spacing.
        if rows[0].get("balanced") is True:
            try:
                return _render(rows, pages, rules, spacious=True)
            except _Overflow:
                pass
        return _render(rows, pages, rules)


class _Overflow(ValueError):
    """Only overflow can be retried. Never suppress a failed content check."""


def _render(rows, pages, rules, spacious=False):
    out = BytesIO()
    width, height = A4
    letter = pages == 1 and spacious
    margin, page = (46 if letter else 28.45), 1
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
        size = SIZES.get(kind, 10 if spacious else 9.5)
        step = (17 if letter else 15.6) if kind == "letter" else size * 1.22
        pad = 15.5 if kind in ("lead", "bullet") else 0
        center = kind in ("name", "tag", "contact", "links")
        y -= SPACE.get(kind, 3)
        if spacious and kind in ("body", "bullet", "lead", "skill"):
            y -= 1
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
            raise _Overflow(f"Page {page} overflows near {kind}. Shorten the summary, bullet points or letter.")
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


# Only the caseworker's four fields can leave the private workspace.
def named_role(title):
    value = " ".join(title.casefold().split())
    return value not in {"", "position not named in email", "unknown", "unknown role",
                         "title unknown", "role unknown", "position unknown", "n/a", "tbd"}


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
                and named_role(job["title"]) and job["company"].strip()):
            raise ValueError("Only dated applications in the selected period can be exported.")
        rows.append((d,job["company"].strip(),job["title"].strip(),
                     RESULTS[job["stage"]]))
    rows.sort(key=lambda x:(x[0],x[1].casefold(),x[2].casefold()))
    if request["format"] == "csv":
        def cell(v):
            clean=" ".join(v.split())
            return "'"+clean if clean.startswith(("=","+","-","@","＝","＋","－","＠")) else clean
        data=StringIO(newline="")
        writer=csv.writer(data,delimiter=";",lineterminator="\r\n")
        writer.writerow(["Datum / Date","Arbeitgeber / Employer","Tätigkeit / Role",
                         "Stand / Status"])
        for d,firm,role,result in rows:
            writer.writerow([d.isoformat(),cell(firm),cell(role),
                             " / ".join(result)])
        return data.getvalue().encode("utf-8-sig")
    if request["format"] not in ("pdf","log_pdf"):
        raise ValueError("Choose PDF or CSV.")
    set_ids = set(ids)
    filtered = any(j["id"] not in set_ids and j["stage"] in RESULTS
                   and start.isoformat() <= j["date"] <= end.isoformat()
                   and named_role(j["title"]) and j["company"].strip() for j in by_id.values())
    with LOCK:
        return _log_pdf(state["profile"]["head"][0],start,end,rows,now,
                        request["format"]=="pdf",filtered)


def _activity_bins(start, end, rows):
    """Continuous calendar bins, with partial first/last intervals clipped to the report."""
    from datetime import timedelta
    span = (end - start).days + 1
    if span <= 21:
        title = ("Tag", "day")
        key = lambda d: d
        label = lambda d: d.strftime("%d.%m.")
    elif span <= 154:
        title = ("Woche", "week")
        key = lambda d: d - timedelta(days=d.weekday())
        label = lambda d: max(start,d).strftime("%d.%m.")
    elif span <= 690:
        title = ("Monat", "month")
        key = lambda d: d.replace(day=1)
        label = lambda d: d.strftime("%m/%y")
    else:
        title = ("Jahr", "year")
        key = lambda d: d.replace(month=1,day=1)
        label = lambda d: str(d.year)
    counts = {}
    if span > 366*35:
        raise ValueError("Choose a shorter date range for the chart.")
    for i in range(span):
        counts.setdefault(key(start+timedelta(days=i)), 0)
    for row in rows:
        counts[key(row[0])] += 1
    return title, [(label(d), value) for d,value in counts.items()]


def _activity_sheet(pdf, line, start, end, rows, filtered):
    """Draw only submission dates, employer counts and outcomes from the reviewed rows."""
    from reportlab.lib.colors import HexColor
    from collections import Counter
    (de,en),bins = _activity_bins(start,end,rows)
    ink, sea, grey, rule = "#17353C","#09685D","#4C656B","#DCE7E5"
    def box(x,y,w,h,color,r=0):
        pdf.setFillColor(HexColor(color))
        pdf.roundRect(x,y,w,h,r,fill=1,stroke=0)
    def stroke(x,y,x2,y2,c=rule,t=.65):
        pdf.setStrokeColor(HexColor(c))
        pdf.setLineWidth(t)
        pdf.line(x,y,x2,y2)
    def heading(x,y,de,en):
        line(x,y,de,12,"DeskB",ink)
        line(x,y-13,en,9,"Desk",grey)
    days = set(x[0] for x in rows)
    firms = set(x[1].casefold() for x in rows)
    weeks = set(d.isocalendar()[:2] for d in days)
    box(31,430,780,65,"#EBF4F2",7)
    box(31,430,190,65,ink,7)
    metrics = [(len(rows),"Bewerbungen","Applications"),(len(firms),"Arbeitgeber","Employers"),
               (len(days),"Tage mit Bewerbungen","Days with applications"),
               (len(weeks),"Wochen mit Bewerbungen","Weeks with applications")]
    for i,(n,de_label,en_label) in enumerate(metrics):
        x=45+i*194
        if i>1:
            stroke(x-13,441,x-13,484,"#C5DAD6")
        line(x,468,str(n),21,"DeskB",sea if i else "#FFFFFF")
        line(x,452,de_label,10,"DeskB",ink if i else "#FFFFFF")
        line(x,440,en_label,8.5,"Desk",grey if i else "#CAE5DF")
    heading(31,402,"Bewerbungen pro "+de,"Applications per "+en)
    if en=="week":
        line(810,389,"Wochenbeginn (Mo.) oder erster Berichtstag / Monday or first reporting day",8.5,"Desk",grey,True)
    peak=max(n for _,n in bins)
    step=778/len(bins)
    base=265
    stroke(31,base,810,base)
    for i,(caption,n) in enumerate(bins):
        x=31+(i+.5)*step
        bar=min(step*.60,49)
        height=92*n/peak
        if n:
            box(x-bar/2,base,bar,height,sea if n==peak else "#4D9C90",min(2,height/3))
        pdf.setFillColor(HexColor(ink))
        pdf.setFont("DeskB",9)
        pdf.drawCentredString(x,base+height+6,str(n))
        pdf.setFillColor(HexColor(grey))
        pdf.setFont("Desk",8 if len(bins)>20 else 8.5)
        if len(bins)<25 or i%2==0:
            pdf.drawCentredString(x,base-14,caption)
    stroke(31,233,811,233)
    heading(31,210,"Bewerbungen insgesamt","Cumulative applications")
    heading(458,210,"Aktueller Stand","Current status")
    counts=Counter(r[-1] for r in rows)
    for i,(status,n) in enumerate((s,counts[s]) for s in RESULTS.values()):
        y=173-i*21
        line(458,y," / ".join(status),8.8,"Desk",ink)
        box(602,y,178,6,"#E7EEED",3)
        if n:
            box(602,y,178*n/len(rows),6,sea if i<3 else "#718A92",min(3,89*n/len(rows)))
        line(810,y,str(n),9.5,"DeskB",ink,True)
    # Continuous time scale, with a step on each date that has submissions.
    lo,hi,bottom,top=32,411,106,171
    for v in (bottom,(bottom+top)/2,top):
        stroke(lo,v,hi,v)
    series = Counter(r[0] for r in rows)
    x,y,total=lo,bottom,0
    for d in sorted(days):
        nxt=lo+(hi-lo)*((d-start).days+1)/((end-start).days+1)
        total+=series[d]
        new=bottom+(top-bottom)*total/len(rows)
        stroke(x,y,nxt,y,sea,1.8)
        stroke(nxt,y,nxt,new,sea,1.8)
        x,y=nxt,new
    stroke(x,y,hi,y,sea,1.8)
    pdf.setFillColor(HexColor(sea))
    pdf.circle(hi,y,3,fill=1,stroke=0)
    line(hi,y+9,str(total),10,"DeskB",sea,True)
    line(lo,90,start.strftime("%d.%m.%Y"),8.5,"Desk",grey)
    if end!=start:
        line(hi,90,end.strftime("%d.%m.%Y"),8.5,"Desk",grey,True)
    line(31,59,"Ausgewählte Bewerbungen im Zeitraum. Einzelheiten auf den folgenden Seiten." if filtered else
         "Erfasst sind die Bewerbungen mit Datum im Berichtszeitraum. Einzelheiten auf den folgenden Seiten.",9,"Desk",ink)
    line(31,47,"Selected applications in this period. Details follow." if filtered else
         "Includes dated applications recorded for the reporting period. Details follow.",8.5,"Desk",grey)


def _log_pdf(name,start,end,rows,now,summary,filtered):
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
            ("Stand","Status")]
    widths=[88,217,w-2*margin-88-217-121,121]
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
    for d,firm,role,result in rows:
        cells=[]
        for i,v in enumerate([(date_text(d),),(firm,),(role,),result]):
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

    if summary:
        pages.insert(0,None)
    def footer(number):
        line(margin,25,"Eigene Angaben / Self-reported     ·     Stand / As of "+date_text(now),8.5,"Desk",muted)
        line(w-margin,25,f"Seite / Page {number} / {len(pages)}",8.5,"DeskB",navy,True)
        pdf.showPage()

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
        if page is None:
            _activity_sheet(pdf,line,start,end,rows,filtered)
            footer(number)
            continue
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
        footer(number)
    pdf.save()
    result=out.getvalue()
    if len(PdfReader(BytesIO(result)).pages)!=len(pages):
        raise ValueError("Could not verify the log. Try a shorter period.")
    return result
