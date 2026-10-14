# Spec — Portfolio `/resume` (Astro static + print-to-PDF)

**Status:** ready-for-agent

## Problem Statement

The portfolio owner needs a single shareable resume artifact that works both as a hosted link (for applications, QR codes, and profile links) and as a printable one-page resume. Today there is no dedicated resume route: the portfolio home is a multi-section marketing page with navigation chrome, animations, and dark-mode styling that does not print cleanly, is not ATS-friendly, and cannot be handed to a recruiter as a one-page PDF.

## Solution

A new standalone `/resume` route in the portfolio site. At build time the route fetches the resume content from Directus by its purpose tag, transforms it to JSON Resume shape in memory, and renders a classic single-column resume page. The same page serves as the hosted link/QR target on screen and as the print source: a visible print button on day one, with an optional CI-rendered PDF hosted alongside the site later. The page uses a print-tuned classic style matching the provided reference template, stays to one US Letter page, and keeps DOM order linear for ATS parsing.

## User Stories

1. As a job applicant, I want a stable hosted resume URL to paste into applications, so that recruiters always see my current resume.
2. As a job applicant, I want to print my resume to PDF from the browser with one button, so that I can attach it without extra tooling.
3. As a job applicant, I want the printed PDF to be exactly one US Letter page, so that it meets standard application expectations.
4. As a job applicant, I want my name, title line, and contact line (phone, email, city, LinkedIn) centered at the top, so that identity and contact are immediately visible.
5. As a job applicant, I want a professional overview section summarizing my profile, so that a reader gets context before the detail.
6. As a job applicant, I want each work entry to show position title, company, location on one line with the date range right-aligned, so that history scans quickly.
7. As a job applicant, I want bullet points under each work entry, so that responsibilities and impact are readable.
8. As a job applicant, I want an education section showing degree, institution, location, and graduation year, so that credentials are verifiable.
9. As a job applicant, I want a skills section as a plain three-column text list with no bars or chips, so that it prints cleanly and parses correctly.
10. As a portfolio owner, I want the resume content sourced from Directus rows tagged by purpose, so that I can maintain multiple resume variants in one CMS.
11. As a portfolio owner, I want the build to fetch by purpose tag at build time, so that the correct resume variant feeds the page without manual copying.
12. As a portfolio owner, I want the Directus-to-JSON-Resume transform to happen in memory with no intermediate files, so that the repo stays free of generated artifacts.
13. As a portfolio owner, I want Directus credentials kept server-only, so that secrets never ship to the client.
14. As a portfolio owner, I want dependency upgrades (site framework, styling toolchain, CMS SDK) inventoried and applied in a recorded order, so that the resume work lands on a current, buildable foundation.
15. As a portfolio owner, I want unrelated portfolio home pages untouched by this work, so that existing visitors see no regression.
16. As a recruiter viewing on screen, I want a clean single-column page with generous whitespace and no sidebar, graphics, or icons, so that I can read it without distraction.
17. As a recruiter viewing on mobile, I want the same linear single-column order, so that content does not reflow into a confusing order.
18. As a recruiter scanning a QR code, I want the short resume URL to load fast with no client framework, so that it works on any phone.
19. As a hiring manager printing the page, I want a light-only palette with links rendered as plain inherited text, so that the paper output is high-contrast and ink-clean.
20. As an ATS parser, I want semantic linear DOM order (header → overview → experience → education → skills) with no floats, asides, or sidebars, so that extracted text order matches visual order.
21. As an ATS parser, I want the skills list in linear DOM order even though it displays in columns, so that parsing stays sane.
22. As a hiring manager reading print, I want body type at or above 10pt with shrink-only fit tuning, so that text stays legible on paper.
23. As a hiring manager reading print, I want section headings and list items kept unbroken across pages, so that no heading orphans from its content.
24. As a portfolio owner validating the build, I want a one-page PDF gate check, so that overflow is caught before shipping.
25. As a portfolio owner validating the build, I want screenshot-based wrap checks rather than raw text extraction alone, so that visual overflow is actually seen.
26. As a portfolio owner, I want an optional CI job rendering the PDF headlessly after the site build, so that a hosted PDF exists without manual steps.
27. As a portfolio owner, I want a documented fallback of uploading the browser-printed PDF to object storage and linking it, so that PDF hosting never blocks launch if CI proves flaky.

## Implementation Decisions

- New standalone resume route with its own minimal layout, not reusing the portfolio chrome (no nav, hero, waves, or footer). Semantic single-column order: header → overview → experience → education → skills.
- Visual tokens replicate the provided classic reference template: centered serif display name with letterspacing; centered italic serif subtitle in a muted tone; centered pipe-separated contact line framed by horizontal rules above and below; serif bold small-caps-look section headings; sans-serif body copy; work entries with title/company/location left and uppercase muted date range right; hanging-indent disc bullets; one-line education entries with graduation year right; plain three-column skills list (visual grid only, DOM stays linear); white page with a constrained screen measure and generous whitespace.
- Typography defaults to system serif/sans stacks so print does not depend on webfont loading. If a webfont is introduced, it must be self-hosted with swap display and verified in the printed PDF, not just on screen.
- Print styling lives in an in-page style block: Letter page size with top/bottom margins at or above 0.4in, minimum 10pt type, exact color adjustment for print, links as plain inherited undecorated text, and unbroken headings/list items. All fit tuning is CSS spacing/type first; word trimming is last resort and requires owner approval (shrink-only rule).
- Data flow: build-time fetch in the route frontmatter through the CMS SDK filtered by the purpose tag, transformed to JSON Resume shape in memory by a new pure transform module reusing the existing transformer's output shape, then rendered. No client-side fetching, no intermediate JSON files on disk.
- CMS credentials stay server-only and never take a public prefix.
- Dependency groundwork precedes page work: inventory exact installed versions of the site framework, styling toolchain plus its build plugin, and CMS SDK; record current-to-latest versions and breaking-change notes in the migration change; read migration guides for any major bump; upgrade in order (site framework, then styling toolchain plus plugin, then CMS SDK) with a build-and-fix cycle per step. If a major breaks the portfolio home, pin and note rather than fixing unrelated pages.
- Screen affordances: visible print button invoking browser print (hidden in print output), QR/link-friendly canonical URL, light-only palette, no client framework beyond a minimal inline print handler.
- PDF hosting in two stages: day one is the in-page browser print button with no new infrastructure; the recommended CI stage adds a post-build headless-Chromium print-to-PDF job without header/footer, served as a static PDF with verified PDF content type. Fallback is a manual upload of the browser-printed PDF to object storage linked by a single download href, with one of the two PDF routes resolved and the other dropped.

## Testing Decisions

- Test seam (confirmed with user): single seam at the built resume page output. Fetch-by-purpose, in-memory transform, rendered HTML, structure, order, print CSS, and PDF gates are all verified through the page rather than through a separate transform unit. This follows the fewest-seams-highest-possible rule; no second seam is pinned.
- What makes a good test here: external behavior only — the built page's sections, reading order, print CSS directives, and resulting PDF properties. No pinning of transform internals, class names, or markup details.
- Coverage through the single seam: section presence and order (header → overview → experience → education → skills); contact line completeness; work entry one-line layout with right-aligned dates; education one-line layout; skills as linear-DOM visual columns; print directives (Letter size, minimum margins, minimum type size, unbroken headings/items, plain links); PDF is exactly one page; extracted PDF text order matches visual order; type checks clean for new code; portfolio home unchanged.
- Prior art: the repo has no unit or integration test suite. Verification precedent is build-plus-manual: static type check, production build with preview, browser print-preview screenshot at narrow and Letter widths compared against the reference image, PDF page-count probe, and screenshot-based wrap checks (screenshots outrank raw text extraction for wrap verification).

## Out of Scope

- Redesigning the portfolio home or changing any unrelated route, component, or styling.
- Changing the JSON Resume schema or the CMS content model beyond reading the existing purpose tag.
- Any work outside the portfolio repo (CMS hosting, DNS, analytics).
- Multi-page resumes, themed resume variants, or interactive resume features.
- Automated visual-regression infrastructure beyond the one-off screenshots and PDF gates described above.

## Further Notes

- Gates carried forward from the draft: US Letter, top/bottom margins at or above 0.4in, font at or above 10pt, shrink-only fit, PDF page count exactly one, screenshot outranks raw text extraction for wrap checks.
- Open questions for the owner (to resolve at ticket time, not blocking the spec): system serif stack versus self-hosted webfont; which purpose tag value feeds the page; preferred PDF URL (short generic versus name-specific).
- Content risk: real resume data may overflow one page; the agreed resolution order is shrink CSS first, trim words last with owner approval.
