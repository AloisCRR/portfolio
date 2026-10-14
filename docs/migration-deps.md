# Dependency inventory

Source of "current" column: `package.json` (pins as of this record).
Source of "latest" column: researched versions at the time this record was written.

## Current → latest

| Package | Current pin | Latest | Breaking-change note |
| --- | --- | --- | --- |
| `astro` | `^5.4.1` | 7.3.8 | Astro 7 requires Node ≥22.12 and Vite 8, and the Rust compiler is strict about unclosed tags; `compressHTML` default also changed. Legacy content collections are removed and Zod 4 is used. |
| `tailwindcss` | `^4.0.9` | 4.3.3 | Same major (4.x), so an in-major bump only. |
| `@tailwindcss/vite` | `^4.0.9` | 4.3.3 | Must move in lockstep with `tailwindcss`; 4.2.2+ is required to support Vite 8 (installed 4.1.13 does not). |
| `@astrojs/sitemap` | `^3.2.1` | 3.7.4 | 3.7.x targets Astro 6, so it simply follows the Astro upgrade. |
| `@directus/sdk` | `20.1.0` (exact pin) | 27.0.0 | The GraphQL surface is unchanged across 20→27; changes are system-type corrections. |

## Notes

- `@directus/sdk` is an exact pin (no caret) at `20.1.0`.
- The `@directus/sdk` 20→27 upgrade is a separate step from the Astro 5→7 upgrade.

## Upgrade outcome

- Applied in order: `astro` ^7.3.8 + `tailwindcss`/`@tailwindcss/vite` ^4.3.3 (lockstep, Vite 8 peer), then `@astrojs/sitemap` ^3.7.4, then `@directus/sdk` ^27.0.0.
- Zero source fixes required: Rust compiler clean, config accepted as-is, SDK GraphQL surface byte-identical. No pins needed.
- Verified: `tsc --noEmit` exit 0, `npm run build` green, home content unchanged.
