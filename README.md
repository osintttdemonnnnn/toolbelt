# Toolbelt

Ten developer tools in one fast, private web app. Everything runs client-side, so nothing a user pastes is ever uploaded.

## Tools
1. JSON formatter and validator (sort keys, minify)
2. JWT decoder with expiry check
3. Base64 and URL encode/decode (UTF-8 safe)
4. Hash generator (SHA-1/256/384/512, live)
5. Regex tester with match highlighting and groups
6. Cron explainer with the next 8 run times
7. Timestamp converter (seconds, ms, ISO, relative)
8. Line-based text diff
9. UUID, token and password generators (crypto-secure)
10. Color converter with WCAG contrast ratios

## Run locally
No build step. Open `index.html` or run `npx serve .`

## Deploy
Import the repo in Vercel as a static project (framework preset: Other, no build command).

## Monetization roadmap
- Free: all tools, ad-free, with a small sponsor slot
- Pro (about $5/mo): saved snippets synced via Supabase, team sharing links, API access, history
- Sell sponsor placement once traffic arrives (SEO pages per tool)
