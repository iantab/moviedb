# StreamScout

Search any movie or TV show and see which countries stream it, on Netflix or any other service.

Live at [streamscout.pages.dev](https://streamscout.pages.dev).

## Run it locally

You need [Bun](https://bun.sh), Node 24, and a [TMDB API](https://developer.themoviedb.org/) read access token.

```bash
bun install
echo "TMDB_API_KEY=<your token>" > .dev.vars
bun run dev
```

| Command            | What it does                                                         |
| ------------------ | -------------------------------------------------------------------- |
| `bun run dev`      | Dev server at localhost:4321                                         |
| `bun run build`    | Production build                                                     |
| `bun run preview`  | Serve the production build                                           |
| `bun run check`    | Type check                                                           |
| `bun run test`     | Unit tests                                                           |
| `bun run test:e2e` | Browser tests against the build. Uses your installed Chrome and TMDB |
| `bun run format`   | Format everything                                                    |

## How it works

Built with [Astro](https://astro.build) and rendered on Cloudflare Workers. Two parts run in the browser, as Preact islands: the search box and the availability view. Both also work as plain links and forms.

- `src/lib/tmdb.ts` is the only file that talks to TMDB. The token never leaves the server.
- `src/lib/services.ts` lists each service's TMDB provider IDs. The same service has different IDs in different countries (Prime Video is 9 in some and 119 in most), so always filter by the whole list. If a service suddenly shows no titles, its IDs have probably changed.
- `src/lib/availability.ts` turns TMDB's country-by-country data into a much smaller service-by-service list.

Filters live in the URL, so any view can be shared: `/movie/27205?service=netflix&country=CA`.

### Languages

The site is in English and Japanese. Japanese pages live under `/ja`, which `src/middleware.ts` serves from the same page files.

All text is in `src/lib/i18n.ts`. To add a language, add its code there and translate the `en` block. `bun run check` fails until nothing is missing. Titles, descriptions and country names come from TMDB and the runtime, so they need no translating.

## Deployment

Cloudflare is connected to this repository. Every push to `master` is built and deployed there as the `streamscout-web` Worker, with these settings under **Settings > Builds**:

- Build command: `bun run build`
- Deploy command: `bun run deploy --prebuilt`

On GitHub, `.github/workflows/checks.yml` checks every push. For `master`, it also waits for Cloudflare to finish and runs the browser tests against the live site. It doesn't hold back the deploy, so check a branch before merging it.

The Worker has its own `TMDB_API_KEY` secret, which it keeps between deploys. To change it:

```bash
bun run deploy --secrets-file .dev.vars
```

`pages-proxy/` is the Cloudflare Pages project that owns the `streamscout.pages.dev` address. It passes every request to the Worker. `.github/workflows/pages-proxy.yml` deploys it when it changes, using the repository secrets `CF_API_TOKEN` and `CF_ACCOUNT_ID`. On a branch, it goes to a preview address instead.

## Credits

Streaming availability comes from [JustWatch](https://www.justwatch.com), and titles and images from [TMDB](https://www.themoviedb.org). This product uses the TMDB API but is not endorsed or certified by TMDB.

Where a device has no flag emoji of its own, the flags come from [Twemoji](https://github.com/twitter/twemoji) by Twitter, Inc and other contributors. The graphics are licensed under [CC-BY 4.0](https://creativecommons.org/licenses/by/4.0/). The font holding them (`src/assets/fonts/TwemojiCountryFlags.woff2`) is an unmodified copy from [country-flag-emoji-polyfill](https://github.com/talkjs/country-flag-emoji-polyfill), which cut it down from [Twemoji Mozilla](https://github.com/mozilla/twemoji-colr) to just the flags.
