# StreamScout

Notes for Claude. Setup is in `README.md`, and commands are in `package.json`. This file holds the rules and the things that aren't obvious from the code. Keep it short, and remove notes that stop being true.

This repo is public. Never put keys, account details or anything private here.

## Rules

- **Keep heavy work off the owner's PC.** No installs, builds, dev or preview servers, or browser tests locally. Push a branch and let GitHub Actions run them. Git commands and small edits are fine.
- **Check where an agent runs.** One started as a cloud agent ran on the owner's PC instead. A new folder in `.claude/worktrees` means it's local, so stop it.
- **Never delete** the Cloudflare Pages project, its deployments, or any API key, including `client/.env` and `.env.local`.
- **`master` is the real site.** A push goes live on `streamscout.pages.dev` in about a minute, and tests only run afterwards. Ask first, and check bigger changes on a branch.
- Never print the TMDB key or commit `.dev.vars`.
- Keep the TMDB and JustWatch credit in the footer. TMDB's terms ask for it.

## Status

- The old version, from before the rebuild, is tagged `v1`.
- `streamscout.pages.dev` is the real address. It's an older Pages project that passes requests to the `streamscout-web` Worker (`pages-proxy/`), because a `pages.dev` address can't point at a Worker.
- Cloudflare builds and deploys the Worker on every push to `master`. Its dashboard settings are `bun run build` to build and `bun run deploy --prebuilt` to deploy. GitHub only deploys `pages-proxy/`, when it changes.
- The Worker keeps its own `TMDB_API_KEY` between deploys. To change it, run `bun run deploy --secrets-file .dev.vars`.
- GitHub checks every push to any branch. For `master`, it then runs the browser tests on the live site and saves screenshots with the run.
- To undo a bad release, roll the Worker back in the Cloudflare dashboard. To return to the site from before the rebuild, roll the `streamscout` Pages project back to its deployment from April 14, 2026.
- The Japanese text was written by Claude and hasn't been checked by a fluent reader.

## Things to know

**Data**

- One service has several TMDB IDs, and they vary by country. Always filter by the whole list in `src/lib/services.ts`. A service that suddenly has no titles has probably changed ID.
- Add-on channels, such as "HBO Max Amazon Channel", are separate services on purpose. They need another subscription.
- About a quarter of popular titles have no Japanese description, so the page falls back to English.

**Pages and languages**

- All text goes in `src/lib/i18n.ts`, in every language. Word order differs, so use functions, not joined-up pieces.
- `src/middleware.ts` serves `/ja/...` by rewriting the request, which drops `request.cf`. Read the country from `Astro.locals.visitorCountry`.
- Title pages depend on the visitor's country, so don't cache them. TMDB responses are already cached in `src/lib/tmdb.ts`.

**Browser code**

- Everything must work before its script loads, as plain links and forms. People click and type early on slow connections, and that has caused real bugs.
- While someone is typing Japanese, Enter confirms a word. Ignore key presses during composition.
- Windows has no flag emojis, so Chrome and Edge there show letters. Give any new flag the `flag` class, which adds a font for them.

**Tools**

- TypeScript stays on 6 until `astro check` supports 7.
- The build goes to `.cloudflare/output`, not `dist`. The app deploys with `cf`; only `pages-proxy/` uses `wrangler`.
- For a few seconds after a deploy, Cloudflare answers from both the old and new versions. Each page has the commit it was built from in `<meta name="version">`.

**Tests**

- Set `BASE_URL` to run the browser tests against a deployed copy.
- Before testing anything that needs a script, wait until `astro-island[ssr]` is gone.
- If a test only fails sometimes, find out why before rerunning it. Several of those turned out to be real bugs.
- Too many browsers at once overload the local server and look like failures. Four in total is safe.
