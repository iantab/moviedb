// A pages.dev address can't point at a Worker, so this Pages project passes
// every request on to the one that runs the site.
export default {
  fetch: (request, env) => env.APP.fetch(request),
}
