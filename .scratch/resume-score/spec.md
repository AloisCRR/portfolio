# Harvard Resume Spec Corpus — JEV Scorer Rulebook

Purpose: the checkable rule corpus for the PoC scorer. One POST `/v1/systemone` call, the whole
resume as state, section-scoped questions. Every rule below is a row with an id, a verbatim quote
from a source, the source, and a checkability tag.

Scope: **resume only.** Cover letters are explicitly out of scope (see §0.4). Gates, output
formatters, and tests are out of scope for this file.

## 0.1 Sources

| ID | Source | Retrieved |
|---|---|---|
| S1 | Harvard College Guide to Creating a Strong Resume — https://careerservices.fas.harvard.edu/resources/create-a-strong-resume/ | 2026-10-13 |
| S2 | MCS Resume Template (Bullet Points) — https://cdn-careerservices.fas.harvard.edu/wp-content/uploads/sites/161/2025/09/2025-template_bullet.docx | 2026-10-13 |
| S3 | MCS Resume Template (Paragraph Format) — https://cdn-careerservices.fas.harvard.edu/wp-content/uploads/sites/161/2025/09/2025-template_paragraph.docx | 2026-10-13 |
| S4 | MCS Resume Sample — https://cdn-careerservices.fas.harvard.edu/wp-content/uploads/sites/161/2026/07/resume-sample.pdf | 2026-10-13 |
| S5 | MCS Optional Category Examples — https://cdn-careerservices.fas.harvard.edu/wp-content/uploads/sites/161/2026/07/category-sample.pdf | 2026-10-13 |
| S6 | AI for Resumes and Cover Letters — https://careerservices.fas.harvard.edu/ai-resumes-and-cover-letters/ | 2026-10-13 |

S4 and S5 are annotated MCS samples: margin notes in them are rules ("Use different verbs.",
"Be consistent presenting data."); resume body text in them is illustration, quoted only where it
defines a required rendering (e.g. the header line, the fluency parentheses).

## 0.2 Tag vocabulary (exhaustive)

| Tag | Meaning | Enforcement caveat present? |
|---|---|---|
| `machine-scoreable` | Deterministic string/structural check in the resume text. Scored. | No |
| `needs-JD` | Scored, but only against `resumes.target_job_description` (the CMS field the PoC populates). | No |
| `human-judgment` | Not mechanically decidable; report-only, never a penalty. | Yes |
| `contradicted-do-not-enforce` | The corpus contradicts itself; excluded from scoring. | Yes |

Acceptance invariant: only `machine-scoreable` and `needs-JD` rows lack an enforcement caveat.
Every `human-judgment` and `contradicted-do-not-enforce` row carries "Caveat:" text.

Tally: 98 rules — 49 `machine-scoreable`, 11 `needs-JD`, 33 `human-judgment`, 5 `contradicted-do-not-enforce`.

## 0.3 Scoring scale (shared, ≤5 levels, normalized 0–1)

| Level | Score | Meaning |
|---|---|---|
| 5 | 1.00 | Fully satisfied across every applicable entry |
| 4 | 0.75 | Satisfied with one minor deviation |
| 3 | 0.50 | Partially satisfied (≈half of applicable instances) |
| 2 | 0.25 | Attempted but largely failing |
| 1 | 0.00 | Absent or violates the rule outright |

Only `machine-scoreable` and `needs-JD` rules enter the aggregate. `human-judgment` rows may be
reported alongside scores but must not move them; `contradicted-do-not-enforce` rows are never
evaluated at all.

## 0.4 Explicit exclusions (cover letters)

Out of scope, not scored, not represented as rules anywhere in this file:

- S1 "Cover Letter Tips": "Address your letters to a specific person if you can.", "Tailor your
  letters to specific situations or organizations by doing research before writing your letters.",
  "Keep letters concise and factual, no more than a single page. Avoid flowery language.",
  "Give examples that support your skills and qualifications.", "Put yourself in the reader's
  shoes. …", "Don't overuse the pronoun "I".", "Remember that this is a marketing tool. Use plenty
  of action words.", "Have an MCS advisor provide feedback on your letter.", "When converting to a
  .pdf, check that your formatting translates correctly.", "Reference skills or experiences from
  the job description and draw connections to your credentials.", "Ensure your resume and cover
  letter are prepared with the same font type and size."
- S1 "Cover Letter Sample" (entire letter body).
- S6 "Cover Letters:" block: all five bullets and all six cover-letter example prompts
  (SKILL IDENTIFICATION, SKILL SUMMARY, ORGANIZATION RESEARCH, WORDING JOB/EXPERIENCE GAPS,
  REVISION, ROLE PLAY).
- Consequence: the one-page length rule and the "same font/resume-letter consistency" rule exist
  only in the cover-letter corpus and therefore impose **no** length or font constraint on the
  resume (see R74).

---

## 1. Contact

| ID | Rule (verbatim) | Source | Tag | Notes |
|---|---|---|---|---|
| R1 | "Missing email and phone information" | S1 (Top Five Resume Mistakes #2) | `machine-scoreable` | Check: header has an email matching `\S+@\S+\.\S+` and a phone matching `(\+?\d[\d\s().-]{7,})`. |
| R2 | "Always use your @college email account" | S4 | `machine-scoreable` | Check: contact email domain is a Harvard college address (`@college.harvard.edu`, `@fas.harvard.edu`); other domains are flagged advisory, not failed. |
| R3 | "check it frequently, even if you have enabled forwarding" | S4 | `human-judgment` | Caveat: behavioural advice about the candidate's inbox; unobservable in resume text — never scored. |
| R4 | "Home or Campus Street Address • City, State Zip • youremail@college.harvard.edu • phone number" | S2 (identical line in S3) | `machine-scoreable` | Check: header is one line, fields in this order, separated by "•": address, City/State Zip, email, phone. |
| R5 | "Firstname Lastname" | S2 (S3 spells it "FirstName LastName") | `machine-scoreable` | Check: first non-empty line is a personal name (2–4 capitalised tokens); no "Resume"/"CV" title line. |
| R6 | "17 Main Street • Los Angeles, CA 92720 • youremail@college.harvard.edu • (714) 558-9857" | S4 | `machine-scoreable` | Check: canonical rendered form of R4; use as the reference pattern. |
| R7 | "Draft a resume using one of the MCS templates." | S1 | `human-judgment` | Caveat: provenance of a layout is not verifiable from resume text; advisory only. |
| R8 | "Ask quick career-related questions and have an advisor review your resume." | S1 | `human-judgment` | Caveat: process advice external to the document; never scored. |

---

## 2. Experience

| ID | Rule (verbatim) | Source | Tag | Notes |
|---|---|---|---|---|
| R9 | "Beginning with your most recent position, describe your experience, skills, and resulting outcomes in bullet form." | S2 | `machine-scoreable` | Check: entries ordered by end date descending ("Present"/"Current" sorts first) and each entry has ≥1 bullet. |
| R10 | "With your next-most recent position, describe your experience, skills, and resulting outcomes in bullet form." | S2 | `machine-scoreable` | Check: same as R9 for every subsequent entry; a non-descending order fails. |
| R11 | "Begin each line with an action verb and include details that will help the reader understand your accomplishments, skills, knowledge, abilities, or achievements." | S2 (repeated verbatim in S3) | `machine-scoreable` | Check: first token of each bullet ∈ Appendix A global verb set (case-insensitive; inflected forms mapped to lemma). |
| R12 | "Quantify where possible." | S2 (repeated verbatim in S3) | `machine-scoreable` | Check: share of bullets containing a numeral, `%`, `$`, or other count; score by coverage ratio rather than all-or-nothing. |
| R13 | "Do not use personal pronouns" | S2 (repeated verbatim in S3) | `machine-scoreable` | Check: regex for standalone `I, me, my, mine, we, us, our, ours, myself, ourselves` in bullets. |
| R14 | "each line should be a phrase rather than a full sentence" | S2 (repeated verbatim in S3) | `contradicted-do-not-enforce` | Caveat: EXCLUDED — the official MCS sample (S4) renders full, period-terminated sentences ("Examined profitability of foreign market for new fruit drink using analysis of comparable brands."). See Conflict K3. |
| R15 | "describe your experience, skills, and resulting outcomes in paragraph form" | S3 | `machine-scoreable` | Check: an entry body is prose (no leading bullet glyph) while another entry may be bulleted in its own section; the format used must be uniform per R78. |
| R16 | "Avoid the use of articles so descriptions flow more smoothly." | S3 | `human-judgment` | Caveat: article-dropping is a style preference that cuts against S1 "Make it easy to read and follow"; detected only by unreliable heuristics — optional low-weight hint, never a penalty. |
| R17 | "Use different verbs." | S4 (margin note) | `machine-scoreable` | Check: no first-token verb repeats within an entry; report repeats as a fraction of bullets. |
| R18 | "Note that relevant interests and skills can be demonstrated through campus and volunteer activities as well as through previous employment." | S4 (margin note) | `human-judgment` | Caveat: relevance of an activity is semantic; feeds the optional-section check only, never scored directly. |
| R19 | "If you have significant experience in a specialized category, consider using that as your primary "Experience" section." | S5 | `needs-JD` | Check: using the JD, decide whether a specialised heading should lead (see R41); optional. |
| R20 | "Project: Microfabrication of Thin-film Heaters to Simulate Hotspots." | S5 | `machine-scoreable` | Check: research entries may carry a "Project:" line naming the project; presence is a positive signal, absence neutral. |

---

## 3. Education

| ID | Rule (verbatim) | Source | Tag | Notes |
|---|---|---|---|---|
| R21 | "Degree, Concentration. GPA [Note: GPA is Optional] Graduation Date" | S2 | `machine-scoreable` | Check: education entry carries a degree token (A.B./S.B./A.M./S.M./Ph.D.), a concentration, an optional GPA, and a graduation date as "Month Year". |
| R22 | "Relevant Coursework: [Note: Optional. Awards and honors can also be listed here.]" | S2 | `machine-scoreable` | Check: optional "Relevant Coursework" block; when present, its courses are the input to R28. |
| R23 | "Thesis [Note: Optional]" | S2 | `machine-scoreable` | Check: optional thesis field; presence neutral, absence neutral. |
| R24 | "Study abroad coursework in . Month Year – Month Year" | S2 | `machine-scoreable` | Check: study-abroad block matches "Study abroad coursework in <subject>. <Month Year – Month Year>" (the empty subject slot in the template is a fill-in, not a literal). |
| R25 | "[Note: May include GPA, SAT/ACT scores, or academic honors an employer may want to know]" | S2 | `human-judgment` | Caveat: "may include" is optional and employer-dependent — presence is never penalised and absence is never penalised; excluded from weight. |
| R26 | "[May include GPA, SAT scores, or academic honors an employer may want to know]" | S3 | `human-judgment` | Caveat: same as R25 (paragraph-template variant). |
| R27 | "If an employer asks for your SAT/ ACT scores or GPA, include in your Education section." | S4 | `needs-JD` | Check: score only when the ask appears in `resumes.target_job_description`; then require GPA/SAT in the Education section. |
| R28 | "If including coursework, be sure it's relevant to the position to which you're applying." | S4 | `needs-JD` | Check: overlap between the courses listed under R22 and JD keywords. |
| R29 | "When including your Harvard degree, you may also indicate a joint or double concentration, a secondary, and/or a concurrent master's degree." | S1 | `human-judgment` | Caveat: explicitly optional ("may also indicate"); no score contribution either way. |
| R30 | "A.B. in Biomedical Engineering with a joint concentration in Computer Science" (accepted variants: "A.B. in History with a double concentration in Statistics"; "A.B. with a joint (or double) concentration in Government and Computer Science") | S1 | `machine-scoreable` | Check: any one of the three joint/double-concentration phrasings passes; reject unattested orderings. |
| R31 | "A.B./S.M. Computer Science, GPA 3.6" (accepted variants: "A.B./S.M. Computer Science; Concurrent S.M. Computer Science"; "Concurrent Degrees: S.M. Computer Science; A.B. Applied Mathematics") | S1 | `machine-scoreable` | Check: concurrent-degree notation uses "/" or ";" or the "Concurrent Degrees:" label; any one form passes. |

---

## 4. Skills

| ID | Rule (verbatim) | Source | Tag | Notes |
|---|---|---|---|---|
| R32 | "Technical: List computer software and programming languages and your level of fluency" | S2 (repeated verbatim in S3) | `machine-scoreable` | Check: each technical item is followed by a fluency marker (parenthetical level or adjective: fluent/basic/intermediate/advanced/beginner). |
| R33 | "Language: List foreign languages and your level of fluency" | S2 (repeated verbatim in S3) | `machine-scoreable` | Check: each listed language is followed by a fluency marker. |
| R34 | "Laboratory: List scientific / research lab techniques or tools [If Applicable]" | S2 (repeated verbatim in S3) | `machine-scoreable` | Check: optional "Laboratory" cluster; when present its items are techniques/tools. |
| R35 | "Interests: List activities you enjoy that may spark interview conversation" | S2 (repeated verbatim in S3) | `human-judgment` | Caveat: whether an interest can "spark interview conversation" is a reader's judgement; presence never scored. |
| R36 | "Technical: Stata, SQL, R (intermediate), SPSS (beginner)." | S4 | `machine-scoreable` | Check: canonical rendering of R32 — comma-separated items, level in parentheses, mixed levels allowed. |
| R37 | "Programming: C, C++, C#, SQL, R, Perl, Python, MATLAB, JavaScript, OCaml." (with "Operating Systems: Windows, MAC OS, and Linux." and "Web Design: Designed www.abc.com, www.xyz.com") | S5 | `machine-scoreable` | Check: skills are grouped under labelled clusters rather than one unlabelled list. |
| R38 | "explicitly listing your skills" | S6 | `machine-scoreable` | Check: a skills block exists and names concrete tools/languages; adjective-only claims ("strong communication") do not satisfy it. |
| R39 | "using basic formatting" | S6 | `machine-scoreable` | Check: ATS-parseable document — single column, no tables/text boxes/images/headers-footers, plain bullet glyphs. |
| R40 | "including keywords from the job description in context" | S6 | `needs-JD` | Check: JD keyword coverage, requiring at least one keyword embedded inside a bullet sentence (context), not only in a skills list. |

---

## 5. Leadership

| ID | Rule (verbatim) | Source | Tag | Notes |
|---|---|---|---|---|
| R41 | "This section can be formatted similarly to the Experience section, or you can omit descriptions for activities." | S2 (S3 wording: "or you can omit descriptions for activities") | `machine-scoreable` | Check: when a leadership entry has descriptions, the Experience rules (R11–R13, R17) apply to it; entries without descriptions are not penalised. |
| R42 | "If this section is more relevant to the opportunity you are applying for, consider moving this above your Experience section." | S2 (S3: "consider moving above your Experience section") | `needs-JD` | Check: compare leadership content with the JD; flag only when leadership is clearly dominant and still placed after Experience. |
| R43 | "Leadership & Activities" | S2 (S3: "Leadership & Activities") | `machine-scoreable` | Check: optional section; recognised headings are "Leadership & Activities", "Leadership", "Leadership Experience", "Activities". |
| R44 | "You may wish to adopt these categories if relevant to your experience or the opportunity you are applying for." | S5 | `needs-JD` | Check: optional category headings (Public Service Experience, Research Experience, Technical Skills, Performing Arts Experience, Activities) are scored only on JD relevance (see R19). |
| R45 | "Students in creative and performing arts can develop resumes, portfolios, and websites to support their specific job search." | S5 | `human-judgment` | Caveat: portfolios and websites are outside resume scope; never scored. |
| R46 | "MCS advisors can help!" | S5 | `human-judgment` | Caveat: process advice, not a document property; never scored. |

---

## 6. Language / Style

| ID | Rule (verbatim) | Source | Tag | Notes |
|---|---|---|---|---|
| R47 | "Specific rather than general" | S1 | `human-judgment` | Caveat: specificity is a semantic judgement; only a low-confidence LLM signal, never a gate. |
| R48 | "Active rather than passive" | S1 | `machine-scoreable` | Check: operationalised by R11 (first-token action verb) and R56 (passive pattern `was/were/been + past participle`). |
| R49 | "Written to express not impress" | S1 | `human-judgment` | Caveat: tone judgement; not mechanically checkable. |
| R50 | "Articulate rather than "flowery"" | S1 | `human-judgment` | Caveat: style judgement; not mechanically checkable. |
| R51 | "Fact-based (quantify and qualify)" | S1 | `machine-scoreable` | Check: `quantify` is R12; `qualify` is flagged advisory when a bullet carries a number but no scope/context phrase. |
| R52 | "Written for people who / systems that scan quickly" | S1 | `human-judgment` | Caveat: skimmability has no reliable text-level proxy beyond the Formatting rules; never scored directly. |
| R53 | "Spelling and grammar errors" | S1 (Top Five Resume Mistakes #1) | `machine-scoreable` | Check: spellcheck plus heuristic grammar pass; report as a count of flagged tokens. |
| R54 | "Using passive language instead of "action" words" | S1 (Top Five Resume Mistakes #3) | `machine-scoreable` | Check: bullets whose first token is not in the Appendix A verb set, or that match the passive pattern. |
| R55 | "Not well organized, concise, or easy to skim" | S1 (Top Five Resume Mistakes #4) | `human-judgment` | Caveat: organisational quality is partly proxied by §7 but is not itself scoreable; never penalised. |
| R56 | "Not demonstrating results" | S1 (Top Five Resume Mistakes #5) | `human-judgment` | Caveat: presence of an outcome requires semantic reading; R12 quantification is only an imperfect proxy. |
| R57 | "Tailor your resume to the type of position you're seeking." | S1 | `needs-JD` | Check: JD-overlap scoring across sections. Modulating clause "This doesn't mean that all of your experiences must relate directly, but your resume should reflect the types of skills the employer would value." is part of this rule: non-JD-relevant entries are never penalised. |
| R58 | "It should highlight your strongest assets and skills, and differentiate you from other candidates seeking similar positions." | S1 | `human-judgment` | Caveat: differentiation requires comparison to other candidates' resumes, which the scorer does not have; never scored. |
| R59 | "Use personal pronouns (such as I or We)" | S1 (DON'T) | `machine-scoreable` | Check: same pronoun regex as R13, applied to all sections. |
| R60 | "Abbreviate" | S1 (DON'T) | `contradicted-do-not-enforce` | Caveat: EXCLUDED — MCS's own materials use abbreviations throughout ("SAT I: M:780 V:760" and "A.B." in S4; "MAC OS" and "www.abc.com" in S5; "GPA" in S2). See Conflict K1. |
| R61 | "Use a narrative style" | S1 (DON'T) | `contradicted-do-not-enforce` | Caveat: EXCLUDED — MCS also publishes a paragraph-format template that instructs paragraph-form descriptions (R15, S3). See Conflict K2. |
| R62 | "Use slang or colloquialisms" | S1 (DON'T) | `human-judgment` | Caveat: colloquialism detection needs a curated lexicon plus context; flag only high-confidence matches, never gate. |
| R63 | "Include a picture" | S1 (DON'T) | `machine-scoreable` | Check: the resume contains no embedded/raster image. |
| R64 | "Include age or gender" | S1 (DON'T) | `machine-scoreable` | Check: regex for age expressions and gendered markers (`Mr.`, `Ms.`, `Mrs.`, `male`, `female`); report every match. |
| R65 | "List references" | S1 (DON'T) | `machine-scoreable` | Check: no "References" heading, no reference entries; "References available upon request" is a violation. |
| R66 | "Start each line with a date" | S1 (DON'T) | `machine-scoreable` | Check: no bullet or entry line whose first token is a date or month name. |
| R67 | "Be consistent in format and content" | S1 | `machine-scoreable` | Check: section order and field order are the same across entries of a section; date formats are uniform. |
| R68 | "Use consistent spacing, underlining, italics, bold, and capitalization for emphasis" | S1 | `machine-scoreable` | Check: emphasis is applied uniformly (e.g. every organisation name bold, no mixed ALL-CAPS/Title-Case headings). |
| R69 | "Avoid information gaps such as a missing summer" | S1 | `machine-scoreable` | Check: gaps longer than three months between the earliest and latest listed dates; flag each unexplained gap. |
| R70 | "Be sure that your formatting will translate properly if converted to a .pdf" | S1 | `machine-scoreable` | Check: conversion artefacts — broken bullet glyphs, orphaned headings, table-stripped text, mojibake. |
| R71 | "Be consistent presenting data." | S4 (margin note) | `machine-scoreable` | Check: numeric presentation style is uniform across entries. |
| R72 | "Use either numerals or words but not both." | S4 (margin note) | `machine-scoreable` | Check: within a section, numbers are rendered one way ("5" and "five" mixed in the same section fails). |
| R73 | "Resume guidelines can vary from country to country." | S1 | `human-judgment` | Caveat: jurisdiction-dependent; applies only when the target employer is outside the US — never enforced by default. |
| R74 | "A resume is a concise, informative summary of your abilities, education, and experience." | S1 | `human-judgment` | Caveat: no resume page limit exists in this corpus (the one-page rule appears only for cover letters, excluded per §0.4); length is reported, never scored or constrained. |

---

## 7. Formatting

| ID | Rule (verbatim) | Source | Tag | Notes |
|---|---|---|---|---|
| R75 | "List headings (such as Experience) in order of importance" | S1 | `human-judgment` | Caveat: "importance" is role- and candidate-dependent and cannot be resolved mechanically; it also collides with the fixed-slot rule R81 (Conflict K5) — advisory ordering only. |
| R76 | "Within headings, list information in reverse chronological order (most recent first)" | S1 | `machine-scoreable` | Check: parsed date ranges within each section are descending; "Present"/"Current" sorts first. |
| R77 | "Make it easy to read and follow, balancing white space" | S1 | `human-judgment` | Caveat: white space is a rendering property absent from extracted text; never scored. |
| R78 | "Both paragraph and bulleted formats are options, but be consistent with the formatting within your resume." | S5 | `machine-scoreable` | Check: per section, entries are uniformly bulleted or uniformly prose; mixed formats within one section fail. |
| R79 | "Education" | S2 (S3: "Education") | `machine-scoreable` | Check: recognised heading vocabulary — Education, Experience, Leadership & Activities, Skills & Interests (and the optional S5 categories of R44). |
| R80 | "Organization" / "Position Title" / "Month Year – Month Year" | S2 | `machine-scoreable` | Check: entry anatomy is an organisation line with "City, State", then a title line with a "Month Year – Month Year" range. |
| R81 | "For tech (computer science) resumes, include Technical Skills after the Education section." | S5 | `contradicted-do-not-enforce` | Caveat: EXCLUDED — a fixed slot cannot be enforced alongside the importance-ordered rule R75; the two are mutually unsatisfiable for some resumes. See Conflict K5. |

---

## 8. AI / ATS

Context (not a rule, quoted for orientation): "It is no secret that many employers, especially those
which receive a high number of applications, use applicant tracking systems to scan resumes and
cover letters for certain keywords or phrases." (S6)

| ID | Rule (verbatim) | Source | Tag | Notes |
|---|---|---|---|---|
| R82 | "Start with your draft." | S6 | `human-judgment` | Caveat: authoring-process rule, unobservable in the finished resume; never scored. |
| R83 | "Begin with your existing resume or as many details as you can pull together from your past experiences, including the impact you had in the role, relevant numbers, etc." | S6 | `human-judgment` | Caveat: process rule; its only observable shadow is R12 (numbers present), which is scored in its own right. |
| R84 | "Enter this information in the prompt section by section or bullet by bullet for precise insights or adjustments." | S6 | `machine-scoreable` | Check: the scorer issues section-scoped questions over the whole resume as state (one `/v1/systemone` call), never one undifferentiated whole-document prompt. |
| R85 | "Know your audience." / "Tailor your resume to the role you're applying for." | S6 | `needs-JD` | Check: JD-term coverage measured per section. |
| R86 | "Consider what that employer is looking for specifically, in case it differs from more general industry resume guidance." | S6 | `needs-JD` | Check: JD-specific requirements outrank conflicting generic corpus rules — JD-override flag. |
| R87 | "Use generated text as a suggested edit, not as a final product." | S6 | `human-judgment` | Caveat: provenance of text is not detectable from the document; never scored. |
| R88 | "Adjust the language in AI-generated text to fit your needs, and ensure it is an accurate and authentic depiction of your experience and accomplishments." | S6 | `human-judgment` | Caveat: accuracy and authenticity cannot be verified without the candidate's ground truth; report only. |
| R89 | "Carefully consider all suggestions instead of implementing them without thought." | S6 | `human-judgment` | Caveat: process rule; never scored. |
| R90 | "Know your documents. Be able to speak to every line of your resume if asked in an interview." | S6 | `human-judgment` | Caveat: interview readiness lies outside the resume text; never scored. |
| R91 | "Read it aloud to catch repetitions or inaccuracies." | S6 | `machine-scoreable` | Check: repetition detection — repeated first-token verbs (R17) and repeated noun phrases across entries; "inaccuracies" is not checkable and is dropped. |
| R92 | "Optimize your resume for applicant tracking systems." | S6 | `needs-JD` | Check: ATS simulation against the JD — keyword presence plus parseability per R39; headline `needs-JD` rule. |
| R93 | "Resume optimization tools may help you understand the persona you are conveying to employers through your resume." | S6 | `human-judgment` | Caveat: optional external tooling advice; never scored. |
| R94 | "Privacy caution: Don't share personal or proprietary data when using generative AI." | S6 | `contradicted-do-not-enforce` | Caveat: EXCLUDED — S6 itself instructs pasting resume content and full job descriptions into generative AI tools (R84; and, in its cover-letter block, "Insert the full job description in the generative AI tool"). See Conflict K4. |
| R95 | "These documents should authentically represent who you are and what you have to offer." | S6 | `human-judgment` | Caveat: not machine-verifiable; never scored. |
| R96 | "generative AI can be a useful tool in the editing process" | S1 | `human-judgment` | Caveat: policy statement about tool use, not a property of the resume; never scored. |
| R97 | "Generative AI should not be the primary author—not least because its output will likely be very generic." | S1 | `human-judgment` | Caveat: authorship provenance is undetectable; at most a low-weight generic-phrasing heuristic, never a penalty. |
| R98 | "it can help you brainstorm revisions to bullet points, incorporate keywords gleaned from a job description, or otherwise improve what you already have" | S1 | `needs-JD` | Check: the keyword-gleaning clause is realised by R40/R92; the brainstorming clause is process and is not scored. |

---

## 9. Conflicts in the corpus (why five rules are excluded)

| ID | Conflict | Rules involved | Resolution |
|---|---|---|---|
| K1 | The guide bans abbreviations, but MCS's own reference documents are full of them. | R60 vs S4 "SAT I: M:780 V:760", "A.B."; S5 "MAC OS", "www.abc.com"; S2 "GPA" | R60 excluded: enforcing it would mark the official Harvard sample non-compliant. |
| K2 | "Don't use a narrative style", yet MCS publishes a paragraph-format template. | R61 vs R15 (S3 "describe your experience, skills, and resulting outcomes in paragraph form") | R61 excluded: bullet and paragraph formats are explicitly presented as alternatives; format choice is handled by R78 (internal consistency) instead. |
| K3 | "each line should be a phrase rather than a full sentence", yet the official sample writes sentences. | R14 vs S4 bullets ending in full stops ("Examined profitability of foreign market for new fruit drink using analysis of comparable brands.", "Managed focus groups and consumer surveys gathering over 500 data points.") | R14 excluded: sentence-termination is not scored; R11 (action-verb opening) is the enforceable half and is kept. |
| K4 | "Don't share personal or proprietary data when using generative AI", in the same document that tells you to paste your resume and the job description into a generative AI tool. | R94 vs R84 and S6 "Insert the full job description in the generative AI tool" | R94 excluded from scoring: it forbids the PoC's own data flow; surface it to the user as a policy notice, never as a resume defect. |
| K5 | Headings in "order of importance" vs a fixed position for Technical Skills. | R75 vs R81 | R81 excluded; R75 demoted to `human-judgment`: ordering is never penalised. Technical-Skills placement is checked for internal consistency only (R78). |

---

## Appendix A — Action verbs (S1)

### A.1 Category inventory as published

| Published category | Verbs listed (unique per category) |
|---|---|
| LEADERSHIP | 40 |
| COMMUNICATION | 37 |
| RESEARCH | 27 |
| TECHNICAL | 20 |
| TEACHING | 22 |
| QUANTITATIVE | 18 |
| CREATIVE | 27 |
| HELPING | 22 |
| ORGANIZATIONAL | 47 |
| **Category slots** | **260** |

### A.2 Cross-category duplicates (25 verbs, 33 duplicate memberships)

These verbs cannot indicate a category. Category-matching by verb is therefore **unsound** and the
scorer must never infer a section or a skill category from which verb a bullet starts with. The
verb list is usable only as a single flat membership test (A.3), and only for the R11/R48/R54
"begins with an action verb" checks.

| Verb | Categories | # |
|---|---|---|
| Developed | LEADERSHIP, COMMUNICATION, TEACHING, QUANTITATIVE, CREATIVE | 5 |
| Clarified | RESEARCH, TEACHING, HELPING | 3 |
| Directed | LEADERSHIP, COMMUNICATION, CREATIVE | 3 |
| Evaluated | LEADERSHIP, RESEARCH, TEACHING | 3 |
| Organized | LEADERSHIP, RESEARCH, ORGANIZATIONAL | 3 |
| Planned | LEADERSHIP, QUANTITATIVE, CREATIVE | 3 |
| Administered | LEADERSHIP, QUANTITATIVE | 2 |
| Analyzed | LEADERSHIP, QUANTITATIVE | 2 |
| Arranged | COMMUNICATION, ORGANIZATIONAL | 2 |
| Calculated | TECHNICAL, QUANTITATIVE | 2 |
| Coached | TEACHING, HELPING | 2 |
| Collected | RESEARCH, ORGANIZATIONAL | 2 |
| Computed | TECHNICAL, QUANTITATIVE | 2 |
| Coordinated | LEADERSHIP, TEACHING | 2 |
| Designed | TECHNICAL, CREATIVE | 2 |
| Diagnosed | RESEARCH, HELPING | 2 |
| Executed | LEADERSHIP, ORGANIZATIONAL | 2 |
| Facilitated | TEACHING, HELPING | 2 |
| Guided | TEACHING, HELPING | 2 |
| Inspected | RESEARCH, ORGANIZATIONAL | 2 |
| Interpreted | COMMUNICATION, RESEARCH | 2 |
| Operated | TECHNICAL, ORGANIZATIONAL | 2 |
| Persuaded | COMMUNICATION, TEACHING | 2 |
| Reviewed | LEADERSHIP, RESEARCH | 2 |
| Systematized | RESEARCH, ORGANIZATIONAL | 2 |

### A.3 Deduped global verb set (227 unique — the membership test)

Trailing `[n]` marks a verb published in `n` categories (see A.2). "Set Goals" is the only
multi-word entry and must be matched as a phrase.

```
Accelerated, Accomplished, Achieved, Acted, Adapted, Added, Addressed, Administered [2], Advised,
Allocated, Analyzed [2], Appraised, Approved, Arbitrated, Arranged [2], Assembled, Assessed, Assigned,
Assisted, Attained, Audited, Authored, Balanced, Broadened, Budgeted, Built, Calculated [2], Cataloged,
Centralized, Chaired, Changed, Clarified [3], Classified, Coached [2], Collaborated, Collected [2],
Communicated, Compiled, Completed, Composed, Computed [2], Conceived, Conceptualized, Concluded,
Conducted, Consolidated, Constructed, Contracted, Controlled, Convinced, Coordinated [2], Corresponded,
Counseled, Created, Critiqued, Customized, Defined, Delegated, Delivered, Demonstrated, Demystified,
Derived, Designed [2], Determined, Developed [5], Devised, Diagnosed [2], Directed [3], Discovered,
Dispatched, Documented, Drafted, Earned, Edited, Educated, Enabled, Encouraged, Energized, Engineered,
Enhanced, Enlisted, Established, Evaluated [3], Examined, Executed [2], Expanded, Expedited, Explained,
Extracted, Fabricated, Facilitated [2], Familiarized, Fashioned, Forecasted, Formed, Formulated,
Founded, Gained, Gathered, Generated, Guided [2], Handled, Headed, Identified, Illustrated, Impacted,
Implemented, Improved, Increased, Influenced, Informed, Initiated, Inspected [2], Installed,
Instituted, Instructed, Integrated, Interpreted [2], Interviewed, Introduced, Invented, Investigated,
Launched, Lectured, Led, Liaised, Maintained, Managed, Marketed, Mastered, Maximized, Mediated,
Minimized, Modeled, Moderated, Monitored, Motivated, Negotiated, Operated [2], Optimized, Orchestrated,
Organized [3], Originated, Overhauled, Oversaw, Participated, Performed, Persuaded [2], Planned [3],
Predicted, Prepared, Presented, Prioritized, Processed, Produced, Programmed, Projected, Promoted,
Proposed, Proved, Provided, Publicized, Published, Purchased, Recommended, Reconciled, Recorded,
Recruited, Redesigned, Reduced, Referred, Regulated, Rehabilitated, Reinforced, Remodeled, Reorganized,
Repaired, Reported, Represented, Researched, Resolved, Retrieved, Reviewed [2], Revised, Revitalized,
Rewrote, Scheduled, Screened, Selected, Served, Set Goals, Shaped, Simplified, Sold, Solved,
Spearheaded, Specified, Spoke, Standardized, Steered, Stimulated, Streamlined, Strengthened,
Structured, Studied, Suggested, Summarized, Supervised, Supported, Surpassed, Surveyed, Synthesized,
Systematized [2], Tabulated, Taught, Tested, Trained, Translated, Unified, Updated, Upgraded, Utilized,
Validated, Verbalized, Verified, Visualized, Wrote
```
