# 02: Resume data feed by purpose tag

**What to build:** the standalone resume route renders the owner's real resume content (identity header plus professional overview at minimum) sourced live from the CMS by its purpose tag, so that content maintenance happens in one CMS place with no copied files in the repo.

**Blocked by:** 01 (Dependency inventory and ordered upgrade).

**Status:** done
- [x] Build-time fetch filtered by the agreed purpose tag returns the correct resume variant; CMS credentials stay server-only.
- [x] CMS shape is transformed to the established JSON Resume shape in memory with no intermediate files on disk.
- [x] Standalone resume route (own minimal layout, no portfolio chrome) renders real header and overview from the feed; type checks clean.

## Comments

- Done: `getResumeByPurpose('resume-en-latest')` returns row 2 (analytics variant); `toJSONResume` in src/lib/resume.ts; /resume renders real header/overview/experience/education/skills in linear order. tsc clean, build green (2 pages). Feed tag decision: `resume-en-latest`; home stays on `portfolio-latest` via untouched getResumeData.
