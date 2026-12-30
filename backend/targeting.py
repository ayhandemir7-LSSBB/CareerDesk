"""Discovery-only rules. Existing results and scoring use the original vocabulary."""
import re

CX = "Customer experience"
AI = "AI transformation"
PROCESS = {"Process excellence", "Operational excellence", "Lean Six Sigma", "Continuous improvement"}
SERVICE = re.compile(
    r"\b(?:customer (?:service|care|experience|operations|support|journey|excellence|insights)|cx|"
    r"contact cent(?:er|re)|call cent(?:er|re)|support operations|customer feedback|"
    r"voice of (?:the )?customer|kundenservice\w*|kundenerlebnis\w*|kundenbetreuung\w*)\b")
ADDITIONAL = re.compile(
    r"\b(?:care strategy|support excellence|head of support|global support|"
    r"service (?:improvement|optimisation|optimization|operations|quality|excellence)|"
    r"leit\w* kundenservice|bereichsleitung kunden\w*|support automation)\b")
QUALITY = re.compile(r"\b(?:voc|nps|net promoter score|quality assurance|quality management|qualitatsmanagement)\b")
AI_TOPIC = re.compile(r"\b(?:ai|ki|genai|llms?|agentic|chatbots?|conversational ai|n8n|kunstliche intelligenz)\b")
APPLIED = re.compile(
    r"\b(?:consult\w*|adoption|enablement|automation|workflow\w*|integration|implementation|"
    r"transformation|deployment|governance|strategy|business analyst|process\w*|operations|"
    r"product manager|program manager|project manager|projektmanager|beratung|automatisierung\w*)\b")
SENIOR = re.compile(
    r"\b(?:(?:senior|sr) (?:(?:global|group|regional|program|programme|project|product|operations|"
    r"customer|experience|service|process|excellence|strategy|transformation|business|quality|"
    r"cx|continuous|improvement|operational|portfolio|delivery|change|support|voice|of|the|insights|care|global|nps|voc|optimisation|optimization) ){0,5}manager|"
    r"principal|head of|director|bereichsleit\w*|leitung|leiter\w*)\b")
OWNER = re.compile(
    r"\b(?:own|owns|owning|accountable for|responsible for|define|drive|lead|manage|verantwort\w*)\b"
    r".{0,85}\b(?:strategy|roadmap|budget|portfolio|transformation|operating model|strategie)\b")
SCALE = re.compile(
    r"\b(?:enterprise wide|company wide|across (?:the )?(?:organisation|organization|business)|"
    r"(?:multiple|several|across|multi|\d+) (?:countries|markets|regions|teams|functions|country|market)|"
    r"cross functional|managers of managers|global (?:program\w*|transformation|operations|portfolio))\b")
NOISE = re.compile(r"\b(?:patient care|clinical|nursing|it service|service desk|software test\w*|"
                   r"account executive|sales (?:manager|representative)|research scientist|"
                   r"accounting manager|pr manager|community manager|co founder|engineering manager|tech lead|technical lead|"
                   r"call center agent|customer service agent|shift supervisor|shift lead)\b")


def extra_focus(title, selected):
    if CX in selected and (SERVICE.search(title) or ADDITIONAL.search(title) or QUALITY.search(title)):
        return CX
    if AI in selected and AI_TOPIC.search(title):
        return AI
    return None


def relevant(title, body, tags, provisional):
    """Only newly discovered jobs pass through here. Recheck ambiguous titles after details."""
    if NOISE.search(title) or re.search(
            r"\b(?:as (?:a|an)|hiring (?:a|an)|looking for (?:a|an)) (?:senior )?"
            r"(?:sales manager|account executive|sales director|machine learning engineer)\b", body):
        return False
    if "machine learning" in title and "technical program" in title:
        return bool(provisional or re.search(r"\b(?:customer support|customer service|process improvement)\b", body))
    if "care strategy" in title and body and not SERVICE.search(title + " " + body):
        return False
    if AI_TOPIC.search(title) or re.search(r"\b(?:automation|automatisierung)\b", title):
        if AI_TOPIC.search(title) and (APPLIED.search(title) or SERVICE.search(title)):
            return True
        if AI_TOPIC.search(body) and APPLIED.search(body):
            return True
        return provisional
    if QUALITY.search(title) and not SERVICE.search(title):
        if not SERVICE.search(body):
            return provisional
    if not (SERVICE.search(title) or ADDITIONAL.search(title) or QUALITY.search(title)
            or PROCESS.intersection(tags) or CX in tags):
        # Broad tags like "operations" alone would admit unrelated jobs from
        # the new boards. Require an actual strategy or change programme.
        if not re.search(r"\b(?:strategy (?:and )?operations|business operations|operating model|"
                         r"operational transformation|business transformation|program(?:me)? manager)\b", title):
            return False
    if SENIOR.search(title) and not re.search(r"\b(?:team (?:manager|lead)|teamleiter\w*|shift)\b", title):
        return True
    if re.search(r"\b(?:manager|lead|leader|teamlead|expert|consultant|leiter\w*|owner)\b", title):
        return provisional or bool(OWNER.search(body) and SCALE.search(body))
    return False
