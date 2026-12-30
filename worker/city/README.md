# Street worker

The other visitors in the street of <https://ctrlaltdev.me/#city>. It is a [Cloudflare Worker](https://developers.cloudflare.com/workers/)
with one [Durable Object](https://developers.cloudflare.com/durable-objects/) class. Each street holds up to 24 people; the 25th
opens the next street, up to 5 streets. The page's side is `assets/js/live.js`.

## What it knows about a visitor

A random id, the number of a made-up name, a colour, a place in the street, whether he is outside, and whether he carries
the thing of the season. It lives as long as the
connection and is never stored. There is no free text: every message is a number or an id from a fixed set, so there is nothing to
moderate. The address of a visitor is counted in memory for a minute to stop floods; it is not logged, stored or passed on, and
invocation logs are off in `wrangler.toml`. The only thing in storage is the time of the next clean-up.

Playing together is different, and the page says so before both agree: DuoPlay links the two browsers directly (WebRTC), so each can
learn the network address of the other, and DuoPlay has its own names, voice and drawings.

## Deploy (about 3 minutes)

```bash
cd worker/city
npx wrangler login
npx wrangler deploy
```

Wrangler prints the address, for example `https://portfolio-city.<your-subdomain>.workers.dev`. Put it in `index.html`, with `wss://`:

```html
<meta name="city-endpoint" content="wss://portfolio-city.<your-subdomain>.workers.dev">
```

While this is empty, the live site shows nothing of it. To switch it off again, empty the line.

## Cost

**Free** for this site. The free plan has two limits a day for Durable Objects: 100,000 requests and 13,000 GB-s
([pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/)).

- 20 incoming messages count as one request; outgoing messages are free. The page sends at most two places a second, and none while the
  visitor stands still or is alone.
- Ten people in one street who never stop walking send 1,200 messages a minute: 60 requests, so 100,000 would last 27.8 hours.
- A street uses at most 11,060 GB-s a day (128 MB, awake for all 24 hours). It sleeps when nobody moves, and then it costs nothing: the sockets
  hibernate and pings are answered without waking it. Two streets that are busy day and night would go over the limit.
- Over a limit, Cloudflare refuses until midnight UTC. The page then says there is no line to the others and the street works without them.

## Protection

Only the origins in `ALLOWED_ORIGINS` (`index.js`) get in; a program can fake an origin, so there is also a limit of 20 new connections a
minute from one address (`KNOCKS`, and the `DOOR` binding for a whole Cloudflare location; an IPv6 /64 counts as one address). A message must be one of the shapes in `rules.js` and at most 48 characters, or the connection is closed.
More than about three messages a second are dropped, a gesture counts once in two seconds, and a flood is closed. No step for 15 minutes, or no sign of life for 3, closes it too.

## Local checks

```bash
node worker/city/test.mjs                                    # rules and a street with fake sockets
cd worker/city && npx wrangler dev --var KNOCKS:100000       # port 8788; the page on localhost:5280 finds it by itself
node load.mjs                                                # in another terminal: 100 sockets, a flood, a nap, ten walkers
```

The names are a list in `assets/js/live.js`. When you change how many there are, change `NAMES` in `rules.js` too and deploy again.
