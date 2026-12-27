"""The invented job search of Sam Taylor. Sam, the employers and the job ads do not exist.

Here are only the texts. make_answers.py lets the real Python read and score them.
The profile and the first four roles come from data/demo_board.json.
"""

TODAY = "2026-12-18"  # In the demo it is always this Friday morning

# ---------- The job ads: employer, title, place, text ----------

ADS = {
    # Saved roles
    "juniper": ("Juniper Foods", "Continuous Improvement Manager (m/w/d)", "Berlin", """
Juniper Foods packs fresh meals for supermarkets. Three shifts work on the same lines, and every shift solves the same faults again.

Responsibilities
Lead continuous improvement on four packing lines.
Run kaizen workshops with the shift leads and keep the results alive with standard work.
Use root cause analysis to reduce rework and waste.
Report the progress to the plant manager every month.

Requirements
At least three years of experience in continuous improvement.
Experience in manufacturing is required.
German (B2) is required for the shift meetings."""),
    "robin": ("Robin Care", "Service Quality Lead", "Berlin", """
Robin Care runs a helpline for patients. We look for a person who improves the quality of our answers."""),
    "elm_again": ("Elm Dispatch GmbH", "Senior Operations Manager (m/w/d)", "Berlin", """
Elm Dispatch plans deliveries for local shops from two centres in Berlin.

Responsibilities
Lead service operations in both dispatch centres.
Improve the process between customer support and the drivers.
Report service quality every week.

Requirements
Experience in change management and business planning.
English is our working language."""),
    # Applications
    "aspen": ("Aspen Returns", "Returns Operations Lead", "Berlin", """
Aspen Returns handles returned parcels for twelve online shops. Shoppers wait too long for their money, and nobody can say where a parcel is stuck.

Responsibilities
Own the returns process from the first scan to the refund.
Map the process with the warehouse and customer service, and remove the waiting time.
Run a weekly continuous improvement review with the team leads.
Lead process improvement projects with our software partner.

Requirements
At least four years of experience in operations or process improvement.
Lean Six Sigma is a plus.
You work in English. German is a plus."""),
    "rowan": ("Rowan Retail", "Customer Service Excellence Manager", "Berlin", """
Rowan Retail sells furniture online. Customers contact us three times before a damaged table is replaced.

Responsibilities
Improve customer service on the phone, in chat and by email.
Find the root cause of repeat contacts and solve it with logistics.
Coach eight team leads and set up a quality review.
Report service quality and customer satisfaction to the management team.

Requirements
Experience in customer service operations and process improvement.
You have coached team leads.
English is our working language."""),
    "willow": ("Willow Logistics", "Operations Improvement Manager", "Berlin", """
Willow Logistics delivers medical supplies to clinics. The night shift hands over to the day shift without a shared list, so urgent orders are packed twice.

Responsibilities
Lead process improvement in two warehouses.
Run Lean Six Sigma projects from the problem to the control plan.
Set up a short daily meeting with the shift leads.
Support the rollout of a new warehouse system with change management.

Requirements
At least five years of experience in operations or process improvement.
Lean Six Sigma experience is required.
English is our working language. German is a plus."""),
    "larch": ("Larch Systems", "Workflow Automation Lead", "Berlin", """
Larch Systems builds booking software for sports clubs. Our service team still copies data between four tools.

Responsibilities
Find the tasks that are worth automating, together with the service team.
Build and test workflow automation with AI agents.
Measure the time saved and the errors.
Train the team and write the rules for safe use.

Requirements
Experience with workflow automation and process mapping.
You can explain AI to people who do not write code.
SQL is a plus. We work in English."""),
    "hazel": ("Hazel Health", "Service Operations Lead", "Berlin", """
Hazel Health books appointments for 40 doctors. The waiting time on the phone doubles every Monday.

Responsibilities
Lead service operations with 25 agents and three team leads.
Plan the capacity and solve more questions on the first contact.
Redesign the handoff between the contact centre and the practices.
Track service quality every week.

Requirements
At least five years of experience in contact centre or service operations.
Experience in leading people is required.
English is our working language."""),
    "magpie": ("Magpie Insurance", "Process Manager Claims", "Berlin", """
Magpie Insurance settles claims for rented bicycles. A simple claim passes five desks before the customer hears from us.

Responsibilities
Map the claims process and remove the steps that do not help the customer.
Agree standard work with the claims handlers.
Lead the change management for one owner per claim.
Check the results with a monthly sample.

Requirements
Experience in process management and change management.
Knowledge of insurance is a plus.
English is our working language."""),
    "puffin": ("Puffin Parcel", "Continuous Improvement Lead", "Berlin", """
Puffin Parcel runs pickup points in 300 shops. Parcels that nobody collects fill the shelves.

Responsibilities
Lead continuous improvement for pickup and returns.
Find the root cause of late pickups with shop owners and drivers.
Test each change in ten shops before the rollout.
Share the results in a simple weekly report.

Requirements
At least three years of experience in continuous improvement.
You have worked with logistics or customer service teams.
English is our working language."""),
    "heron": ("Heron Payments", "Operational Controls Manager", "Berlin", """
Heron Payments moves money for small shops. Duplicate refunds cost us more than fraud.

Responsibilities
Own the internal controls for refunds and payouts.
Reconcile payments with the finance team and close the gaps.
Document each control and test it every quarter.
Support the yearly audit.

Requirements
Experience in internal controls or process management.
You can work with large tables in SQL.
English is our working language."""),
    "sparrow": ("Sparrow Mobility", "Head of Customer Support Operations", "Berlin", """
Sparrow Mobility rents scooters in nine cities. The support team grew from 10 to 60 people in two years.

Responsibilities
Lead customer support operations at three sites.
Build a programme for service quality and coaching.
Reduce the contact rate together with the product team.
Own the support budget.

Requirements
At least eight years of experience in customer support.
At least five years of experience in leading people.
English is our working language."""),
    "beech": ("Beech Pharma", "Quality Assurance Manager", "Berlin", """
Beech Pharma makes eye drops. The site prepares for its next inspection.

Responsibilities
Lead quality assurance for two filling lines.
Review deviations and complaints with production.
Prepare internal audits and supplier audits.
Train new operators.

Requirements
A master's degree in pharmacy is required.
Experience in quality management.
Very good German (C1) is required."""),
    "otter": ("Otter Travel", "Program Manager Customer Operations", "Berlin", """
Otter Travel sells train journeys through Europe. Delays cause most of our customer contacts.

Responsibilities
Run programs that reduce customer contacts after a delay.
Bring product, service and rail partners to one plan.
Report progress and risks every two weeks.
Lead change management for the customer service team.

Requirements
Experience in program management and customer operations.
You work well with teams in other countries.
We work in English."""),
    "thistle": ("Thistle Energy", "Change Management Lead", "Berlin", """
Thistle Energy installs heat pumps. Sales, planning and installation work with three different lists.

Responsibilities
Lead change management for one shared planning tool.
Train the planners and the installation teams.
Collect open questions and solve them with the project team.
Report the adoption every month.

Requirements
At least five years of experience in change management.
Fluent German is required for the work with the installation teams."""),
    "moss": ("Moss Market", "Store Manager", "Potsdam", """
Moss Market sells vegetables from farms around Potsdam. You run the new store near the station with a team of six. You plan the shifts, order the goods and talk to our customers every day. Experience in retail is required. German is our working language."""),
    # The daily search
    "linden": ("Linden Tools", "Senior Process Excellence Manager", "Berlin", """
Linden Tools makes hand tools and runs a service centre in Berlin. We want fewer handovers between sales, logistics and customer service.

Responsibilities
Lead process improvement across order handling and customer service.
Run Lean Six Sigma projects from root cause analysis to a stable result.
Coach team leads in continuous improvement and measure repeat contacts.
Plan operational excellence workshops with logistics and service teams.

Requirements
At least five years of experience in process improvement.
Lean Six Sigma experience is required.
English is our working language."""),
    "swan": ("Swan Telecom", "Head of Service Operations", "Berlin", """
Swan Telecom connects homes to fibre. A missed appointment costs the customer a day off and us a second visit.

Responsibilities
Lead service operations for appointments and customer service.
Run process improvement with the technicians and the contact centre.
Find the root cause of missed appointments and remove it.
Coach four team leads in continuous improvement.

Requirements
At least five years of experience in service operations.
Experience in process improvement and change management.
English is our working language. German is a plus."""),
    "poppy": ("Poppy Health", "AI Adoption Manager", "Remote, Germany", """
Poppy Health writes letters and forms for doctors. Our own team should use AI safely before we offer it to customers.

Responsibilities
Lead AI adoption in customer service and operations.
Choose the use cases with the teams and test workflow automation on real tasks.
Write simple rules for safe use and train your colleagues.
Measure the time saved and the quality.

Requirements
Experience with workflow automation and change management.
You have trained colleagues in a new way of working.
We work in English, from anywhere in Germany."""),
    "quartz": ("Quartz Mobility", "Customer Experience Manager", "Berlin", """
Quartz Mobility runs ticket machines and an app for buses and trains. Passengers tell us about the same three problems every week.

Responsibilities
Map the customer journey from the ticket to the refund.
Use root cause analysis to turn complaints from customer service into changes.
Lead process improvement and change management with the product team.
Report customer satisfaction every month.

Requirements
At least three years of experience in customer experience or customer service.
German (B2) is required for customer interviews.
We speak English in the team."""),
    "maple": ("Maple Chemicals", "Operational Excellence Manager", "Berlin", """
Maple Chemicals supplies coatings to manufacturers. The Berlin team improves production and customer service processes.

Responsibilities
Lead process improvement in production planning and customer service.
Run Lean Six Sigma projects and root cause analysis with plant teams.
Coach team leads in continuous improvement and standard work.
Report operational excellence results every month.

Requirements
Experience in process improvement and quality management is required.
A master's degree in chemistry is required.
English is our working language."""),
    "tern": ("Tern Airport Services", "Transformation Program Manager", "Berlin", """
Tern Airport Services loads and cleans aircraft. The flight plan changes every season, and our shifts follow too late.

Responsibilities
Lead the transformation program for planning and shift work.
Bring ground teams, planners and IT to one plan.
Run change management and report the progress to the board.
Prepare the business case for each step.

Requirements
At least twelve years of experience in program management.
A PMP certificate is required.
English is our working language."""),
    "fern": ("Fern Packaging", "Lean Manager", "Oranienburg", """
Fern Packaging makes boxes from recycled paper north of Berlin. A machine stands still for 70 minutes when the box size changes.

Responsibilities
Lead lean management in production.
Run kaizen workshops and shorten the changeover time.
Coach shift leads in standard work and root cause analysis.
Track waste and rework on each line.

Requirements
At least three years of experience in lean management or manufacturing.
Knowledge of quality management is a plus.
English is our working language."""),
    "harbour": ("Harbour Foods", "Operational Excellence Lead", "Berlin", """
Harbour Foods looks for a lead for operational excellence. Open the posting to read more."""),
    "cobalt": ("Cobalt Finance", "Strategy & Operations Manager", "Berlin", """
Cobalt Finance lends money to young companies. The founders look for one person who keeps the numbers and the plans together.

Responsibilities
Prepare the board meetings and the yearly budget.
Build financial models and compare scenarios.
Work on funding rounds with investors.
Support the founders in daily questions.

Requirements
At least three years of experience in investment banking.
Excellent skills in financial modelling.
English is our working language."""),
    "oak": ("Oak Bank", "Process Manager Operations", "Berlin", """
Oak Bank keeps savings accounts for 200,000 customers. Opening an account still needs a letter.

Responsibilities
Lead process improvement for account opening and customer service.
Map the process with operations, legal and IT.
Prepare the tests and the training for the new process.

Requirements
At least three years of experience in process management.
Fluent German (C1) is required, because you write to authorities every day."""),
    "vale": ("Vale Motors", "Continuous Improvement Manager", "Berlin", """
Vale Motors builds electric vans. The project starts in Berlin and moves to the new plant.

Responsibilities
Lead continuous improvement for the new production line.
Train operators in standard work.
Use root cause analysis to solve early faults.
Set up a short daily meeting with the shift leads.

Requirements
Experience in manufacturing and lean management.
Relocation to Munich is mandatory after six months.
English is our working language."""),
    # The standard filters leave these three out
    "flint": ("Flint Devices", "Supplier Quality Manager", "Berlin", """
Flint Devices makes hearing aids. One late delivery of a small part stops the whole production line.

Responsibilities
Own supplier quality and quality assurance for electronic parts.
Find the root cause of faulty parts together with the suppliers.
Lead process improvement from the order to the incoming inspection.
Plan the rollout of new checks and the change management with the production team.

Requirements
At least three years of experience in supplier quality or quality assurance.
Experience in manufacturing is required.
English is our working language."""),
    "hollow": ("Hollow Rail", "Operational Excellence Manager", "Hamburg", """
Hollow Rail repairs freight wagons. Each wagon waits nine days for a part that takes one hour to fit.

Responsibilities
Lead operational excellence in the workshop.
Run process improvement projects with the repair teams.
Coach the team leads in root cause analysis.

Requirements
At least four years of experience in process improvement.
You work on site in Hamburg.
English is our working language."""),
    "mint": ("Mint Kitchen", "Junior Process Manager", "Berlin", """
Mint Kitchen cooks lunch for 90 schools. Every morning, 200 changes arrive after the vans have left.

Responsibilities
Help to map the ordering process.
Collect the reasons for late changes.
Prepare the weekly process improvement meeting.

Requirements
First experience in process management.
Good knowledge of spreadsheets.
English is our working language."""),
    # The link that Add posting can read, the same employer as in screenshots/10_add_posting.png
    "alder": ("Alder Works", "Process Excellence Lead", "Berlin", """
Alder Works builds repair tools for bicycles. We look for a person who makes our customer service faster and simpler.

Your tasks
You lead process improvement and Lean Six Sigma projects from the first analysis to the control plan.
You bring AI adoption into customer service and measure the result.
You coach team leads in continuous improvement and change management.

Your profile
Five years of experience in operational excellence or process improvement.
Lean Six Sigma experience is required.
Very good English. German is a plus.

What we offer
30 days of holiday, hybrid work and a budget for learning."""),
}

LINK = "https://example.org/jobs/alder"

# ---------- Sam's board: ad, stage, date of the application, what Sam noted ----------

BOARD = [
    ("juniper", "new", "", {}),
    ("robin", "new", "", {"snippet": True}),
    ("elm_again", "new", "", {}),
    ("willow", "applied", "2026-12-14", {}),
    ("larch", "applied", "2026-12-10", {"next": "2026-12-22"}),
    ("hazel", "applied", "2026-12-07", {"next": "2026-12-21"}),
    ("rowan", "interview", "2026-12-02", {"next": "2026-12-21", "furthest": 2,
     "note": "The first call went well. They asked how I coach team leads."}),
    ("magpie", "applied", "2026-12-01", {"next": "2026-12-15"}),
    ("puffin", "applied", "2026-11-30", {"next": "2026-12-23"}),
    ("aspen", "interview", "2026-11-24", {"next": "2026-12-22", "furthest": 3,
     "note": "Second talk with the warehouse manager. Bring the returns example."}),
    ("heron", "rejected", "2026-11-09", {"furthest": 3, "note": "They wanted more experience in finance."}),
    ("otter", "withdrawn", "2026-10-29", {"furthest": 2, "note": "The job moved to Lisbon."}),
    ("beech", "rejected", "2026-10-26", {}),
    ("sparrow", "rejected", "2026-10-19", {"furthest": 2}),
    ("thistle", "rejected", "2026-10-12", {}),
]
TRASH = [("moss", "dismissed", "", {})]

# ---------- The daily search: ad, the day on which it appeared ----------

LISTINGS = [
    ("linden", "2026-12-18"), ("poppy", "2026-12-18"), ("quartz", "2026-12-18"), ("harbour", "2026-12-18"),
    ("vale", "2026-12-18"), ("swan", "2026-12-17"), ("maple", "2026-12-16"), ("oak", "2026-12-16"),
    ("fern", "2026-12-15"), ("tern", "2026-12-15"), ("cobalt", "2026-12-14"),
    ("flint", "2026-12-16"), ("hollow", "2026-12-15"), ("mint", "2026-12-14"),
]

BOARDS = {"Demo Berlin board": ["fern", "harbour", "cobalt"], "Demo remote board": ["poppy"]}  # The other ads come from the employers
DOWN = "Brook Media"  # One employer site does not answer, as on some real mornings

# ---------- The GitHub tab of the Portfolio: these projects are real and public ----------

GITHUB = "ayhandemir7-LSSBB"
PROJECTS = [  # Career Desk, Net Worth Tracker and Email Thread Mapper have their texts in frontend/desk.js
    dict(id="desk", name="Career Desk", repo="CareerDesk"),
    dict(id="spreekorb", name="Spreekorb", repo="AI_email_workbench_customer_service", role="Ironhack capstone",
         process="I defined the use case, built the n8n workflows and the app, and wrote the ROI, EU AI Act and GDPR documents. "
                 "The company Spreekorb is invented, and every customer email is synthetic.",
         result="A person approves, edits or rejects each draft. Nothing is sent automatically, and the department report names no agent."),
    dict(id="fix", name="Fix My Process", repo="Fix-My-Process", role="Ironhack project",
         process="I built an n8n agent that researches a process problem and checks it against the tools, the AI policy and the works council "
                 "rules of a company. All internal documents are invented.",
         result="One description becomes two reports: a safe fix for the employee and a checked use case for the AI team."),
    dict(id="canyon", name="AI Content Creator", repo="AI-Content-Creator", role="Ironhack team project",
         process="As a team, we built a tool that drafts marketing copy from a knowledge base with the brand voice, product facts and earlier posts. "
                 "It writes for four channels in four languages.",
         result="A check flags banned phrases and the wrong length. A person asks for changes and approves the final version."),
    dict(id="podcast", name="Science in Plain Words", repo="Doc_to_Podcast", role="Ironhack project",
         process="The app cleans the text of a scientific article, writes three takeaways in everyday words and reads them aloud. "
                 "Its rules keep the strength of each claim and allow no guessed dates.",
         result="It speaks eight languages, in a serious or a funny tone, and finds a new angle on every click."),
    dict(id="silver", name="SilverTrust", repo="project4_silvertrust", role="Ironhack consulting exercise",
         process="As the consultant, I interviewed the client of an invented bank for 45 minutes and played the findings back before I proposed anything. "
                 "The root cause was that nobody owned the marketing and lead data.",
         result="The proposal is a pilot of eight weeks, with a clear line between what AI does and what people decide."),
]

# ---------- What the assistant answers in the demo, for the role at Cedar Works ----------

LETTER = """Dear Cedar Works Hiring Team,

Every return that comes back to the contact centre shows that nobody owned the next step. You are looking for someone who fixes that between customer service and fulfilment rather than asking agents to answer faster. That is the work I do at Paper Kite Supply, where I lead service operations together with support agents, warehouse teams and finance partners.

The closest example is our returns process. Customers waited five days for a decision. I led a Lean Six Sigma review with warehouse and support teams, and we cut the time from five days to two. I had mapped the customer journey from the first request to the final refund before, so I knew the points where a case lost its owner. In the same area I redesigned the customer service handoff so that one agent owns each refund until it closes. Repeat contacts fell by 18% in the first quarter, because the question no longer travels from one desk to the next.

The second proof comes from the control side. I worked with finance to close a $2M control gap by reconciling duplicate refunds against dispatch records. I also coached team leads to run a weekly improvement review on a sample of reopened cases, and I redesigned the customer service training around the most common causes of repeat contacts.

You require Power BI for weekly reporting. I have not used it at work. What comes closest is SQL, which I used to trace repeat contacts to gaps in the knowledge base. I would build your weekly report with the people who read it and learn the tool on that task.

I would welcome the opportunity to discuss how Cedar Works decides today who owns a case once it leaves the first contact.

Sincerely,
Sam Taylor"""
MESSAGE = """Hi [recipient],

I saw the Operational Excellence Lead role at Cedar Works. In my current role I redesigned the customer service handoff so one agent owned each refund until it closed. Repeat contacts fell by 18% in the first quarter.

{question}

Best,
Sam"""
RETURNS = dict(sources=["returns"], text="Continuous improvement across service and fulfilment: led a Lean Six Sigma review of the returns process with "
               "warehouse and support teams, so customers received a decision in two days instead of five.")
OWNER = dict(sources=["handoffs"], text="Clear ownership of repeat contacts: redesigned the customer service handoff so one agent owned each refund "
             "until it closed, which cut repeat contacts by 18% in the first quarter.")
CAUSES = dict(sources=["experience-9", "experience-8"], text="Root cause analysis of repeat contacts: used SQL to trace repeat contacts to gaps in the "
              "knowledge base, and mapped the customer journey from the first request to the final refund as Customer Experience Analyst at Paper Kite Supply.")
COACH = dict(sources=["experience-5", "profile-1"], text="Coaching team leads on improvement: coached team leads to run weekly process improvement "
             "reviews on a sample of reopened cases, and redesigned the customer service training around the most common causes of repeat contacts.")
TRIAL = dict(sources=["trial", "profile-2"], text="Workflow automation tested with people: tested workflow automation on synthetic cases with three "
             "testers before any rollout to the wider team. Review time fell in the trial, and a live test is still pending.")
NOTE = " This answer was prepared for the demo, nothing was sent."

ANSWERED = "demo-cedar"
NOTHING = dict(headline="", summary="", highlights=[], skills=[], letter="", outreach="")
# The words in a comment and the answer to it. The first one that fits counts.
ANSWERS = [
    ("create the cv", dict(
        reply="Both documents are ready. The posting requires Power BI and your evidence does not show it, so the letter names the gap and offers "
              "SQL as the closest proof. Have you used Power BI anywhere?" + NOTE,
        headline="Operational Excellence Lead · Customer Service and Returns · Lean Six Sigma",
        summary="Operations lead in customer service, returns and supplier quality since 2016, most recently as Service Operations Lead at Paper Kite "
                "Supply. Redesigns handoffs together with support agents, warehouse teams and finance, using Lean Six Sigma and root cause analysis to "
                "remove the reason for a repeat contact, with $5M in verified savings.",
        highlights=[RETURNS, OWNER, CAUSES, COACH], letter=LETTER)),
    ("outreach message", dict(
        reply="The message is short and ends with one question." + NOTE,
        outreach=MESSAGE.format(question="Where do cases lose their owner in your team today?"))),
    ("call", dict(
        reply="The message now asks for a short call." + NOTE,
        outreach=MESSAGE.format(question="Would you have time for a short call next week?"))),
    ("shorter", dict(
        reply="The letter is shorter now. I removed the paragraph about controls, because the CV already shows it." + NOTE,
        letter="\n\n".join(part for part in LETTER.split("\n\n") if not part.startswith("The second proof")))),
    ("ai", dict(
        reply="The CV now starts with your automation trial. It says that the cases were synthetic and that a live test is still pending, because "
              "your evidence says so." + NOTE,
        headline="Operational Excellence Lead · Workflow Automation in Customer Service · Lean Six Sigma",
        summary="Operations lead in customer service, returns and supplier quality since 2016, most recently as Service Operations Lead at Paper Kite "
                "Supply. Maps the customer journey from the first request to the final refund, removes gaps together with support agents and warehouse "
                "teams, and tests workflow automation on synthetic cases before a wider rollout, with $5M in verified savings.",
        highlights=[TRIAL, RETURNS, OWNER, CAUSES])),
]
# The note for the caseworker report and the paragraph that belongs to it
REPORT = dict(
    note="Two job fairs in Berlin, a call with a recruiter for logistics, online course on returns software. Next: more customer service teams in January.",
    german="Ich habe zwei Jobmessen in Berlin besucht und mit einer Personalvermittlung für Logistik telefoniert. Außerdem habe ich einen "
           "Onlinekurs zu Retourensoftware gemacht. Im Januar bewerbe ich mich bei weiteren Teams im Kundenservice.",
    english="I went to two job fairs in Berlin and had a call with a recruiter for logistics. I also took an online course on returns software. "
            "In January I will apply to more customer service teams.")
OTHER_COMMENT = ("The demo has no language model, so I can only show prepared answers for Cedar Works: use the buttons, or ask for a shorter letter, "
                 "a short call or more AI projects. In the real app, GPT-6 Luna answers every comment.")
OTHER_ROLE = ("The demo has no language model. My prepared answers belong to the role at Cedar Works. The drafts for this role are real: the app "
              "writes them in your browser with its own rules, from the posting and Sam's evidence.")
