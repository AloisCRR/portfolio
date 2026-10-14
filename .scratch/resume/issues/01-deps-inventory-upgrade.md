# 01: Dependency inventory and ordered upgrade

**What to build:** the portfolio site builds and serves its home page on current, recorded dependencies, so that the resume work lands on a known-good foundation.

**Blocked by:** None (can start immediately).

**Status:** done
- [x] Current-to-latest version table for the site framework, styling toolchain plus build plugin, and CMS SDK recorded in the migration change with breaking-change notes.
- [x] Upgrades applied in order (site framework, then styling toolchain plus plugin, then CMS SDK) with a build-and-fix cycle per step; any major that breaks the portfolio home is pinned and noted, not fixed as unrelated scope.
- [x] Production build green and portfolio home visually unchanged.

## Comments

- Done: astro ^7.3.8 + tailwindcss/@tailwindcss/vite ^4.3.3, @astrojs/sitemap ^3.7.4, @directus/sdk ^27.0.0. Zero source fixes, no pins. tsc clean, build green, home unchanged. Record: docs/migration-deps.md.
