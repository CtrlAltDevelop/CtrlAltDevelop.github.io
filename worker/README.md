# Portfolio chat worker

A tiny [Cloudflare Worker](https://developers.cloudflare.com/workers/) that sits between the
portfolio and the Gemini API, so the API key never reaches the browser. It answers only from
`assets/knowledge.txt`, the text of the portfolio (experience, work, packages, contact).

Cost: **free**. Cloudflare Workers allows 100,000 requests a day and Google AI Studio's free tier
covers Gemini Flash. The worker also caps each visitor at 8 messages a minute and 3 job ads in ten minutes.

## What it answers

| Request | Answer |
| --- | --- |
| `POST { messages, lang }` | `{ reply, go? }` |
| `POST { mode: "job", ad, lang }` | `{ fit: [{ need, evidence, quote, go }], gaps: [{ need, note, unchecked? }], summary }` |
| `OPTIONS` | the header `X-Chat-Modes: chat,job` |

- `go` is the address on the site that the answer is about, such as `#work/ledger-service`, and `''` when there is none. The
  model picks it from a fixed list: `PLACES` in `index.js` for the sections, and one address for every case study link in
  the knowledge, so a new project needs no new deploy. Without `go` the page looks for the place itself, and it checks every address before it goes there.
- The answers are in the first person, in the language of the question. `lang` (`en`, `fa`, `de`) decides when that is unclear, and
  is the language of the job match.
- **Job match.** A pasted ad has 40 to 6000 characters. A match counts only when the model quotes at least five words in a row
  that really stand in the knowledge and names a real place. Anything else moves to the gaps with `unchecked: true`. Scores and links are dropped.
  Only the quote is proven: the sentence beside it is the model's own, and the page tells the reader to check it.
  The ad is data: it stands between two lines with a random code, and the answer can only be these lists.
- The page asks with `OPTIONS` what the deployed worker can do. An older worker does not send the header, and then "Paste a job ad" is not shown.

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
node worker/test.mjs                     # validation, CORS, limits, places, job match, nothing logged; Gemini is mocked
node tests/guide.mjs                     # how the page finds the place in an answer without one
cd worker && npx wrangler dev            # run locally (needs GEMINI_API_KEY in .dev.vars)
```

`http://localhost:5280` is allowed as an origin for local development. To use another origin, edit
`ALLOWED_ORIGINS` in `index.js`.

## Notes

- The models are listed in `MODELS` in `index.js`. The next one is tried when one fails or takes over 12 seconds; the
  status code is in the worker's log (`npx wrangler tail`). Google's error text is left out on purpose, because it can repeat what a visitor wrote. A `MODELS` variable on the worker overrides the list.
- After a change to `index.js` or to the site's address, deploy again. Pushing the site does not update the worker.
- Messages are counted in the Worker and by Cloudflare's
  [rate limiting binding](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/) (`MESSAGES` in `wrangler.toml`), for each
  IPv4 address or IPv6 /64. Both are approximate, and the job ads are counted in the Worker only. The free quota of Google is the last limit.
- A model that refuses the JSON format (400) is asked once more for plain text, so a change at Google does not stop the chat.
- Messages and job ads are sent to Google's Gemini API. This worker does not store or log them. What Google does with them follows its own
  terms, which differ between the free and the paid tier.
