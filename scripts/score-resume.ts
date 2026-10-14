/**
 * JEV resume scorer — Harvard resume corpus PoC.
 *
 * Flow: fetch the live resume from Directus (`fetchResumeByPurpose` + `toJSONResume`), send the whole
 * resume as System One `state` together with one `score` question per machine-scoreable / needs-JD
 * corpus rule, then print one block per rule.
 *
 * Corpus: `.scratch/resume-score/spec.md` (retrieved 2026-10-13) — 49 `machine-scoreable` + 11
 * `needs-JD` rules, transcribed verbatim in `RULES` below; spec §0.3 supplies the shared 5-level
 * rubric. `human-judgment` and `contradicted-do-not-enforce` rules never enter the request.
 * `needs-JD` questions are sent only when the resume carries a target job description.
 *
 * Run:  pnpm score:resume [-- --json] [--purpose <purpose>]
 * Env:  TYPESAFE_API_KEY (required to score), DIRECTUS_URL / DIRECTUS_TOKEN (read from .env).
 * Exit: 1 when no resume exists for the purpose or the Directus fetch failed; every other outcome
 *       (including a failed System One call, reported on stderr) exits 0 since the fetch itself
 *       succeeded.
 */

import { existsSync } from "node:fs";
import { registerHooks } from "node:module";
import type { JSONResume } from "../src/lib/resume";
import type { Resume } from "../src/types/directus";

const MODEL = "jev-latest";
const ENDPOINT = "https://api.typesafe.ai/v1/systemone";
const CONFIDENCE_FLOOR = 0.5;
const decoder = new TextDecoder();

// The app's data layer targets Vite (`import.meta.env`, extension-less relative imports), so the
// script has to stand in for it before those modules are evaluated: load `.env` into `process.env`
// and let the load hook below resolve `import.meta.env` to `process.env` inside `src/lib`.
const envFile = new URL("../.env", import.meta.url);
if (existsSync(envFile)) process.loadEnvFile(envFile);

registerHooks({
	resolve(specifier, context, nextResolve) {
		try {
			return nextResolve(specifier, context);
		} catch (error) {
			if (!specifier.startsWith(".") || specifier.endsWith(".ts")) throw error;
			return nextResolve(`${specifier}.ts`, context);
		}
	},
	load(url, context, nextLoad) {
		const loaded = nextLoad(url, context);
		if (!url.includes("/src/lib/") || loaded.source === undefined) return loaded;
		const source = typeof loaded.source === "string" ? loaded.source : decoder.decode(loaded.source);
		if (!source.includes("import.meta.env")) return loaded;
		return { ...loaded, source: source.replaceAll("import.meta.env", "process.env") };
	},
});

// Dynamic because the hooks above must be registered before this module graph is loaded.
const { RESUME_PURPOSE, fetchResumeByPurpose, toJSONResume } = await import("../src/lib/resume.ts");

type RuleTag = "machine-scoreable" | "needs-JD";

interface Rule {
	id: string;
	section: string;
	tag: RuleTag;
	source: string;
	rule: string;
	check: string;
}

/** Verbatim from spec.md §1–§8: every rule tagged `machine-scoreable` or `needs-JD`. */
const RULES: Rule[] = [
	{"id": "R1", "section": "Contact", "tag": "machine-scoreable", "source": "S1 (Top Five Resume Mistakes #2)", "rule": "Missing email and phone information", "check": "header has an email matching `\\S+@\\S+\\.\\S+` and a phone matching `(\\+?\\d[\\d\\s().-]{7,})`."},
	{"id": "R2", "section": "Contact", "tag": "machine-scoreable", "source": "S4", "rule": "Always use your @college email account", "check": "contact email domain is a Harvard college address (`@college.harvard.edu`, `@fas.harvard.edu`); other domains are flagged advisory, not failed."},
	{"id": "R4", "section": "Contact", "tag": "machine-scoreable", "source": "S2 (identical line in S3)", "rule": "Home or Campus Street Address • City, State Zip • youremail@college.harvard.edu • phone number", "check": "header is one line, fields in this order, separated by \"•\": address, City/State Zip, email, phone."},
	{"id": "R5", "section": "Contact", "tag": "machine-scoreable", "source": "S2 (S3 spells it \"FirstName LastName\")", "rule": "Firstname Lastname", "check": "first non-empty line is a personal name (2–4 capitalised tokens); no \"Resume\"/\"CV\" title line."},
	{"id": "R6", "section": "Contact", "tag": "machine-scoreable", "source": "S4", "rule": "17 Main Street • Los Angeles, CA 92720 • youremail@college.harvard.edu • (714) 558-9857", "check": "canonical rendered form of R4; use as the reference pattern."},
	{"id": "R9", "section": "Experience", "tag": "machine-scoreable", "source": "S2", "rule": "Beginning with your most recent position, describe your experience, skills, and resulting outcomes in bullet form.", "check": "entries ordered by end date descending (\"Present\"/\"Current\" sorts first) and each entry has ≥1 bullet."},
	{"id": "R10", "section": "Experience", "tag": "machine-scoreable", "source": "S2", "rule": "With your next-most recent position, describe your experience, skills, and resulting outcomes in bullet form.", "check": "same as R9 for every subsequent entry; a non-descending order fails."},
	{"id": "R11", "section": "Experience", "tag": "machine-scoreable", "source": "S2 (repeated verbatim in S3)", "rule": "Begin each line with an action verb and include details that will help the reader understand your accomplishments, skills, knowledge, abilities, or achievements.", "check": "first token of each bullet ∈ Appendix A global verb set (case-insensitive; inflected forms mapped to lemma)."},
	{"id": "R12", "section": "Experience", "tag": "machine-scoreable", "source": "S2 (repeated verbatim in S3)", "rule": "Quantify where possible.", "check": "share of bullets containing a numeral, `%`, `$`, or other count; score by coverage ratio rather than all-or-nothing."},
	{"id": "R13", "section": "Experience", "tag": "machine-scoreable", "source": "S2 (repeated verbatim in S3)", "rule": "Do not use personal pronouns", "check": "regex for standalone `I, me, my, mine, we, us, our, ours, myself, ourselves` in bullets."},
	{"id": "R15", "section": "Experience", "tag": "machine-scoreable", "source": "S3", "rule": "describe your experience, skills, and resulting outcomes in paragraph form", "check": "an entry body is prose (no leading bullet glyph) while another entry may be bulleted in its own section; the format used must be uniform per R78."},
	{"id": "R17", "section": "Experience", "tag": "machine-scoreable", "source": "S4 (margin note)", "rule": "Use different verbs.", "check": "no first-token verb repeats within an entry; report repeats as a fraction of bullets."},
	{"id": "R19", "section": "Experience", "tag": "needs-JD", "source": "S5", "rule": "If you have significant experience in a specialized category, consider using that as your primary \"Experience\" section.", "check": "using the JD, decide whether a specialised heading should lead (see R41); optional."},
	{"id": "R20", "section": "Experience", "tag": "machine-scoreable", "source": "S5", "rule": "Project: Microfabrication of Thin-film Heaters to Simulate Hotspots.", "check": "research entries may carry a \"Project:\" line naming the project; presence is a positive signal, absence neutral."},
	{"id": "R21", "section": "Education", "tag": "machine-scoreable", "source": "S2", "rule": "Degree, Concentration. GPA [Note: GPA is Optional] Graduation Date", "check": "education entry carries a degree token (A.B./S.B./A.M./S.M./Ph.D.), a concentration, an optional GPA, and a graduation date as \"Month Year\"."},
	{"id": "R22", "section": "Education", "tag": "machine-scoreable", "source": "S2", "rule": "Relevant Coursework: [Note: Optional. Awards and honors can also be listed here.]", "check": "optional \"Relevant Coursework\" block; when present, its courses are the input to R28."},
	{"id": "R23", "section": "Education", "tag": "machine-scoreable", "source": "S2", "rule": "Thesis [Note: Optional]", "check": "optional thesis field; presence neutral, absence neutral."},
	{"id": "R24", "section": "Education", "tag": "machine-scoreable", "source": "S2", "rule": "Study abroad coursework in . Month Year – Month Year", "check": "study-abroad block matches \"Study abroad coursework in <subject>. <Month Year – Month Year>\" (the empty subject slot in the template is a fill-in, not a literal)."},
	{"id": "R27", "section": "Education", "tag": "needs-JD", "source": "S4", "rule": "If an employer asks for your SAT/ ACT scores or GPA, include in your Education section.", "check": "score only when the ask appears in `resumes.target_job_description`; then require GPA/SAT in the Education section."},
	{"id": "R28", "section": "Education", "tag": "needs-JD", "source": "S4", "rule": "If including coursework, be sure it's relevant to the position to which you're applying.", "check": "overlap between the courses listed under R22 and JD keywords."},
	{"id": "R30", "section": "Education", "tag": "machine-scoreable", "source": "S1", "rule": "\"A.B. in Biomedical Engineering with a joint concentration in Computer Science\" (accepted variants: \"A.B. in History with a double concentration in Statistics\"; \"A.B. with a joint (or double) concentration in Government and Computer Science\")", "check": "any one of the three joint/double-concentration phrasings passes; reject unattested orderings."},
	{"id": "R31", "section": "Education", "tag": "machine-scoreable", "source": "S1", "rule": "\"A.B./S.M. Computer Science, GPA 3.6\" (accepted variants: \"A.B./S.M. Computer Science; Concurrent S.M. Computer Science\"; \"Concurrent Degrees: S.M. Computer Science; A.B. Applied Mathematics\")", "check": "concurrent-degree notation uses \"/\" or \";\" or the \"Concurrent Degrees:\" label; any one form passes."},
	{"id": "R32", "section": "Skills", "tag": "machine-scoreable", "source": "S2 (repeated verbatim in S3)", "rule": "Technical: List computer software and programming languages and your level of fluency", "check": "each technical item is followed by a fluency marker (parenthetical level or adjective: fluent/basic/intermediate/advanced/beginner)."},
	{"id": "R33", "section": "Skills", "tag": "machine-scoreable", "source": "S2 (repeated verbatim in S3)", "rule": "Language: List foreign languages and your level of fluency", "check": "each listed language is followed by a fluency marker."},
	{"id": "R34", "section": "Skills", "tag": "machine-scoreable", "source": "S2 (repeated verbatim in S3)", "rule": "Laboratory: List scientific / research lab techniques or tools [If Applicable]", "check": "optional \"Laboratory\" cluster; when present its items are techniques/tools."},
	{"id": "R36", "section": "Skills", "tag": "machine-scoreable", "source": "S4", "rule": "Technical: Stata, SQL, R (intermediate), SPSS (beginner).", "check": "canonical rendering of R32 — comma-separated items, level in parentheses, mixed levels allowed."},
	{"id": "R37", "section": "Skills", "tag": "machine-scoreable", "source": "S5", "rule": "\"Programming: C, C++, C#, SQL, R, Perl, Python, MATLAB, JavaScript, OCaml.\" (with \"Operating Systems: Windows, MAC OS, and Linux.\" and \"Web Design: Designed www.abc.com, www.xyz.com\")", "check": "skills are grouped under labelled clusters rather than one unlabelled list."},
	{"id": "R38", "section": "Skills", "tag": "machine-scoreable", "source": "S6", "rule": "explicitly listing your skills", "check": "a skills block exists and names concrete tools/languages; adjective-only claims (\"strong communication\") do not satisfy it."},
	{"id": "R39", "section": "Skills", "tag": "machine-scoreable", "source": "S6", "rule": "using basic formatting", "check": "ATS-parseable document — single column, no tables/text boxes/images/headers-footers, plain bullet glyphs."},
	{"id": "R40", "section": "Skills", "tag": "needs-JD", "source": "S6", "rule": "including keywords from the job description in context", "check": "JD keyword coverage, requiring at least one keyword embedded inside a bullet sentence (context), not only in a skills list."},
	{"id": "R41", "section": "Leadership", "tag": "machine-scoreable", "source": "S2 (S3 wording: \"or you can omit descriptions for activities\")", "rule": "This section can be formatted similarly to the Experience section, or you can omit descriptions for activities.", "check": "when a leadership entry has descriptions, the Experience rules (R11–R13, R17) apply to it; entries without descriptions are not penalised."},
	{"id": "R42", "section": "Leadership", "tag": "needs-JD", "source": "S2 (S3: \"consider moving above your Experience section\")", "rule": "If this section is more relevant to the opportunity you are applying for, consider moving this above your Experience section.", "check": "compare leadership content with the JD; flag only when leadership is clearly dominant and still placed after Experience."},
	{"id": "R43", "section": "Leadership", "tag": "machine-scoreable", "source": "S2 (S3: \"Leadership & Activities\")", "rule": "Leadership & Activities", "check": "optional section; recognised headings are \"Leadership & Activities\", \"Leadership\", \"Leadership Experience\", \"Activities\"."},
	{"id": "R44", "section": "Leadership", "tag": "needs-JD", "source": "S5", "rule": "You may wish to adopt these categories if relevant to your experience or the opportunity you are applying for.", "check": "optional category headings (Public Service Experience, Research Experience, Technical Skills, Performing Arts Experience, Activities) are scored only on JD relevance (see R19)."},
	{"id": "R48", "section": "Language / Style", "tag": "machine-scoreable", "source": "S1", "rule": "Active rather than passive", "check": "operationalised by R11 (first-token action verb) and R56 (passive pattern `was/were/been + past participle`)."},
	{"id": "R51", "section": "Language / Style", "tag": "machine-scoreable", "source": "S1", "rule": "Fact-based (quantify and qualify)", "check": "`quantify` is R12; `qualify` is flagged advisory when a bullet carries a number but no scope/context phrase."},
	{"id": "R53", "section": "Language / Style", "tag": "machine-scoreable", "source": "S1 (Top Five Resume Mistakes #1)", "rule": "Spelling and grammar errors", "check": "spellcheck plus heuristic grammar pass; report as a count of flagged tokens."},
	{"id": "R54", "section": "Language / Style", "tag": "machine-scoreable", "source": "S1 (Top Five Resume Mistakes #3)", "rule": "Using passive language instead of \"action\" words", "check": "bullets whose first token is not in the Appendix A verb set, or that match the passive pattern."},
	{"id": "R57", "section": "Language / Style", "tag": "needs-JD", "source": "S1", "rule": "Tailor your resume to the type of position you're seeking.", "check": "JD-overlap scoring across sections. Modulating clause \"This doesn't mean that all of your experiences must relate directly, but your resume should reflect the types of skills the employer would value.\" is part of this rule: non-JD-relevant entries are never penalised."},
	{"id": "R59", "section": "Language / Style", "tag": "machine-scoreable", "source": "S1 (DON'T)", "rule": "Use personal pronouns (such as I or We)", "check": "same pronoun regex as R13, applied to all sections."},
	{"id": "R63", "section": "Language / Style", "tag": "machine-scoreable", "source": "S1 (DON'T)", "rule": "Include a picture", "check": "the resume contains no embedded/raster image."},
	{"id": "R64", "section": "Language / Style", "tag": "machine-scoreable", "source": "S1 (DON'T)", "rule": "Include age or gender", "check": "regex for age expressions and gendered markers (`Mr.`, `Ms.`, `Mrs.`, `male`, `female`); report every match."},
	{"id": "R65", "section": "Language / Style", "tag": "machine-scoreable", "source": "S1 (DON'T)", "rule": "List references", "check": "no \"References\" heading, no reference entries; \"References available upon request\" is a violation."},
	{"id": "R66", "section": "Language / Style", "tag": "machine-scoreable", "source": "S1 (DON'T)", "rule": "Start each line with a date", "check": "no bullet or entry line whose first token is a date or month name."},
	{"id": "R67", "section": "Language / Style", "tag": "machine-scoreable", "source": "S1", "rule": "Be consistent in format and content", "check": "section order and field order are the same across entries of a section; date formats are uniform."},
	{"id": "R68", "section": "Language / Style", "tag": "machine-scoreable", "source": "S1", "rule": "Use consistent spacing, underlining, italics, bold, and capitalization for emphasis", "check": "emphasis is applied uniformly (e.g. every organisation name bold, no mixed ALL-CAPS/Title-Case headings)."},
	{"id": "R69", "section": "Language / Style", "tag": "machine-scoreable", "source": "S1", "rule": "Avoid information gaps such as a missing summer", "check": "gaps longer than three months between the earliest and latest listed dates; flag each unexplained gap."},
	{"id": "R70", "section": "Language / Style", "tag": "machine-scoreable", "source": "S1", "rule": "Be sure that your formatting will translate properly if converted to a .pdf", "check": "conversion artefacts — broken bullet glyphs, orphaned headings, table-stripped text, mojibake."},
	{"id": "R71", "section": "Language / Style", "tag": "machine-scoreable", "source": "S4 (margin note)", "rule": "Be consistent presenting data.", "check": "numeric presentation style is uniform across entries."},
	{"id": "R72", "section": "Language / Style", "tag": "machine-scoreable", "source": "S4 (margin note)", "rule": "Use either numerals or words but not both.", "check": "within a section, numbers are rendered one way (\"5\" and \"five\" mixed in the same section fails)."},
	{"id": "R76", "section": "Formatting", "tag": "machine-scoreable", "source": "S1", "rule": "Within headings, list information in reverse chronological order (most recent first)", "check": "parsed date ranges within each section are descending; \"Present\"/\"Current\" sorts first."},
	{"id": "R78", "section": "Formatting", "tag": "machine-scoreable", "source": "S5", "rule": "Both paragraph and bulleted formats are options, but be consistent with the formatting within your resume.", "check": "per section, entries are uniformly bulleted or uniformly prose; mixed formats within one section fail."},
	{"id": "R79", "section": "Formatting", "tag": "machine-scoreable", "source": "S2 (S3: \"Education\")", "rule": "Education", "check": "recognised heading vocabulary — Education, Experience, Leadership & Activities, Skills & Interests (and the optional S5 categories of R44)."},
	{"id": "R80", "section": "Formatting", "tag": "machine-scoreable", "source": "S2", "rule": "\"Organization\" / \"Position Title\" / \"Month Year – Month Year\"", "check": "entry anatomy is an organisation line with \"City, State\", then a title line with a \"Month Year – Month Year\" range."},
	{"id": "R84", "section": "AI / ATS", "tag": "machine-scoreable", "source": "S6", "rule": "Enter this information in the prompt section by section or bullet by bullet for precise insights or adjustments.", "check": "the scorer issues section-scoped questions over the whole resume as state (one `/v1/systemone` call), never one undifferentiated whole-document prompt."},
	{"id": "R85", "section": "AI / ATS", "tag": "needs-JD", "source": "S6", "rule": "\"Know your audience.\" / \"Tailor your resume to the role you're applying for.\"", "check": "JD-term coverage measured per section."},
	{"id": "R86", "section": "AI / ATS", "tag": "needs-JD", "source": "S6", "rule": "Consider what that employer is looking for specifically, in case it differs from more general industry resume guidance.", "check": "JD-specific requirements outrank conflicting generic corpus rules — JD-override flag."},
	{"id": "R91", "section": "AI / ATS", "tag": "machine-scoreable", "source": "S6", "rule": "Read it aloud to catch repetitions or inaccuracies.", "check": "repetition detection — repeated first-token verbs (R17) and repeated noun phrases across entries; \"inaccuracies\" is not checkable and is dropped."},
	{"id": "R92", "section": "AI / ATS", "tag": "needs-JD", "source": "S6", "rule": "Optimize your resume for applicant tracking systems.", "check": "ATS simulation against the JD — keyword presence plus parseability per R39; headline `needs-JD` rule."},
	{"id": "R98", "section": "AI / ATS", "tag": "needs-JD", "source": "S1", "rule": "it can help you brainstorm revisions to bullet points, incorporate keywords gleaned from a job description, or otherwise improve what you already have", "check": "the keyword-gleaning clause is realised by R40/R92; the brainstorming clause is process and is not scored."},
];

interface RubricLevel {
	score: number;
	meaning: string;
}

/** spec.md §0.3, lowest level first: the API's positional level index / (levels - 1) is the score. */
const RUBRIC: RubricLevel[] = [
	{ score: 0, meaning: "absent or violates the rule outright" },
	{ score: 0.25, meaning: "attempted but largely failing" },
	{ score: 0.5, meaning: "partially satisfied, about half of the applicable instances" },
	{ score: 0.75, meaning: "satisfied with one minor deviation" },
	{ score: 1, meaning: "fully satisfied across every applicable entry" },
];

interface RoleJobDescription {
	role: string;
	company: string;
	jobDescription: string;
}

interface ScoreState {
	corpus: string;
	resume: JSONResume;
	targetJobDescription: string | null;
	roleJobDescriptions: RoleJobDescription[];
}

interface ScoreQuestion {
	type: "score";
	instructions: string;
	criteria: string[];
}

interface ScoreBatch {
	model: string;
	answers: Record<string, unknown>;
	usage: { input_tokens: number; output_tokens: number } | null;
}

type CriterionStatus = "scored" | "skipped" | "unavailable";

interface CriterionResult {
	id: string;
	section: string;
	tag: RuleTag;
	rule: string;
	status: CriterionStatus;
	score: number | null;
	level: number | null;
	confidence: number | null;
	lowConfidence: boolean;
	probabilities: Record<string, number> | null;
	note: string | null;
}

function buildState(resume: JSONResume): ScoreState {
	const targetJobDescription = (resume.targetJobDescription ?? "").trim();
	return {
		corpus: `Harvard College / MCS resume corpus, retrieved 2026-10-13 (${RULES.length} scored rules).`,
		resume,
		targetJobDescription: targetJobDescription === "" ? null : targetJobDescription,
		roleJobDescriptions: resume.work.flatMap((work) => {
			const description = (work.jobDescription ?? "").trim();
			return description === "" ? [] : [{ role: work.position, company: work.name, jobDescription: description }];
		}),
	};
}

function buildQuestion(rule: Rule): ScoreQuestion {
	const scope =
		rule.tag === "needs-JD"
			? "Score the resume in state.resume against the job description in state.targetJobDescription; state.roleJobDescriptions is supporting context. Judge only how well the resume fits that role."
			: "Score the resume in state.resume only; the job descriptions in state are not relevant to this rule.";
	return {
		type: "score",
		instructions: [
			`Corpus rule ${rule.id} — ${rule.section} (${rule.source}): ${rule.rule}`,
			`Check: ${rule.check}`,
			scope,
			"Choose the criterion level matching how many applicable instances satisfy the rule; a rule with no applicable instance is absent, not violated.",
		].join("\n"),
		criteria: RUBRIC.map(({ score, meaning }) => `${score.toFixed(2)} — ${meaning}: ${rule.check}`),
	};
}

function readNumber(value: unknown): number | null {
	return typeof value === "number" && Number.isFinite(value) ? value : null;
}

/** Reads the documented System One response (api.typesafe.ai OpenAPI 0.2.0), field by field. */
function readScoreBatch(payload: unknown): ScoreBatch | null {
	if (typeof payload !== "object" || payload === null || !("answers" in payload)) return null;
	if (typeof payload.answers !== "object" || payload.answers === null) return null;
	// Documented contract: `answers` is keyed by question name, validated per answer on read.
	const answers = payload.answers as Record<string, unknown>;
	const rawUsage = "usage" in payload && typeof payload.usage === "object" && payload.usage !== null ? (payload.usage as Record<string, unknown>) : null;
	return {
		model: "model" in payload && typeof payload.model === "string" ? payload.model : MODEL,
		answers,
		usage:
			rawUsage === null
				? null
				: { input_tokens: readNumber(rawUsage.input_tokens) ?? 0, output_tokens: readNumber(rawUsage.output_tokens) ?? 0 },
	};
}

interface ParsedScoreAnswer {
	level: number | null;
	confidence: number | null;
	probabilities: Record<string, number> | null;
}

function readScoreAnswer(value: unknown): ParsedScoreAnswer | null {
	if (typeof value !== "object" || value === null) return null;
	const level = "score" in value ? readNumber(value.score) : null;
	const confidence = "confidence" in value ? readNumber(value.confidence) : null;

	let probabilities: Record<string, number> | null = null;
	if ("probabilities" in value && typeof value.probabilities === "object" && value.probabilities !== null) {
		// Documented contract: `probabilities` maps level index (as a string) to a 0–1 weight.
		const raw = value.probabilities as Record<string, unknown>;
		const parsed: Record<string, number> = {};
		for (const [index, probability] of Object.entries(raw)) {
			const weight = readNumber(probability);
			if (weight !== null) parsed[index] = weight;
		}
		if (Object.keys(parsed).length > 0) probabilities = parsed;
	}

	if (level === null && probabilities === null) return null;
	return { level, confidence, probabilities };
}

/** Σ levelᵢ · P(levelᵢ) / Σ P(levelᵢ) over the rubric levels; null unless ≥1 valid key carries weight. */
function expectedLevel(probabilities: Record<string, number> | null, levelCount: number): number | null {
	if (probabilities === null) return null;
	let weighted = 0;
	let weight = 0;
	for (const [level, probability] of Object.entries(probabilities)) {
		const index = Number(level);
		if (Number.isInteger(index) && index >= 0 && index < levelCount) {
			weighted += index * probability;
			weight += probability;
		}
	}
	if (weight <= 0) return null;
	return weighted / weight;
}

function normalizeLevel(level: number, levelCount: number): number {
	return Math.min(1, Math.max(0, level / (levelCount - 1)));
}

async function requestScores(state: ScoreState, rules: Rule[], apiKey: string): Promise<ScoreBatch> {
	const questions: Record<string, ScoreQuestion> = {};
	for (const rule of rules) questions[rule.id] = buildQuestion(rule);

	const response = await fetch(ENDPOINT, {
		method: "POST",
		headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
		body: JSON.stringify({ model: MODEL, state, questions }),
	});
	if (!response.ok) {
		const detail = (await response.text()).replace(/\s+/g, " ").trim().slice(0, 300);
		throw new Error(`System One responded ${response.status}${detail === "" ? "" : `: ${detail}`}`);
	}

	const batch = readScoreBatch(await response.json());
	if (batch === null) throw new Error("System One response carried no answers object");
	return batch;
}

function collect(answers: Record<string, unknown> | null, failure: string | null, state: ScoreState): CriterionResult[] {
	return RULES.map((rule) => {
		const base = { id: rule.id, section: rule.section, tag: rule.tag, rule: rule.rule };
		const empty = { score: null, level: null, confidence: null, lowConfidence: false, probabilities: null };

		if (rule.tag === "needs-JD" && state.targetJobDescription === null) {
			return { ...base, ...empty, status: "skipped" as const, note: "no target JD" };
		}
		if (answers === null) {
			return { ...base, ...empty, status: "unavailable" as const, note: failure ?? "scoring did not run" };
		}

		const answer = readScoreAnswer(answers[rule.id]);
		if (answer === null) {
			return { ...base, ...empty, status: "unavailable" as const, note: `no score answer for ${rule.id}` };
		}
		const level = answer.level ?? expectedLevel(answer.probabilities, RUBRIC.length);
		if (level === null) {
			return { ...base, ...empty, status: "unavailable" as const, note: `answer for ${rule.id} carried no score` };
		}
		return {
			...base,
			status: "scored",
			score: Math.round(normalizeLevel(level, RUBRIC.length) * 100) / 100,
			level: Math.round(level * 100) / 100,
			confidence: answer.confidence,
			lowConfidence: answer.confidence !== null && answer.confidence < CONFIDENCE_FLOOR,
			probabilities: answer.probabilities,
			note: null,
		};
	});
}

function renderBlocks(results: CriterionResult[]): string {
	const lines: string[] = [];
	let section: string | null = null;
	for (const result of results) {
		if (result.section !== section) {
			section = result.section;
			lines.push(`## ${section}`);
		}
		lines.push(`${result.id}: ${result.rule}`, scoreLine(result), "---");
	}
	return lines.join("\n");
}

function scoreLine(result: CriterionResult): string {
	if (result.status === "skipped") return "score: SKIPPED (no target JD)";
	if (result.status === "unavailable" || result.score === null) {
		return `score: UNAVAILABLE (${result.note ?? "no score returned"})`;
	}
	return `score: ${result.score.toFixed(2)}${result.lowConfidence ? " LOW-CONFIDENCE" : ""}`;
}

function purposeFromArgv(argv: string[], fallback: string): { purpose: string; unknown: string[] } {
	const values: string[] = [];
	const unknown: string[] = [];
	for (let i = 0; i < argv.length; i++) {
		const arg = argv[i];
		if (arg === "--purpose" || arg === "--purpose=" || arg.startsWith("--purpose=")) {
			const inline = arg.slice("--purpose".length);
			const value = inline.startsWith("=") ? inline.slice(1) : argv[++i];
			if (value === undefined || value.startsWith("--")) {
				console.error("score-resume: --purpose requires a value.");
				process.exit(2);
			}
			values.push(value);
		} else if (arg === "--json") {
			continue;
		} else if (arg.startsWith("--")) {
			unknown.push(arg);
		}
	}
	if (unknown.length > 0) {
		console.error(`score-resume: unknown flag(s): ${unknown.join(", ")}`);
		process.exit(2);
	}
	if (values.length > 1) {
		console.error("score-resume: --purpose given more than once; pass exactly one value.");
		process.exit(2);
	}
	return { purpose: values[0] ?? fallback, unknown };
}

const asJson = process.argv.includes("--json");
const { purpose } = purposeFromArgv(process.argv.slice(2), RESUME_PURPOSE);
let resume: Resume | null;
try {
	resume = await fetchResumeByPurpose(purpose);
} catch (error) {
	console.error(
		`score-resume: Directus fetch failed — ${error instanceof Error ? error.message : String(error)}`,
	);
	process.exit(1);
}
if (resume === null) {
	console.error(`score-resume: no resume found for purpose "${purpose}".`);
	process.exit(1);
}

const jsonResume = toJSONResume(resume);
const state = buildState(jsonResume);
const apiKey = (process.env.TYPESAFE_API_KEY ?? "").trim();
const gated = RULES.filter((rule) => rule.tag !== "needs-JD" || state.targetJobDescription !== null);

let batch: ScoreBatch | null = null;
let failure: string | null = null;
if (apiKey === "") {
	failure = "TYPESAFE_API_KEY is not set";
} else {
	try {
		batch = await requestScores(state, gated, apiKey);
	} catch (error) {
		failure = error instanceof Error ? error.message : String(error);
	}
}

const results = collect(batch?.answers ?? null, failure, state);
const counted = (status: CriterionStatus) => results.filter((result) => result.status === status).length;

if (asJson) {
	console.log(
		JSON.stringify(
			{
				model: batch?.model ?? MODEL,
				purpose,
				resume: {
					name: jsonResume.basics.name,
					hasTargetJobDescription: state.targetJobDescription !== null,
					roleJobDescriptions: state.roleJobDescriptions.length,
				},
				questionsSent: batch === null ? 0 : gated.length,
				counts: {
					total: results.length,
					scored: counted("scored"),
					skipped: counted("skipped"),
					unavailable: counted("unavailable"),
				},
				usage: batch?.usage ?? null,
				criteria: results,
			},
			null,
			2,
		),
	);
} else {
	console.log(renderBlocks(results));
}

console.error(
	`score-resume: ${counted("scored")}/${results.length} rules scored (${counted("skipped")} skipped, ${counted("unavailable")} unavailable).`,
);
if (failure !== null) console.error(`score-resume: scoring unavailable — ${failure}`);
