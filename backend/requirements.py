"""Compare the must-haves in a posting with the owner's own record.

The record is read from the private career profile while the app runs. Nothing
personal belongs in this file, and nothing leaves the app.
"""

import re
from functools import lru_cache

from .screening import clean, lines

MET, UNCLEAR, MISSING, UNREAD = "met", "unclear", "missing", "unread"

# Areas of work, most specific first. A phrase is used once, so "HR operations"
# counts as HR and never as general operations.
AREAS = {
    "sap": ("SAP consulting", r"sap (?:\w+ ){0,3}(?:consultant|berater\w*)|s ?4 ?hana|sap (?:fi|co|fico|mm|sd|hcm|cx)|sales (?:and )?(?:distribution|service cloud)"),
    "hr": ("HR", r"hr|human resources?|people (?:operations|ops|services?|partner\w*)|talent acquisition|recruit\w*|payroll|personalwesen|personalabteilung"),
    "sales": ("Sales", r"(?:sales|revenue|commercial|gtm|go to market) (?:operations|strategy|ops|leadership|teams?|organi[sz]ations?|roles?)|sales|account (?:management|executive\w*)|business development|vertrieb\w*|quota|clos\w+ (?:\w+ )?deals"),
    "planning": ("Supply chain planning", r"supply chain planning|(?:demand|supply|production) planning|s op\b|advanced planning systems?"),
    "logistics": ("Logistics", r"logisti\w*|last mile|warehous\w*|fulfil+ment|transportation|lieferkette|supply (?:chain|operations)"),
    "software": ("Software engineering", r"software (?:engineer\w*|develop\w*|archite[ck]t\w*|entwickl\w*)|software(?:entwickl|archite[ck]t)\w*|(?:fortgeschritten|fundiert|umfassend)\w* programmier\w*|programming|coding|(?:java|javascript|typescript|golang|kotlin|react|angular|python|web|app|frontend|backend) develop\w*|production code|kubernetes|back ?end|front ?end|full ?stack"),
    "data": ("Data science", r"data (?:science|engineer\w*)|machine learning|statistical model\w*|advanced analytics|operations research|datenmanagement|data (?:organi[sz]ations?|and ai organi[sz]ations?)"),
    "infrastructure": ("IT infrastructure", r"(?:large |technical |technology |cloud |it |infrastructure technology )?infrastructure (?:project|program)\w*(?: management)?|hpc|high performance computing|data cent(?:er|re)s?|network engineering|cloud (?:archite[ck]t\w*|infrastruct\w*|engineering|umgebung\w*)|it umfeld|system ?integration\w*"),
    "security": ("IT security and risk", r"information security|cyber ?security|it controls|technology (?:risk|governance)|soc ?2|iso ?27001"),
    "product": ("Product management", r"product (?:management|manager|owner(?:ship)?)|produktmanagement"),
    "learning": ("Learning and development", r"learning (?:and )?development|learning (?:strategy|excellence|programs?|programmes?|solutions|professionals)|learning or training|training professionals|l ?and ?d\b|instructional design|personalentwicklung"),
    "agile": ("Agile coaching", r"agile (?:transformations?|coach\w*)|scrum master\w*|safe framework"),
    "finance": ("Finance", r"accounting|accountant\w*|controlling|(?:investment|corporate|retail) banking|tax(?:ation| consult\w*| advis\w*)?|steuer(?:beratung|recht\w*)|financial (?:planning|reporting|services)|treasury|private equity|venture capital|fund (?:administration|accounting|operations)|custody|securities|financial operations|audit firm|buchhaltung|finanzwesen"),
    "consulting": ("Consulting", r"(?:management|strategy|technology|solutions?) consult\w*|consult\w*|professional services|unternehmensberatung|technologieberatung|beratung\w*"),
    "deployment": ("Customer-facing software roles", r"solutions? (?:engineering|architect\w*)|implementation of (?:software|saas)|customer success(?! (?:tools?|software|platforms?))|technical account\w*|csms?(?= (?:experience|roles?|teams?)\b)|book of business"),
    "legal": ("Law", r"legal (?:practice|counsel|department|(?:(?:and|or) \w+ )?(?:operations|ops|engineering|workflows?|tech\w*))|law firm|lawyer|jurist\w*"),
    "marketing": ("Marketing", r"marketing\w*|brand management|seo|creative (?:production |project )?(?:operations|management|production)"),
    "mergers": ("Mergers and acquisitions", r"m ?and ?a|m a\b|post merger|mergers"),
    "healthcare": ("Healthcare", r"clinical|healthcare|medical practice|patient care|nursing|pflege\w*|hospital"),
    "food": ("Food industry", r"food (?:retail|production|safety)|grocery|haccp|lebensmittel\w*"),
    "roadside": ("Roadside assistance", r"roadside assistance|breakdown assistance|pannendienst\w*|pannenhilfe"),
    "insurance": ("Insurance", r"insurance|versicherung\w*"),
    "energy": ("Energy grids", r"power grids?|electricity grids?|energy (?:sector|industry|networks?)|stromnetz\w*|netzbetrieb\w*|energiewirtschaft"),
    "construction": ("Construction", r"construction|civil engineering|bauwesen|hochbau|tiefbau"),
    "customer": ("Customer service", r"customer (?:service|support|care|experience|operations|contact|facing|oriented)|kundenorientiert\w*|cs operations|contact cent(?:er|re)s?|call cent(?:er|re)s?|cx|kundenservice\w*|kundenbetreuung|bpo|support operations"),
    "supplier": ("Supplier management", r"supplier\w*|vendor\w*|lieferant\w*|procurement|purchasing|einkauf\w*"),
    "manufacturing": ("Manufacturing", r"manufactur\w*|factor(?:y|ies)|production lines?|industriali[sz]ation|plant management|asset care|reliability|fertigung\w*|produktionsumfeld"),
    "quality": ("Quality management", r"quality (?:management|assurance|control|improvement|standards?)|qualitats\w*|qm|qa"),
    "process": ("Process improvement", r"(?:process|operational|operations|business) (?:improvement|excellence|optimi\w*|management|design|mapping|automation)|process (?:mapping|and project)|continuous improvement|lean|six sigma|kaizen|tpm|kvp|cip|root cause\w*|ursachenanalyse\w*|prozess\w*|workflow (?:mapping|design|automation|orchestration)|standardi[sz]ation"),
    "ai": ("AI delivery", r"(?:generative|agentic|applied) ai|ai (?:adoption|transformations?|solutions?|tools?|tool use|enablement|products?|use cases?|agents?|implement\w*)|genai|language models?|llms?|rag|agents?|ki|kunstliche\w* intelligenz|automation|ai"),
    "transformation": ("Transformation and change", r"transformation\w*|change (?:management|initiatives)|organi[sz]ational (?:development|effectiveness|change|capability)|innovation management|digitalisierung\w*"),
    "programme": ("Programme management", r"(?:technical |cross functional )?program(?:me)?s? (?:management|manager|delivery)|project (?:management|manager|leadership)|(?:complex |cross functional |technical |large scale )+(?:projects?|program(?:me)?s?|initiatives?|programs?)|pmo|portfolio ?management|projektmanagement|projektleitung|programm(?!ier)\w*|projekterfahrung|initiatives|programs|programmes"),
    "strategy": ("Strategy and operations", r"strategy(?: (?:and )?operations| execution)?|strategic (?:planning|initiatives)|business (?:operations|steering|planning)|operating model|general management|operational strategy|strategy|strategie"),
    "operations": ("Operations", r"operations?|operational|service (?:delivery|management)|shared services|betrieb\w*"),
}
# "Sales strategy" and "HR operations" belong to sales and HR, not to general operations.
SPECIAL = {"hr", "sales", "marketing", "finance", "legal", "security", "learning", "mergers"}
TAIL = r"(?: (?:operations|ops|process\w*|project management|programme? management|management|strategy|teams?))?"
AREA_RE = {key: re.compile(r"\b(?:" + pattern + r")" + (TAIL if key in SPECIAL else "") + r"\b")
           for key, (_, pattern) in AREAS.items()}
# Fields that general operations experience does not replace.
NARROW = {"sap", "hr", "sales", "finance", "legal", "security", "software", "data", "infrastructure", "product"}
# A title that starts with one of these keeps its focus, whatever department follows.
FOCUS = {"process", "ai", "customer", "quality", "transformation", "manufacturing", "supplier"}
# A sector limits the function named beside it: "quality in food retail" needs both.
SECTORS = {"food", "healthcare", "roadside", "insurance", "energy", "construction"}
# A skill named without dates is proof for these. Other fields need work experience.
MENTION = {"process", "transformation", "programme", "strategy", "operations", "quality", "ai"}
# Any of these can stand in for general operations experience.
BROAD = {"operations": {"process", "customer", "manufacturing", "programme", "strategy"},
         "strategy": {"programme", "transformation"},
         "transformation": {"process", "programme"},
         "programme": {"process", "transformation"}}

STUDY = {
    "chemistry": r"chemi\w*(?: engineering)?|verfahrenstechnik",
    "computer science": r"computer science|informati\w*|information systems|software engineering|wirtschaftsinformatik|data science",
    "medicine": r"medicine|medical|medizin\w*|pharmaz\w*|pharmac\w*|nursing",
    "law": r"law|legal studies|jura|rechtswissenschaft\w*",
    "psychology": r"psychology|psychologie",
    "science": r"physics|physik|mathemati\w*|statistics|statistik|natural sciences?|quantitative (?:field|discipline|subject)",
    "business": r"business\w*|bwl|economics|management|betriebswirtschaft\w*|marketing|finance|innovation|operations|supply chain|project management",
    "engineering": r"engineering|ingenieur\w*|stem|mint|maschinenbau|technolog\w*|technical|technisch\w*",
}
DEGREE = r"\b(?:degree|promotion in|doktortitel|abgeschlossene promotion|bachelor\w*|master s|masters (?:degree|in)|m ?sc|b ?sc|mba|ph ?d|doctorate|studium|hochschulstudium|studiengang\w*|hochschulabschluss|masterabschluss|diplom\w*)\b"
MASTER = r"\b(?:master s|masters (?:degree|in)|m ?sc|mba|masterabschluss)\b"
DOCTOR = (r"\b(?:ph ?d|doctorate|doktortitel|abgeschlossene promotion|"
          r"promotion in (?:der |dem )?(?:informatik|mathematik|physik|chemie|medizin|\w*(?:wissenschaft|ingenieur)\w*))\b")
LANGUAGES = ("french", "spanish", "italian", "dutch", "polish", "portuguese", "swedish", "danish", "norwegian",
             "finnish", "czech", "hungarian", "romanian", "russian", "ukrainian", "greek", "hebrew", "arabic",
             "turkish", "persian", "japanese", "korean", "mandarin", "chinese", "hindi")
GERMAN_NAMES = {"franzosisch": "french", "spanisch": "spanish", "italienisch": "italian", "niederlandisch": "dutch",
                "polnisch": "polish", "turkisch": "turkish", "russisch": "russian"}
LANGUAGE_RE = re.compile(r"\b(" + "|".join((*LANGUAGES, *GERMAN_NAMES)) + r")\w*\b")

SOFT = r"\b(?:plus|useful|preferred|preferably|ideally|nice to have|advantage\w*|desirable|bonus|beneficial|helpful|welcome|valuable|favou?rable|optional|not required|no requirement|not (?:a )?must|von vorteil|wunschenswert|idealerweise|gerne|kein muss|even better|would be great|great if)\b"
SOFT_HEAD = {"nice to have", "nice to haves", "good to have", "bonus points", "preferred qualifications", "preferred",
             "desirable", "desirable skills", "optional", "optional qualifications", "wunschenswert", "plus aber kein muss",
             "das ist ein plus", "it s a plus if", "bonus"}
SOFT_LINE = (r"^(?:(?:and |your |some |the )?extras?(?: that .+)?|(?:seen as |considered )?(?:an? )?(?:strong |big |real |clear )?(?:advantages?|bonus|plus)|"
             r"bonus points?(?: (?:if|for) .+)?|(?:nice|good|great) to haves?.*|preferred(?: \w+){0,2}|desirable(?: \w+){0,2}|"
             r"what (?:will |would )?(?:gives?|makes?|sets?) you (?:an edge|stand out|apart).*|(?:it s |it is |it would be |you re |we d be )?(?:even better|great|a plus|a bonus|extra points|delighted) (?:if|when) .+|"
             r"pluspunkte.*|von vorteil(?: ist| sind)?|wunschenswert(?: \w+){0,2}|idealerweise)$")
HARD_HEAD = {"requirements", "must haves", "must have", "required skills", "required qualifications", "your profile",
             "dein profil", "ihr profil", "qualifications", "basic qualifications", "minimum qualifications",
             "responsibilities", "what we offer", "what you ll need", "what you ll bring", "wir bieten", "benefits"}
YEARS = r"\b(?<!\bin )(?<!next )(?<!last )(?<!past )(?<!within )(?<!after )(?<!every )(?<!first )(\d{1,2})(?: (?:to |bis |or |and )?\d{1,2})? (?:or more |plus )?(?:years?(?: s)?|yrs|jahre\w*)\b(?! (?:old|fixed|contract|sabbatical|warranty))"
MANY = r"\b(?:several|many|significant|extensive|mehrjahrig\w*|langjahrig\w*|deep|strong|proven|demonstrated|demonstrable)\b"
ASKS = (r"\b(?:\w+ experience|^experience|"
        r"experience (?:in|with|as|of|leading|managing|working|across|building|driving|running|developing|within|supporting|influencing|delivering)|"
        r"(?:an? |very |highly )experienced|experienced (?:in|with|as|at)|track record|background|expertise|proven|worked (?:in|with|as)|(?<!once )(?<!after )you (?:have|ve) (?:led|built|run|managed|delivered|taken|shipped)|knowledge of|hands on|"
        r"erfahrung\w* (?:in|im|mit|als|bei|aus|beim)|(?:berufs|projekt|fuhrungs)erfahrung|(?:mehrjahrig|langjahrig|nachgewiesen|fundiert|fortgeschritten|nachweisbar|praktisch)\w* \w*(?:erfahrung|praxis|kenntnis\w*))\b")
# Sentences about the employer or the daily work are not requirements.
EMPLOYER = r"\b(?:we|our|us|wir|unser\w*|(?:the|this) company|company (?:has|is|was)|a company|team has|its|gehalt\w*)\b"
YOU = r"\b(?:you|your|yours|du|dein\w*|sie|ihr\w*|candidate|applicant)\b"
PITCH = r"^celebrate\b|\b(?:bei uns|haben sie die moglichkeit|hast du die moglichkeit|opportunity to|join (?:us|our|the))\b"
HIRING = r"\b(?:qualified applicants|legally protected|(?:recruiting|hiring|employment) (?:decisions?|process)|equal opportunit\w*|regardless of|based on your experience)\b"
TASK = r"^(?:in this role )?(?:you will|you ll|you are going to|du wirst|sie werden)\b(?! (?:have|need|bring|possess|be an? experienced))"
# "You don't need an engineering background" is not a requirement.
NEGATED = (r"\b(?:won t|don t|do not|doesn t|isn t|aren t|not|no(?! code)|kein\w*|nicht) (?:\w+ ){0,3}?(?:need\w*|have to|required?|requirement|write|writing|expect\w*|necessary|"
           r"coding|code|engineering|notig|notwendig|erforderlich)\b|\bwhether or not\b|\bwithout (?:(?:needing|having) to )?(?:write|writing|code|coding|program\w*|a degree)\b|\bohne (?:selbst )?(?:zu )?programmier\w*|"
           r"\b(?:coding|programming|programmier\w*|code)\b.{0,30}\b(?:not|nicht|no) (?:needed|required|necessary|expected|notig|notwendig|erforderlich)\b")
ABOUT = r"^(?:the|this|die|diese) (?:role|position|job|stelle|rolle) (?:reports?|is|will|sits|berichtet|ist)\b|\breports? (?:directly )?to\b"
NOT_ASKS = r"\b(?:customer|buyer|seller|user|shopping|employee|employment|client|guest|candidate|product|digital|exceptional|great|best|seamless|delivery|service|purchase|people|learning|better|consistent|improve|the|an|and) experiences?\b(?! (?:in|with|leading|as|management|operations|at|of))"
EXECUTIVE = r"\b(?:at|on|as) (?:a |an )?(?:(?:principal|director|vice president|vp|c|executive|board) (?:or |and |level ?)*)+(?:level|role|position)?\b"
P_AND_L = r"\b(?:own\w*|responsible for|manag\w*|full)\b.{0,25}\bp ?(?:and )?l\b(?! and \w+ (?:infrastructure|model\w*|report\w*|planning))"
SQL = r"\b(?:advanced|expert|proficien\w*|daily|strong|fluent in) (?:\w+ ){0,3}sql\b|\bsql\b.{0,15}\b(?:mandatory|required|daily)\b"
OPEN = r"\b(?:(?:or|oder) (?:\w+ ){0,2}(?:motivation|willingness|curiosity|interest\w*|eagerness|bereitschaft)|experience (?:in|at|with) (?:\w+ ){0,3}(?:start ?ups?|tech(?:nology)? compan\w*|e ?commerce|marketplaces?)|or (?:an? )?(?:equivalent|comparable|similar) \w+|(?:or|and or) (?:\w+ )?(?:professional |work |practical |industry )?experience|oder (?:\w+ ){0,2}(?:berufserfahrung|erfahrung\w*|gleichwertig\w*)|or (?:an?other |a )?(?:similar|comparable|related|equivalent|relevant|closely related)|(?:similar|comparable|related|equivalent) (?:field|discipline|role|area|experience|industry)|another|oder (?:einer?m? )?(?:vergleichbar\w*|ahnlich\w*)|vergleichbar\w*|verwandt\w*|or relevant)\b"
# Experience instead of the degree. "Or a related field" only opens the subject.
EQUAL = (r"\b(?:or|and or) (?:an? )?(?:equivalent|comparable) (?:combination|qualifications?|(?:\w+ )?experience|education|professional\w*)|"
         r"\b(?:or|and or) (?:\w+ ){0,2}experience\b|\boder (?:\w+ ){0,3}(?:berufserfahrung|erfahrung\w*|qualifikation\w*)|"
         r"\b(?:vergleichbar|gleichwertig)\w* (?:qualifikation|ausbildung|berufserfahrung|abschluss)")
# "Working with Sales and Legal" is contact with these teams, not experience in them.
CONTACT = (r"\b(?:work\w* (?:\w+ ){0,3}with|collaborat\w*|partner\w* with|alongside|stakeholders?|liais\w*|interact\w*|influenc\w*|"
           r"coordinat\w* with|across (?:\w+ ){0,4}(?:teams|functions|departments)|zusammenarbeit)\b")
PEOPLE = r"\b(?:fuhrungserfahrung|disziplinarisch\w*|employee lifecycle|people (?:management|leadership)|line management|(?:leading|managing|developing) (?:a |your )?teams?)\b"
# "Managing a department" is leading people, "managing large projects" is not.
LEADING = (r"\b(?:leading|managing|lead|managed|leitung|fuhrung\w*|people (?:leadership|management)|line management) "
           r"(?:(?:von|of|an?|large) (?!(?:\w+ ){0,3}(?:projects?|program(?:me)?s?|initiatives?|portfolios?|transformations?|projekt\w*|programm\w*)\b)|"
           r"and developing |employees|people|direct reports|(?:\w+ ){0,3}(?:teams?|employees|people|staff|professionals|mitarbeit\w*))")
TEAM = (r"\b(?:manage[ds]?|managing|le(?:d|ad|ading)|fuhr\w*|responsible for)\b.{0,60}?\b(\d{2,5})\b(?: \d{3}\b)? ?"
        r"(?:\w+ ){0,2}(?:people|employees|direct reports|staff|agents|fte\w*|mitarbeit\w*|team members|professionals)")
TEAM_OF = r"\bteams? (?:of|von) (?:at least |up to |over |more than |mindestens )?(\d{1,4})\b"
TRADE = (r"\b(?:ausbildung (?:zum|zur|als) (?!kauf|buro|industriekauf|bankkauf)\w+|"
         r"(?:completed |vocational )?apprenticeship as (?:an? )?\w+|trained (?:electrician|nurse|mechanic|chef|plumber|carpenter))\b")
LICENCE = r"\b(?:licen[cs]e to practi[cs]e|medical licen[cs]e|(?<!pre )approbation|bar admission|admitted to the bar|chartered accountant|cpa|cfa|acca|nursing qualification|(?:truck|lorry|bus) driving licen[cs]e|certified public accountant|nursing licen[cs]e|pilot licen[cs]e|forklift licen[cs]e|driv\w+ a forklift|staplerschein)\b"
CODE = r"\b(?:write|writing|ship|shipping|develop|maintain) (?:\w+ ){0,3}(?:production )?code\b|\bproduction code\b"
LEVELS = {"none": 0, "bachelor": 1, "master": 2, "doctorate": 3}
# Headings of a posting. A word from ASK_HEAD opens the list of must-haves, any other heading closes it.
HEAD = (r"^(?:(?:what|who|why|how|about|our|join|meet|we offer|wir bieten|(?:in )?this role|at \w+ you|a day|life at|working at|das|was|wer|warum|so|damit|womit|unser\w*|freu dich|jetzt|uber|"
        r"the (?:role|team|job|position|offer|opportunity|work|ideal|salary|interview|qualif\w+)|(?:your|dein\w*|ihre?)(?!.* (?:is|are|ist|sind)\b))\b.*|.* (?:if|if you|wenn du|wenn sie)|"
        r"(?:you|du|sie) (?:will|ll|are|have|bring|need|should have|hast|bist|bringst mit|haben|sind|bringen mit)|"
        r"(?:(?:key|main|basic|minimum|core|essential|required|role|job|primary|technical|professional|candidate|fachliche|personliche|employee|work|team|education|knowledge|experience|skills|perks|and|und) )*"
        r"(?:requirements?|qualifi\w+|must haves?|skills|experience|background|abilities|profile?|anforderungen|voraussetzungen|responsibilities|accountabilities|tasks|duties|aufgaben|mission|benefits|perks|compensation|"
        r"overview|description|details|salary|location|contact|kontakt|standort|areas of ownership|additional information|next steps|(?:interview|hiring|recruitment|application) process)(?: (?:and|und|at|for|what|you) .*)?)$")
ASK_HEAD = (r"\b(?:need|bring\w*|look\w* for|requirements?|qualif\w+|qualities|profile?|toolkit|skills|background|experience|abilities|expectations|we expect|strengths|starken|kompetenzen|candidate|must haves?|fit|succeed|successful|it takes|"
            r"you ve done|should have|about you$|(?:you|du|sie) (?:are|have|hast|bist|haben|sind)$|bist du|if(?: you)?$|wenn (?:du|sie)$|mitbring\w*|anforderung\w*|voraussetzung\w*|uberzeug\w*|auszeichne\w*|zeichnet|dich aus|wunschen|erwarten)\b")
END_HEAD = r"^(?:why|how|our (?!.*expect))\b|\belse\b|\bnot be considered\b"
# The working language is read in screening.py. A CV cannot prove a character trait.
SPOKEN = r"\b(?:english|german|englisch\w*|deutsch\w*)\b"
TRAITS = (r"\b(?:communicat\w*|stakeholders?|analytical\w*|problem solving|detail oriented|attention to detail|proactiv\w*|team ?player|interpersonal|storytell\w*|"
          r"mindset|curio\w*|empath\w*|trust|self (?:starter|motivated|driven)|kommunikat\w*|analytisch\w*|proaktiv\w*|eigenstandig\w*|selbststandig\w*|teamfahig\w*)\b")


def areas(text):
    """Find work areas once each, taking the most specific phrase first."""
    found = []
    for key, pattern in AREA_RE.items():
        if pattern.search(text):
            found.append(key)
            text = pattern.sub(" · ", text)
    return found


def studies(text):
    found = []
    for name, pattern in STUDY.items():
        if re.search(r"\b(?:" + pattern + r")\b", text):
            found.append(name)
            text = re.sub(r"\b(?:" + pattern + r")\b", " · ", text)
    return found


# ---------------------------------------------------------------- the owner's record

MONTHS = {m: i for i, m in enumerate("jan feb mar apr may jun jul aug sep oct nov dec".split(), 1)}
SPAN = re.compile(r"(?:(\w{3,9})\.? )?((?:19|20)\d\d)\s*(?:–|—|-|to|bis)\s*(?:(?:(\w{3,9})\.? )?((?:19|20)\d\d)|(present|today|now|heute))", re.I)


def spans(text, year):
    for m in SPAN.finditer(text):
        start = int(m[2]) + (MONTHS.get((m[1] or "")[:3].lower(), 1) - 1) / 12
        end = float(year) if m[5] else int(m[4]) + MONTHS.get((m[3] or "")[:3].lower(), 12) / 12
        if start < end:
            yield start, end


def total(periods):
    years, last = 0, 0
    for start, end in sorted(periods):
        years += max(0, end - max(start, last))
        last = max(last, end)
    return years


# A CV describes manufacturing or quality work without using those exact words.
SHOWN = {
    "manufacturing": r"\b(?:assembly lines?|paint shop|plant|production engineer|shop floor)\b",
    "quality": r"\bquality\b",
}
TOOLS = ("sql", "python", "power bi", "tableau", "celonis", "signavio", "sap", "excel", "n8n")
TOOL_NAMES = dict(zip(TOOLS, ("SQL", "Python", "Power BI", "Tableau", "Celonis", "Signavio", "SAP", "Excel", "n8n")))
TOOL_RE = {tool: r"\b" + tool.replace(" ", " ?") + r"\b" for tool in TOOLS}  # Also "PowerBI"
# "You excel at your work" is not the spreadsheet.
TOOL_RE["excel"] = r"(?<!\byou )(?<!\bto )(?<!\bwho )(?<!\bwill )\bexcel\b(?! (?:at|in|as|when|by|under)\b)"
KNOWS = (r"\b(?:required|mandatory|must|essential|proficien\w*|fluent|skill\w*|knowledge|familiar\w*|comfortable|confident|expert|advanced|"
         r"\w*kenntnis\w*|erforderlich|zwingend|umgang|versiert)\b")
# Reading reports in Power BI does not prove these.
POWER_BI = r"\bdax\b|\bpower query\b|\b(?:advanced|expert\w*) (?:\w+ ){0,3}power ?bi\b|\bpower ?bi (?:developer|expert\w*|data model\w*)\b"
EITHER = r"\b(?:or|oder|such as|like|similar|comparable|e g|z b|wie|ahnlich\w*|vergleichbar\w*)\b"


def record(profile, year):
    """Read facts from the owner's CV sections. Corrections saved in the app win."""
    if not profile:
        return None
    rows = [(str(r[0]), str(r[1])) for r in profile.get("sections", []) if len(r) > 1]
    text = "\n".join(t for _, t in rows)
    periods, block, when, kinds = {}, [], [], set()

    def close():
        done = clean(" ".join(block))
        found = areas(done) + [area for area, pattern in SHOWN.items() if re.search(pattern, done)]
        for area in set(found):
            periods.setdefault(area, []).extend(when)

    for kind, value in rows + [("section", "")]:
        dated = list(spans(value, year)) if kind in ("role", "italic", "firm", "body") else []
        # A finished entry without dates, such as a course, does not lend its words to the next job.
        finished = kind == "section" or kind == "firm" and "bullet" in kinds
        if kind in ("role", "section", "firm") and (when or finished):
            close()
            block, when, kinds = [], [], set()
        block.append(value)
        kinds.add(kind)
        when.extend(dated)
    known = {area: round(total(p), 1) for area, p in periods.items() if p}
    # Skills and projects prove an area without a length.
    evidence = " ".join([text, *(" ".join(map(str, c.get("tags") or [])) for c in
                                 [*profile.get("cases", []), *profile.get("builds", [])])])
    for area in areas(clean(evidence)):
        known.setdefault(area, None)
    low = clean(text)
    level = "doctorate" if re.search(DOCTOR, low) else "master" if re.search(MASTER, low) else (
        "bachelor" if re.search(DEGREE, low) else "none")
    degree = " ".join(clean(t) for _, t in rows if re.search(DEGREE, clean(t)) and len(t) < 160)
    teams = [int(n) for n in re.findall(r"\b(\d{2,4})[- ](?:person|people|operator|member|agent)", text)]
    facts = dict(
        level=level,
        studies=studies(degree),
        languages=[name for name in LANGUAGES if re.search(r"\b" + name + r"\b", low)],
        team=max(teams, default=0),
        leading=None,
        tools=[name for name in TOOLS if re.search(TOOL_RE[name], low)],
        budget=bool(re.search(r"\bp ?and ?l\b|\bprofit and loss\b", low)),
        german=(re.findall(r"\b(?:german|deutsch) ([abc][12])\b", low) or [""])[0],
        executive=any(re.search(r"\b(?:director|vice president|head of|chief)\b", clean(t)) for k, t in rows if k == "role"),
        certificates=[name for name, pattern in CERTIFICATES.items() if re.search(pattern, low)],
        areas=known,
    )
    saved = profile.get("facts") or {}
    facts.update({k: v for k, v in saved.items() if k in facts and k != "areas"})
    facts["areas"] = {**known, **saved.get("areas", {})}
    return facts


def overview(profile, year):
    """List the facts for the form under Your data."""
    facts = record(profile, year)
    return dict(
        level=facts["level"], team=facts["team"], leading=facts["leading"], budget=facts["budget"],
        languages=facts["languages"], tools=facts["tools"], certificates=facts["certificates"],
        areas=[dict(id=key, name=name, years=facts["areas"].get(key), shown=key in facts["areas"])
               for key, (name, _) in AREAS.items()],
        choices=dict(languages=list(LANGUAGES), tools=list(TOOLS)),
    )


def corrections(profile, values, year):
    """Keep only checked answers that differ from the CV."""
    def number(value, top):
        if value in ("", None):
            return None
        if isinstance(value, bool) or not isinstance(value, (int, float)) or not 0 <= value <= top:
            raise ValueError("Enter years between 0 and 60 and a realistic team size.")
        return round(value, 1)

    if not isinstance(values, dict) or not isinstance(values.get("areas"), dict) or not set(values["areas"]) <= set(AREAS):
        raise ValueError("Check the facts and try again.")
    if values.get("level") not in LEVELS or not isinstance(values.get("budget"), bool):
        raise ValueError("Choose your degree and budget experience.")
    given = dict(level=values["level"], budget=values["budget"], leading=number(values.get("leading"), 60),
                 team=int(number(values.get("team"), 100000) or 0))
    for name, known in (("languages", LANGUAGES), ("tools", TOOLS)):
        chosen = values.get(name)
        if not isinstance(chosen, list) or not set(chosen) <= set(known):
            raise ValueError("Choose " + name + " from the list.")
        given[name] = [x for x in known if x in chosen]
    start = record({k: v for k, v in profile.items() if k != "facts"}, year)
    saved = {k: v for k, v in given.items() if v != start[k]}
    years = {k: number(v, 60) for k, v in values["areas"].items()}
    saved["areas"] = {k: v for k, v in years.items() if v is not None and v != start["areas"].get(k)}
    return saved


CERTIFICATES = {
    "KI-Manager (IHK)": r"\b(?:ihk ki manager\w*|ki manager\w*(?: in)? ihk|ki manager\w* certificate|ai manager certificate)\b",
    "Lean Six Sigma Black Belt": r"\bblack belt\b",
}
# Titles that the KI-Manager (IHK) certificate answers directly.
AI = r"(?:ki|ai|genai|kunstliche\w* intelligenz|artificial intelligence)"
AI_MANAGER = (r"\b(?:" + AI + r" (?:und |and )?(?:\w+ )?(?:(?:projekt|programm|transformations?|innovations?|change|digitalisierungs)?manager\w*|"
              r"officer|beauftragt\w*|koordinator\w*|coordinator|verantwortlich\w*|referent\w*|trainer\w*|berat\w*|consultant)|"
              r"(?:\w*manager\w*|\w*leiter\w*|leitung|referent\w*|head of|beauftragt\w*|verantwortlich\w*|koordinator\w*) (?:fur |of |for )?" + AI + r")\b")
OTHER_FUNCTION = (r"\b(?:sales|marketing|account|engineer\w*|developer|\w*entwickl\w*|product|produkt\w*|community|content|social media|seo|"
                  r"partner\w*|finance|recruit\w*|talent|legal|security)\b")


def ai_manager(title):
    """An "AI Governance Manager" counts. An "AI Sales Manager" is a sales role."""
    return bool(re.search(AI_MANAGER, title)) and not re.search(OTHER_FUNCTION, title)


# ---------------------------------------------------------------- the posting


COUNT = {w: i for i, w in enumerate("two three four five six seven eight nine ten twelve fifteen".split(), 2)}
COUNT.update(twelve=12, fifteen=15, zwei=2, drei=3, vier=4, funf=5, sechs=6, sieben=7, acht=8, neun=9, zehn=10)
COUNT["fünf"] = 5
NUMBERS = r"\b(" + "|".join(COUNT) + r")(?= (?:or more |plus )?(?:years?|jahre\w*)\b)"


def tidy(text):
    # Some feeds join list items as "discipline.- Proven leadership".
    text = re.sub(r"(?<=[.:;)])\s*[-–•*]\s+(?=[A-ZÄÖÜ\d])", "\n", str(text or ""))
    text = re.sub(r"(?<=\d)[.,](?=\d{3}\b)", "", text)
    return re.sub(NUMBERS, lambda m: str(COUNT[m[1].lower()]), text, flags=re.I)


FILLER = (r"\b(?:an?|the|is|are|be|it|this|that|would|though|but|not|very|big|strong|and|or|for|us|if|you|have|required|necessary|"
          r"ist|sind|ware\w*|aber|jedoch|eine?|kein|nicht|sehr|und|oder|fur|uns|zwingend|erforderlich|notwendig)\b")


def remark(m):
    """Drop "(fintech experience is a plus)". Keep "(nice to have)", which is about the whole line."""
    low = clean(m[1])
    about = re.sub(FILLER, " ", re.sub(SOFT, " ", low)).split()
    return " " if len(about) > 1 and re.search(SOFT, low) else m[0]


@lru_cache(maxsize=600)
def required(text):
    """Return the requirement clauses, leaving out optional ones."""
    optional, found = False, []
    for low, raw in lines(tidy(text)):
        if low in SOFT_HEAD or len(low.split()) <= 10 and re.search(SOFT_LINE, low):
            optional = True
            continue
        if low in HARD_HEAD:
            optional = False
            continue
        if len(low) > 600:
            continue
        if "(" in raw:
            low = clean(re.sub(r"\(([^()]+)\)", remark, raw))
        # Keep "infrastructure projects" from "infrastructure projects, ideally in energy".
        tail = re.search(SOFT, low)
        if tail and (tail[0] not in ("preferably", "ideally", "idealerweise") or len(low[: tail.start()].split()) < 5):
            continue
        if tail:
            low = low[: tail.start()]
        if (re.search(EMPLOYER, low) and not re.search(YOU, low)) or re.search("|".join((HIRING, PITCH, ABOUT, NEGATED)), low):
            continue
        if optional and not re.search(r"\b(?:must|required|mandatory|essential|zwingend|erforderlich)\b", low):
            continue
        # "Experience in A as well as experience in B" asks for both.
        for part in re.split(r"\b(?:sowie|as well as|along with|combined with)\b", low):
            if part.strip():
                found.append((part.strip(), raw))
    return tuple(found)


# The title names the job itself. These fields need their own experience,
# even if the text only speaks of processes, projects and automation.
TITLE_FIELDS = {
    "finance": r"funds?|custody|wealth|investments?|treasury|financ\w*|finanz\w*|tax|steuer(?:n|recht|berat\w*|fach\w*)?|fp a|accounting|banking|payments?|private equity|controlling",
    "hr": r"hr|people (?:ops|operations|partner\w*|services?)|talent|ta operations|recruit\w*|workday|payroll|personal(?:wesen|abteilung|referent\w*)",
    "sales": r"sales|revenue|gtm|go to market|account (?:manager|executive|director)|business development|vertrieb\w*",
    "marketing": r"marketing|creative|webinars?|seo|ai search|search strategist|head of growth|growth (?:marketing|manager|lead)|content|brand|social media|community",
    "legal": r"(?:legal|law) (?:operations|ops|programs?|programmes?|counsel)|counsel|privacy",
    "security": r"security|cyber\w*",
    "infrastructure": r"it (?:operations|infrastructure|service\w*)|data cent(?:er|re)s?|hpc|cloud|network engineer\w*|technical infrastructure|edi",
    "software": r"software|engineering manager|frontier engineering|member of technical staff|platform engineer\w*|entwicklungsleiter\w*",
    "data": r"machine learning|ml|data (?:scien\w*|engineer\w*|platform)|research (?:staff|scientist)",
    "product": r"product (?:manager|owner|lead|director|management)|produkt(?:manager\w*|owner)",
    "construction": r"baustelle\w*|bauleit\w*|construction|tga|hkls|warmepumpen?|klimaanlagen|kaltetechnik|\w*anlagenbau|abscheidetechnik",
    "insurance": r"insurance|versicherung\w*",
    "healthcare": r"care ops|clinical|nursing|klinik\w*",
}


def open_background(raw):
    """"A background in travel, marketplaces or logistics" can hold a field this file does not know."""
    listed = re.search(r"\bbackground in ([^.;]+?(?:,| or | oder )[^.;]+)", raw, re.I)
    options = [clean(x) for x in re.split(r",|\b(?:or|oder)\b", listed[1])] if listed else []
    return any(x and not areas(x) for x in options)


def alternatives(raw):
    """Split "in insurance, finance, strategy or data" into the fields it accepts."""
    listed = re.search(r"\b(?:in|im|with|mit)\b((?:(?!\b(?:in|im|with|mit)\b)[^.;()])+?\b(?:or|oder)\b[^.;()]+)", raw, re.I)
    return [areas(clean(x)) for x in re.split(r",|/|\b(?:or|oder)\b", listed[1])] if listed else []


def heading(low):
    return len(low.split()) < 10 and bool(re.search(HEAD, low))


@lru_cache(maxsize=600)
def listed(text):
    """Lines below a heading such as "Requirements" or "What you bring"."""
    inside, found = False, set()
    for low, raw in lines(tidy(text)):
        if heading(low):
            inside = bool(re.search(ASK_HEAD, low)) and not re.search(END_HEAD, low)
        elif inside:
            found.add(raw)
    return frozenset(found)


def compare(found, need, facts):
    """Best answer among the alternatives a clause offers."""
    best = MISSING
    for area in found:
        options = {area, *BROAD.get(area, ())}
        # Zero years in the saved facts means no experience.
        held = [facts["areas"][a] for a in options if facts["areas"].get(a, 0) != 0]
        if not held:
            continue
        years = max((y for y in held if y is not None), default=None)
        if years is None and (need or not options & MENTION):
            best = UNCLEAR if best == MISSING and need < 5 else best
        elif need and years < need * 0.5:
            continue
        elif need and years < need * 0.8:
            best = UNCLEAR if best == MISSING else best
        else:
            return MET
    return best


def check(text, facts, title=""):
    """Return each must-have with its status and the sentence it came from."""
    results, seen, read, asked, below = [], set(), set(), [], listed(text)

    def add(kind, status, label, raw):
        read.add(raw)
        status = status if facts else UNCLEAR
        # "Experience in HR" and "5+ years in HR" are one gap, not two.
        about = (kind, re.sub(r"^(?:\d+\+ years|Experience) in ", "", label), status == MISSING)
        if (kind, label) in seen or status == MISSING and about in seen:
            return
        seen.update(((kind, label), about))
        results.append(dict(kind=kind, status=status, label=label, quote=raw[:240]))

    for low, raw in required(text):
        years = re.search(YEARS, low)
        need = int(years[1]) if years and int(years[1]) <= 25 else 0
        plain = re.sub(NOT_ASKS, " ", low)
        asks = (bool(need) or bool(re.search(ASKS, plain))) and not re.search(TASK, low)
        if asks or raw in below:
            asked.append(raw)
        if re.search(DEGREE, low) and not re.search(r"\bdegree of\b", low):
            fields = studies(low)
            # The lowest degree a sentence accepts is the one that counts.
            wants = "doctorate" if re.search(DOCTOR, low) else "bachelor"
            if re.search(MASTER, low) and (wants == "bachelor" or re.search(r"\b(?:or|oder)\b", low)):
                wants = "master"
            if re.search(r"\b(?:bachelor\w*|b ?sc|or equivalent|undergraduate)\b", low):
                wants = "bachelor"
            if facts:
                held = set(facts["studies"])
                broad = not fields or held & set(fields)
                enough = LEVELS[facts["level"]] >= LEVELS[wants]
                status = MET if enough and broad else (
                    UNCLEAR if re.search(EQUAL, low) or enough and re.search(OPEN, low) else MISSING)
                add("degree", status, {"master": "Master's degree", "doctorate": "Doctorate"}.get(
                    wants if not enough else "", "Degree in " + (" or ".join(fields) if fields else "any field")), raw)
            else:
                add("degree", UNCLEAR, "Degree", raw)
            if not asks:
                continue
        if re.search(P_AND_L, low):
            add("budget", MET if facts and facts["budget"] else MISSING, "Direct profit and loss ownership", raw)
        advanced = re.search(SQL, low)
        if advanced:
            add("tool", MET if facts and "sql" in facts["tools"] else MISSING, "Advanced SQL", raw)
        if (asks or raw in below or re.search(KNOWS, low)) and not re.search(TASK, low):
            # "SAP consultant" and "Python developer" are jobs and compared below.
            jobs = areas(low)
            tools = [t for t in TOOLS if re.search(TOOL_RE[t], low) and not (
                t == "sql" and advanced or t == "sap" and "sap" in jobs or t == "python" and "software" in jobs)]
            known = [t for t in tools if facts and t in facts["tools"]]
            either = bool(re.search(EITHER, low))
            if "power bi" in known and re.search(POWER_BI, low):
                add("tool", UNCLEAR, "Advanced Power BI", raw)
            elif tools:
                # The CV may leave out a tool, so an unnamed one is a point to check and never caps the score.
                proven = bool(known) if either else len(known) == len(tools)
                show = known if proven else [t for t in tools if t not in known]
                add("tool", MET if proven else UNCLEAR, (" or " if either else " and ").join(TOOL_NAMES[t] for t in show), raw)
        if asks and re.search(EXECUTIVE, low):
            add("rank", MET if facts and facts["executive"] else MISSING, "Director or executive level experience", raw)
        if re.search(LICENCE, low) or re.search(TRADE, low) and not re.search(OPEN, low):
            add("licence", MISSING, "Professional licence or trade", raw)
            continue
        if re.search(CODE, low):
            add("code", compare(["software"], need or 2, facts) if facts else UNCLEAR, "Hands-on software engineering", raw)
            continue
        names = {GERMAN_NAMES.get(m[1], m[1]) for m in LANGUAGE_RE.finditer(low)}
        if names and re.search(r"\b(?:fluen\w*|native|speak\w*|required|must|mandatory|proficien\w*|business|c1|c2|b2|\w+kenntnis\w*|muttersprach\w*|fliessend\w*|verhandlungssicher\w*|language)\b", low):
            other = re.search(r"\b(?:english|german|englisch|deutsch)\b.{0,25}\b(?:or|oder)\b|\b(?:or|oder)\b.{0,25}\b(?:english|german|englisch|deutsch|another|other)\b", low)
            if not other:
                status = MET if facts and names & set(facts["languages"]) else MISSING
                add("language", status, "Fluent " + " or ".join(sorted(n.title() for n in names)), raw)
            continue
        size = re.search(TEAM, low) or re.search(TEAM_OF, low)
        if size and (asks or re.search(r"\b(?:have|has|you ve|du hast|sie haben)\b", low)):
            n = int(size[1])
            if n >= 10:
                add("team", MET if facts and facts["team"] >= n * 0.8 else MISSING, "Led " + str(n) + " people or more", raw)
                if not need:
                    continue
        ahead = re.search(YEARS + r" (?:of )?(?:\w+ ){0,3}?" + LEADING, low)
        if ahead:
            wanted, held = int(ahead[1]), (facts or {}).get("leading")
            status = UNCLEAR if held is None else MET if held >= wanted else UNCLEAR if held >= wanted * 0.6 else MISSING
            add("leading", status, str(wanted) + "+ years leading people", raw)
            if wanted == need and not set(areas(low)) - {"operations"}:
                continue
        if not asks:
            continue
        # "Customer-facing roles such as consulting" asks for the examples.
        examples = areas(low.split(" such as ", 1)[1]) if " such as " in low else []
        found = examples or areas(low)
        # Leading people includes hiring them. That is not a job in HR.
        if re.search(PEOPLE, low):
            found = [a for a in found if a != "hr"]
        if not found or not facts:
            if need:
                add("experience", UNCLEAR, str(need) + "+ years of experience", raw)
            continue
        sectors = [a for a in found if a in SECTORS]
        own = areas(re.split(CONTACT, low)[0])
        work = [a for a in found if a not in SECTORS and (a not in NARROW or a in own or examples)]
        # Without an "or", "transformation programmes in HR" asks for HR experience too.
        narrow = [a for a in work if a in NARROW or a == "ai" and need >= 5]
        if re.search(r"\b(?:or|oder|bzw|etc|usw|e g|z b|bspw|for example)\b", low) or examples or len(narrow) == len(work):
            narrow = []
        work = [a for a in work if a not in narrow]
        length = need or (2 if re.search(MANY, low) else 0)
        if sectors and re.search(r"\bat least one (?:\w+ )?(?:industry|sector|domain)\b", low):
            add("experience", UNCLEAR, "Experience in one of the industries named", raw)
            sectors = []
        # "Or a related field" helps with a few years, not with eight or more.
        soft = (need < 8 and bool(re.search(OPEN, low))) or (not need and open_background(raw))
        # One proven field from such a list is enough, whatever industry stands beside it.
        if sectors and any(compare(option, length, facts) == MET for option in alternatives(raw) if option):
            sectors = []
        for group in filter(None, (narrow, work, sectors)):
            status = compare(group, length, facts)
            if status == MISSING and soft:
                status = UNCLEAR
            name = " or ".join(AREAS[a][0] for a in group[:3])
            add("experience", status, (str(need) + "+ years in " if need else "Experience in ") + name, raw)
    core = clean(re.split(r"\s[-–|]\s|[,(|]", str(title), maxsplit=1)[0])
    if facts and compare([a for a in areas(core) if a in FOCUS], 0, facts) != MET:
        core = clean(title)
    for area, pattern in TITLE_FIELDS.items() if facts else ():
        if not re.search(r"\b(?:" + pattern + r")\b", core) or compare([area], 5, facts) != MISSING:
            continue
        name, words = AREAS[area]
        # "Product management or operations" accepts the second one.
        swap = (r"\b(?:" + words + r") (?:or|oder) (?!an?\b|similar|related|comparable|equivalent)|\b(?:or|oder) (?:" + words + r")\b")
        if not any(r["status"] == MISSING and name in r["label"] or r["status"] == MET and re.search(swap, clean(r["quote"]))
                   for r in results):
            # The title settles a requirement that the text left open.
            results = [r for r in results if not (r["status"] == UNCLEAR and r["label"].endswith(" in " + name))]
            results.append(dict(kind="experience", status=MISSING, label="Experience in " + name, quote="Job title: " + title[:200]))
            break  # One title is one gap.
    # The rest stays visible, so that a high score never hides what was not compared.
    rows = [x.strip(" -–•*") for x in tidy(text).splitlines() if len(x) < 400]
    # On a page copied from LinkedIn, everything above "About the job" is buttons and people.
    *page, _ = re.split(r"(?mi)^\s*about the job\s*$", tidy(text), maxsplit=1)
    for raw in asked:
        # A list item with two sentences is one must-have.
        line = next((x for x in rows if raw in x), raw)
        low = clean(line)
        start = " ".join(low.split()[:8])
        if (start.count(" ") < 2 or heading(low) or any(x in line for x in read) or page and raw in page[0]
                or re.search(TRAITS, start) or re.search(ASIDE + "|" + SPOKEN, low)):
            continue
        read.add(line)
        results.append(dict(kind="unread", status=UNREAD, label="Not compared", quote=line[:240]))
    return results


# Wording that belongs to the employer, the benefits or the application form.
ASIDE = (r"\b(?:we offer|benefits?|salary|vacation|holidays?|pension|discount\w*|equal opportunit\w*|regardless of|privacy|"
         r"apply (?:now|today|online)|application|founded|headquarter\w*|wir bieten|urlaub\w*|gehalt\w*|bewerb\w*|rabatt\w*)\b")


@lru_cache(maxsize=600)
def duties(text):
    """Describe the work itself, without the employer, the perks or the requirements."""
    result = []
    for low, _ in lines(tidy(text)):
        plain = re.sub(NOT_ASKS, " ", low)
        if (len(low.split()) < 4 or re.search(ASIDE, low) or re.search(ASKS, plain) or re.search(DEGREE, low)
                or (re.search(EMPLOYER, low) and not re.search(YOU, low))):
            continue
        result.append(low)
    return tuple(result)


def german_text(text):
    words = clean(str(text)[:4000]).split()
    german = sum(w in ("und", "der", "die", "das", "mit", "fur", "eine", "wir", "du", "sie", "ist", "von", "zu") for w in words)
    return len(words) >= 40 and german / len(words) > 0.08
