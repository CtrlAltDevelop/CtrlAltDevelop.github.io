# Portfolio chat worker

A tiny [Cloudflare Worker](https://developers.cloudflare.com/workers/) that sits between the
portfolio and the Gemini API, so the API key never reaches the browser. It answers only from
`assets/knowledge.txt`, the text of the portfolio (experience, work, packages, contact).

Cost: **free**. Cloudflare Workers allows 100,000 requests a day and Google AI Studio's free tier
covers Gemini Flash. The worker also caps each visitor at 8 messages a minute.

## Deploy (about 5 minutes)

1. Get a free Gemini API key at <https://aistudio.google.com/apikey>.
2. Create a free Cloudflare account at <https://dash.cloudflare.com/sign-up> (no card needed).
3. From this folder:

   ```bash
   cd worker
   npx wrangler login
   npx wrangler secret put GEMINI_API_KEY   # type this name exactly; Wrangler then asks for the value: paste your key there
   npx wrangler deploy
   ```

   Wrangler prints the worker URL, for example `https://portfolio-chat.<your-subdomain>.workers.dev`.
4. Put that URL in `index.html`:

   ```html
   <meta name="chat-endpoint" content="https://portfolio-chat.<your-subdomain>.workers.dev">
   ```

   Until this is filled in, the chat button is not shown.
5. Commit and push. The "Ask AI" button appears on the site.

## Keeping it current

The assistant's knowledge is generated from the page, your public GitHub repositories, live version
and download data from pub.dev and PyPI, and the posts in `/notes/`. After you edit `index.html`, publish a
package, or add a note, rebuild it (needs internet and `curl`):

```bash
python3 scripts/build-knowledge.py
```

The registry numbers are a snapshot from the moment you run it, so rebuild now and then. Commit
`assets/knowledge.txt` and push. The worker re-reads the published file every 10 minutes,
so the worker itself is never redeployed for content changes.

## Local checks

```bash
node worker/test.mjs                     # validation, CORS, rate limit; Gemini is mocked
cd worker && npx wrangler dev            # run locally (needs GEMINI_API_KEY in .dev.vars)
```

`http://localhost:5280` is allowed as an origin for local development. To use another origin, edit
`ALLOWED_ORIGINS` in `index.js`.

## Notes

- The models are listed in `MODELS` in `index.js`. The next one is tried when one fails or takes over 12 seconds; the
  reason is in the worker's log (`npx wrangler tail`). A `MODELS` variable on the worker overrides the list.
- After a change to `index.js` or to the site's address, deploy again. Pushing the site does not update the worker.
- Rate limiting is per Worker instance and best effort. For a hard limit, add Cloudflare's
  [rate limiting binding](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/).
- Messages are sent to Google's Gemini API; they are not stored by this worker.
