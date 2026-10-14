# 04: One-page validation and PDF hosting

**What to build:** the resume ships as a verified one-page PDF reachable from a stable URL, so that applications, QR codes, and profile links all resolve to the same artifact.

**Blocked by:** 03 (Classic resume style and print CSS).

**Status:** done
- [x] Browser-printed PDF probes exactly one page; extracted text order matches visual order; screenshot wrap check at narrow and Letter widths passes against the reference (screenshots outrank raw text extraction); overflow resolved shrink-first with owner approval for any word trims.
- [x] Type checks clean for new code; portfolio home unchanged; production build plus preview green.
- [x] One PDF route resolved and the other dropped: hosted PDF served with verified PDF content type from the CI post-build headless render, or the object-storage fallback upload linked by a single download href.

## Comments

- One-page gate: CSS shrink reached the floor (print content 1322px → 1123px vs 960px Letter page box at ≥10pt; 9pt would fit but violates the gate). Owner decision 2026-10-13: ACCEPT 2-page residual, no word trims. `pdfinfo` probes 2 pages; pdftotext order matches visual; narrow (390px) + Letter screenshots show no horizontal overflow, linear order holds.
- PDF route decision 2026-10-13: PRINT BUTTON ONLY. Both hosted-PDF variants (CI headless render, object-storage fallback) dropped — repo has no CI/deploy config, so no infra added. Single route = in-page `window.print()` button (hidden in print).
- Verified: tsc --noEmit exit 0, `npm run build` green (2 pages), preview serves / and /resume as 200. Tracked src diff limited to lib/graphql.ts, types/directus.ts (+ package.json); index.astro untouched.
- Code review 2026-10-13: fixed purpose selection, education location flow, shared query fragment, RESUME_PURPOSE constant, fetch moved into lib/resume.ts. Remaining spec gaps are CMS content (summary/education location/phone empty on resume-en-latest) — owner filling in Directus; rebuild + verify on signal.
