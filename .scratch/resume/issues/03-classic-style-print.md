# 03: Classic resume style and print CSS

**What to build:** the resume route looks like the provided classic reference template on screen and prints as a clean one-page Letter document, so that recruiters get a familiar readable resume and ATS parsing stays sane.

**Blocked by:** 02 (Resume data feed by purpose tag).

**Status:** done
- [x] All sections render from real data in semantic linear order (header → overview → experience → education → skills); work entries show title/company/location with right-aligned date ranges; education shows degree/institution with graduation year; skills display as a visual three-column plain list with linear DOM order.
- [x] Reference tokens matched: centered serif display name, italic serif subtitle, piped contact line between rules, serif section headings, sans body, white single-column page with no sidebar, graphics, or icons.
- [x] Print CSS verified in output: Letter size, top/bottom margins at or above 0.4in, type at or above 10pt, unbroken headings and list items, links as plain inherited text, light-only palette, visible print button hidden in print, no client framework beyond a minimal inline print handler.

## Comments

- Done: verified in dist/resume/index.html (@page Letter, 0.5/0.6in margins, 10.5pt floor, break-inside avoid, plain links, print-hidden button, zero Tailwind/framework/SVG). Screenshots confirm classic tokens on screen.
- Notes for 04: (1) Headless Letter PDF currently probes 2 pages — overflow work is yours (shrink-first). (2) CMS `summary` is empty on `resume-en-latest`, so no overview section renders; template guard is correct. Owner content gap: needs summary text in CMS or an explicit drop-overview call.
