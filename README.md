# StreamScout

Find out which countries are streaming a movie or TV show, on Netflix or any other service.

**Try it at [streamscout.pages.dev](https://streamscout.pages.dev)**

Search for a title to see every service that streams it, and in which countries. Pick a country to see what's available there, or browse the top movies and shows on each service.

The site is in English and Japanese.

Streaming availability comes from [JustWatch](https://www.justwatch.com), and titles and images from [TMDB](https://www.themoviedb.org). This product uses the TMDB API but is not endorsed or certified by TMDB. Some flags come from [Twemoji](https://github.com/twitter/twemoji) by Twitter, Inc and other contributors, cut down to just the flags and licensed under [CC-BY 4.0](https://creativecommons.org/licenses/by/4.0/).

## Run it locally

You need [Bun](https://bun.sh), Node 24, and a [TMDB API](https://developer.themoviedb.org/) read access token.

```bash
bun install
echo "TMDB_API_KEY=<your token>" > .dev.vars
bun run dev
```

Then open [localhost:4321](http://localhost:4321).
