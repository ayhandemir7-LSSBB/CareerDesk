"""Workplace evidence for the Berlin, English-first search. No profile leaves the app."""

import re
import unicodedata
from functools import lru_cache


def clean(text):
    # Reuse short phrases, without pinning both versions of entire postings.
    if isinstance(text, str) and len(text) > 512:
        return _normalize(text)
    return _short(text)


def _normalize(text):
    text = unicodedata.normalize("NFKD", str(text or "").casefold())
    return " ".join(re.findall(r"[a-z0-9]+", "".join(c for c in text if not unicodedata.combining(c))))


_short = lru_cache(maxsize=20000)(_normalize)


def lines(text):
    # Do not let "French optional" cancel "German required" elsewhere in a list. "Deutsch (mind. B2)" stays together.
    for sentence in re.split(r"[\n;!?•]|\.(?!\s*[A-C][12]\b)(?:\s+|$)", text):
        # Keep a list sharing one qualifier together, e.g. "German, French, or Italian is a plus".
        if re.search(
            r"\bGerman,\s*(?:French|Spanish),?\s*(?:or|and)\s*(?:Italian|French|Spanish)\b", sentence, re.I
        ):
            yield clean(sentence), sentence.strip()
            continue
        for clause in re.split(
            r",\s*(?=(?:but |and )?(?:french|spanish|german|english|deutsch|englisch)\b)|\s+(?:but|however|aber)\s+",
            sentence,
            flags=re.I,
        ):
            raw = clause.strip(" ,–-*")
            if raw:
                yield clean(raw), raw


DE = r"\b(?:german|deutsch(?:kenntnisse\w*|sprachig\w*|er (?:und englischer )?sprache|en sprache|e sprache)?)\b"
OPTION = (
    r"\b(?:no german(?: language)?(?: skills| knowledge| proficiency)? (?:is |are )?(?:needed|required|necessary)|"
    r"no (?:knowledge of|fluency in) german (?:is )?(?:required|needed)|"
    r"(?:german|deutsch\w*).{0,52}?(?:optional|(?:nice|good|great) to have|would be (?:great|welcome|helpful|useful)|would be an advantage|(?:a )?(?:big |strong |major |clear |huge |definite )?(?:plus|bonus|advantage)|helpful|welcome|appreciated|an? asset|no must|kein muss|keine voraussetzung|nicht (?:verpflichtend|zwingend|vorausgesetzt)|not (?:a )?(?:must|required|mandatory|necessary|needed|essential|requirement|prerequisite)|"
    r"advantage\w*|beneficial|a plus|a bonus|an asset|a benefit|a nice extra|an extra|preferred|helpful|a (?:major|big|strong|huge) plus|ein gross\w* plus|desirable|a perk|von vorteil|ein plus|wunschenswert|nicht (?:notig|erforderlich))|"
    r"(?:nice to have|good to have|bonus points|optional|ideally|preferred|idealerweise|im idealfall|preferably).{0,25}(?:german|deutsch\w*)|keine deutsch\w* (?:notig|erforderlich))\b"
)
LEVEL = r"(?:[abc][12]|native|fluent\w*|business level|business proficient|excellent|very good|advanced|proficien\w*|professional|strong|command of|fluency|bilingual|speak\w*|verhandlungssicher\w*|fliessend\w*|sehr gut\w*|gut\w*|exzellent\w*|sprichst|beherrsch\w*|sicher\w*|muttersprach\w*)"
MANDATORY = (
    rf"\b{LEVEL}\b.{{0,42}}{DE}|{DE}.{{0,39}}\b(?:{LEVEL}|is a must|must have|essential|required|mandatory|necessary|obligatory|requirement|language skills|in wort und schrift|erforderlich|zwingend|vorausgesetzt|ein muss|voraussetzung)\b|"
    rf"\b(?:must|require\w*|need\w*|conduct|workshops?|meetings?|present\w*|communicat\w*|calls?|clients?|customers?|support|working language|company language|work|written|writing|negotiat\w*|language skills|kommuni\w*|ausdruck\w*|arbeitssprache|sprachen)\b.{{0,45}}{DE}|"
    r"\b(?:german (?:as |is )?(?:a |the |our )?(?:working|company|business) language|german speaking|german and english|english and german|deutsch und englisch|deutschsprachig\w*|deutschkenntnisse\w*|in german|auf deutsch)\b"
)
EN = (
    r"\b(?:working|corporate|team|company|business|office|internal|primary|official|work)\s+language.{0,25}\benglish\b|"
    r"\benglish (?:is |as )?(?:our |the )?(?:main |primary )?(?:working|company|corporate|business|team|office|official|internal) language|"
    r"\b(?:work|communicate|operate|conduct\w*|meetings|documentation|communication|everything|workshops|interviews and work)\b.{0,36}\bin english\b|"
    r"\benglish (?:only|speaking|is enough|is sufficient)|\b(?:arbeits|unternehmens|firmen)sprache (?:ist )?englisch\b"
)
NONLANG = r"\bgerman (?:language learning|(?:language )?(?:class(?:es)?|courses?|lessons?)(?: budgets?)?|or eu work authorisation|market|customers|clients|office|site|companies|headquarters|team|seed|startup|locations?|financial|employment|tax|work permit|residency|regulat\w*|labou?r|laws?|banks?|cities|industry|entit(?:y|ies)|healthcare|economy|railway|businesses)\b"

# "German and English (other languages are a plus)" still asks for German.
OTHERS = r"(?<! and)(?<! or)(?<! und)(?<! oder) (?:additional|other|further|weitere) (?:\w+ ){0,2}(?:languages?|sprachen?|sprachkenntnisse)\b"

# "German and/or French" accepts one of them, and "working knowledge" names no level.
_OTHER = r"(?:french|spanish|italian|dutch|polish|any other language)"
CHECK_GERMAN = rf"\bgerman (?:and )?or {_OTHER}\b|\b{_OTHER} (?:and )?or german\b|\bworking knowledge of german\b"


# "Deutsch C1 (Polnisch von Vorteil)" asks for German: only the other language is optional. "German (or French)" stays.
ASIDE = re.compile(
    r"\((?!\s*(?:or|oder|and|und)\b)(?![^()\n]*(?:deutsch|german))"
    r"(?=[^()\n]*(?:vorteil|w[üu]nschenswert|nicht erforderlich|kein muss|optional|\bplus\b|bonus|asset|advantage|nice to have|preferred))"
    r"[^()\n]*(?:polnisch|franz[öo]sisch|spanisch|italienisch|niederl[äa]ndisch|t[üu]rkisch|russisch|tschechisch|"
    r"\b(?:polish|french|spanish|italian|dutch|turkish|russian|czech)\b)[^()\n]*\)",
    re.I,
)


def language(title, body):
    english = optional = uncertain = limited = ""
    optional_list = False
    for s, raw in lines(ASIDE.sub(" ", title + "\n" + body)):
        if s in {
            "nice to have",
            "nice to haves",
            "good to have",
            "bonus points",
            "preferred qualifications",
            "desirable skills",
            "optional",
            "optional qualifications",
            "wunschenswert",
        }:
            optional_list = True
            continue
        if s in {
            "requirements",
            "must haves",
            "required skills",
            "required qualifications",
            "your profile",
            "dein profil",
            "qualifications",
            "responsibilities",
            "what we offer",
        }:
            optional_list = False
        mention = re.search(DE, s)
        if mention:
            s = s[: mention.end()] + re.split(OTHERS, s[mention.end() :])[0]
            # Associate qualifiers with the language they modify, e.g.
            # "German is mandatory and French would be a plus".
            before = s[: mention.start()]
            after = re.split(r"\b(?:english|englisch\w*|french|spanish)\b", s[mention.end() :])[0]
            before = re.split(r"\b(?:english|englisch\w*|french|spanish)\b", before)[-1]
            phrase = before + mention[0] + after
            if re.search(
                r"\b(?:german|deutsch) (?:(?:french|spanish) )?(?:and|or|und|oder) (?:english|englisch|italian|french|spanish)\b",
                s,
            ):
                phrase = re.split(r"\s*,\s*", s)[0]
                if re.search(
                    r"\b(?:must speak|must be fluent|mandatory|required)\b.{0,30}\bgerman\b",
                    before + mention[0],
                ):
                    return "blocked", "German required", raw[:320]
            strong = re.search(
                r"(?<!no )\b(?:german (?:is )?(?:required|mandatory|essential|a must)|deutsch\w* (?:ist )?erforderlich)\b",
                phrase,
            )
            # A requirement on a different language must not spill over.
            if re.search(
                r"\b(?:german|deutsch\w*) (?:is |ist )?(?:not required|optional|kein muss|nicht erforderlich)\b",
                phrase,
            ):
                optional = optional or raw
            elif (
                re.search(OPTION, phrase)
                or (
                    optional_list
                    and not re.search(
                        r"\b(?:must|required|mandatory|essential|zwingend|erforderlich)\b",
                        s,
                    )
                )
            ) and (not strong or re.search(r"\b(?:no|keine)\b", before)):
                optional = optional or raw
            elif re.search(
                r"\b(?:german or english|english or german|deutsch oder englisch|englisch oder deutsch)\b",
                s,
            ):
                uncertain = raw
            elif re.search(MANDATORY, re.sub(NONLANG, "", s)):
                # The level stands behind or before the word: "Deutsch (B2)", "B2 German". In "English B2 and
                # German" it belongs to English.
                level = re.search(r"\b[abc][12]\b", after) or re.search(
                    r"\b[abc][12]\b(?!.*\b(?:[abc][12]|and|und|or|oder)\b)", before
                )
                if level and level[0][0] != "c":
                    limited = limited or ("German " + level[0].upper() + " required", raw[:320])
                elif not re.search(CHECK_GERMAN, clean(raw)):
                    return "blocked", "German required", raw[:320]
                elif re.search(r"\b(?:preferred|a plus|ideally|optional|nice to have)\b", clean(raw)):
                    optional = optional or raw
                else:
                    limited = limited or ("Check the German level", raw[:320])
            elif not re.search(NONLANG, s) and not re.search(r"german or european market", s):
                uncertain = uncertain or raw
        if re.search(EN, s) and not re.search(
            r"english speaking jobs|communication skills in english|submit .* in english|resume in english|cv in english|not (?:in )?english",
            s,
        ):
            english = english or raw
    if limited:
        return "review", *limited
    if uncertain and not english and not optional:
        return "unknown", "Check German duties", uncertain[:320]
    if optional:
        label = "German optional" if not english else "English workplace · German optional"
        # German listed as optional in an otherwise German-only ad is not proof of English.
        ok = english or re.search(r"\b(?:english|englisch\w*|the|your|our|you)\b", body, re.I)
        return ("ok" if ok else "unknown"), label, optional[:320]
    if english:
        return "ok", "English workplace", english[:320]
    return "unknown", "Working language unconfirmed", ""


NEAR = r"\b(?:brandenburg|potsdam|oranienburg|grunheide|schonefeld|teltow|kleinmachnow)\b"
FOREIGN = r"(?:munich|munchen|hamburg|frankfurt|cologne|koln|dusseldorf|stuttgart|paris|london|amsterdam|vienna|zurich|spain|france|italy|portugal|netherlands|poland|uk|united kingdom|usa|united states|austria|switzerland|india|ireland|canada|barcelona|madrid|leipzig|dresden|warsaw|milan)"
LOC_REQ = (
    rf"\b(?:must|need to|have to|required to|expected to|only|candidates must|based exclusively)\b.{{0,50}}\b(?:live|located|based|relocate|commute|reside|work|attend|visit|relocation)\b.{{0,28}}\b{FOREIGN}\b|"
    rf"\b(?:{FOREIGN}) (?:residents only|only|office is mandatory)|\b(?:relocation|move) to {FOREIGN} (?:is )?(?:mandatory|required)|"
    rf"\b(?:based in|relocation to|residence in|attendance in|working from) {FOREIGN} (?:is )?(?:required|mandatory|essential)\b|"
    rf"\b(?:wohnort|wohnsitz|anwesenheit|umzug) (?:in|nach) {FOREIGN} (?:ist )?(?:erforderlich|verpflichtend|voraussetzung|zwingend)\b|"
    r"\b(?:excluding|except|outside of|not (?:available|eligible) in) germany\b"
)
ATTEND = r"\b(?:[1-5]|one|two|three|four|five|zwei|drei|vier|funf) (?:office |onsite |on site )?(?:days?|tage)\b.{0,44}(?:office|buro|on site|onsite|onsite presence|vor ort)|\b(?:mandatory|required|regular) (?:in person|on site|office|attendance)|\b(?:office|on site|onsite|buro)\b.{0,32}\b(?:days? (?:a |per )?week|tage pro woche|attendance required)\b"
REMOTE_DE = r"\b(?:remote(?: work)? (?:possible |available |allowed )?(?:within |from |in |across |anywhere in |from anywhere in )?(?:germany|deutschland|de)|(?:germany|deutschland|de) (?:fully |100 )?remote|deutschlandweit remote|remote deutschlandweit|work from anywhere in germany|work remotely (?:from|in|anywhere in) germany|remote (?:from |in )?berlin|work (?:remotely )?from berlin|remote (?:innerhalb|aus ganz) deutschland)\b"


PREFERENCE = r"\b(?:prefer(?:s|red|ably|ence)?|ideally|optional|(?:a )?plus|advantage|(?:good|nice) to have|not (?:a )?(?:required|mandatory|necessary|must|essential|requirement)|encouraged|von vorteil|wunschenswert|bevorzugt|idealerweise|kein muss|nicht (?:erforderlich|zwingend|verpflichtend))\b"
PLACE_TERM = rf"\b(?:{FOREIGN}|{NEAR}|berlin|based|residen\w*|locat\w*|office|onsite|on site|commut\w*|relocat\w*|umzug|wohnort|buro|vor ort|hybrid)\b"
REMOTE_DENIED = r"\b(?:no|cannot|not|unable to)\b.{0,26}\bremote\w*|\bremote\w*.{0,30}\b(?:not (?:possible|allowed|available|permitted)|excluded|nicht moglich)\b"


def preference(s):
    if not (re.search(PREFERENCE, s) and re.search(PLACE_TERM, s)):
        return False
    # Keep the qualifier attached to a location. "Value-based selling",
    # "Microsoft Office preferred" and "UK holidays plus ..." are unrelated.
    city = rf"(?:{FOREIGN}|{NEAR}|berlin)"
    place = rf"(?:{city}(?: office| based)?|(?:office attendance|attendance|relocation|commuting|on site presence|hybrid work|residence|moving|on site|umzug|wohnort|anwesenheit)(?: (?:at|in|to|nach) {city})?|(?:in the |at the |at our )?(?:office|buro)(?: in {city})?)"
    if re.search(r"\b(?:microsoft office|ms office|salary range|vacation days|office operations)\b", s):
        return False
    return bool(
        re.search(
            rf"\b{place} (?:is |are |ist |would be |would be a |is a |is strongly |is highly )?{PREFERENCE}",
            s,
        )
        or re.search(
            rf"{PREFERENCE} (?:for |in |to |to be |location |someone |a candidate |candidates |applicants |you |we |living |who are |based |located |be |work |from |wohnst |du |im |at |the |our |a |being ){{0,6}}{city}\b",
            s,
        )
        or re.search(
            rf"{PREFERENCE} (?:office attendance|relocation|office days|on site attendance|hybrid work|days at the office)\b",
            s,
        )
        or re.search(ATTEND, s)
        and re.search(r"\b(?:days?|tage)\b.{0,50}" + PREFERENCE, s)
        and not re.search(r"home|urlaub|holiday|work from", s)
    )


def location(loc, body):
    x = clean(loc)
    berlin = bool(re.search(r"\bberlin\b", x)) and not re.search(
        r"\b(?:new berlin|berlin (?:ct|wi|nj|nh|us|usa))\b", x
    )
    remote = bool(re.search(r"\b(?:remote|homeoffice|home office|worldwide|anywhere)\b", x))
    explicit = bool(re.search(REMOTE_DE, x) or (remote and re.search(r"\b(?:germany|deutschland|de)\b", x)))
    preferred = remote_quote = review = denied = ""
    berlin_choice = ""
    for s, raw in lines(loc + "\n" + body):
        if not re.search(PLACE_TERM, s) and not re.search(
            r"remote|germany|deutschland|anwesenheit|relocation|reside|live", s
        ):
            continue
        if re.search(REMOTE_DENIED, s):
            denied = raw
        elif re.search(REMOTE_DE, s):
            explicit = True
            if raw != loc:
                remote_quote = raw
        if not re.search(
            r"\b(?:not|except|excluding|outside|relocate from)\b.{0,32}\bberlin\b", s
        ) and re.search(
            rf"\b(?:or berlin|berlin or {FOREIGN}|oder berlin|berlin oder {FOREIGN}|working in berlin is possible|can (?:also )?work (?:in|from) berlin|(?:based|located) in berlin (?:is )?(?:possible|allowed)|open to candidates (?:based )?in berlin)\b",
            s,
        ):
            berlin_choice = raw
        alternative = re.search(
            r"\b(?:or berlin|berlin or|oder berlin|berlin oder|no relocation|not required)\b",
            s,
        )
        if (
            re.search(LOC_REQ, s)
            and not alternative
            and not (re.search(r"\bor\b", s) and re.search(REMOTE_DE, s) and not denied)
        ):
            return "blocked", "Cannot work from Berlin", raw[:320]
        if preference(s) and not re.search(
            r"(?<!not )\b(?:mandatory|must (?:relocate|live|attend|commute|work)|required|verpflichtend|erforderlich)\b",
            s,
        ):
            preferred = preferred or raw
            continue
        if re.search(
            r"\b(?:must (?:reside|live|be based)|only (?:residents|candidates)|relocation (?:is )?(?:mandatory|required)|must relocate|office attendance required)\b",
            s,
        ) and not re.search(r"\b(?:berlin|germany|deutschland|german|no relocation|not required)\b", s):
            review = raw
        if re.search(ATTEND, s) or re.search(
            r"\b(?:weekly|mandatory|required) (?:office )?attendance\b|\battendance (?:is )?(?:mandatory|required)\b|\b(?:weekly|regular) (?:commute|visits?) to\b",
            s,
        ):
            other = re.search(rf"\b{FOREIGN}\b", s) and "berlin" not in s
            if other or (not berlin and re.search(rf"\b{FOREIGN}\b", x)):
                return "blocked", "Office attendance outside Berlin", raw[:320]
            if not berlin:
                review = raw
    if review:
        return "review", "Confirm residency or attendance", review[:320]
    if berlin:
        return "ok", "Berlin", loc
    if berlin_choice:
        return "ok", "Berlin available", berlin_choice[:320]
    if denied and re.search(rf"\b{FOREIGN}\b", x):
        return "blocked", "Outside Berlin · remote unavailable", denied[:320]
    if not denied and remote_quote:
        return "ok", "Remote from Germany", remote_quote[:320]
    if preferred and not denied:
        return "ok", "Location preferred · confirm Berlin eligibility", preferred[:320]
    if re.search(NEAR, x) and not remote:
        return "nearby", "Berlin surroundings", loc
    if denied or (remote and re.search(r"\b(?:hybrid|partial|gelegentlich)\b", x)):
        return "review", "Check hybrid attendance", denied or loc
    if explicit and (remote or not re.search(rf"\b{FOREIGN}\b", x)):
        if (
            len(loc.split(",")) > 3
            or not re.search(rf"\b{FOREIGN} (?:germany|de|deutschland)? ?remote\b", x)
            or re.search(r"\b(?:fully remote|100 remote|remote within germany)\b", clean(body))
        ):
            return "ok", "Remote from Germany", loc
    if remote or not x or x in ("germany", "de", "deutschland", "europe", "emea", "dach"):
        return "review", "Confirm remote work from Berlin", loc
    return "blocked", "Outside Berlin", loc


def assess(job):
    body = job.get("description") or ""
    ls, lang, quote = language(job.get("title", ""), body)
    gs, place, where = location(job.get("location") or "", body)
    return dict(
        language=lang,
        languageState=ls,
        languageEvidence=quote,
        workplace=place,
        locationState=gs,
        locationEvidence=where,
    )


def personal_score(signal, core, target, manager, thematic, adjacent, wrong, eligibility, feedback):
    # Weight is a maximum, not a probability. A numeric score can never override a hard screen.
    ls, gs = eligibility["languageState"], eligibility["locationState"]
    parts = dict(
        experience=min(30, round(2.5 * signal)),
        discipline=min(20, 4 * core + 4 * int(thematic)),
        seniority=15 if target else 11 if manager else 5,
        language=0 if ls == "blocked" else 15,
        location={"ok": 15, "nearby": 5, "review": 5, "blocked": 0}[gs],
        industry=0 if adjacent or wrong else 5,
    )
    score = sum(parts.values()) + feedback
    if ls == "blocked":
        score = min(score, 30)
    if gs == "blocked":
        score = min(score, 20)
    if gs != "ok":
        score = min(score, 69)
    return max(0, min(100, score)), parts
