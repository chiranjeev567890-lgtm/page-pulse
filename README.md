# Page Pulse

A small tool that audits any public web page: fetch it, parse it, and return
a report on its SEO/health basics — status code, response time, title, meta
description, heading count, image alt-text coverage, and word count.

Built for the Digital Heroes SDE internship task kit (Task A + Task B).

## Live demo

- **Live app:** _add your Vercel URL here after deploying_
- **Repo:** _add your GitHub URL here_

## Stack

- **Next.js 14** (Pages Router) — one project serves both the frontend and
  the API route, which keeps a small tool this size to a single deploy on
  Vercel's free tier.
- **cheerio** — server-side HTML parsing (jQuery-style selectors, no browser
  needed).
- **Vitest** — unit tests for the parsing logic.

## Setup

```bash
npm install
npm run dev       # http://localhost:3000
```

To run the test suite:

```bash
npm test
```

To build for production:

```bash
npm run build
npm start
```

## Deploying

1. Push this repo to GitHub.
2. Import it on [vercel.com](https://vercel.com) — no config needed, Next.js
   is auto-detected.
3. Deploy. The `/api/audit` route becomes a serverless function automatically.

## API contract

### `POST /api/audit`

**Request body**

```json
{ "url": "example.com" }
```

`url` can be a bare domain or a full `http(s)://` URL. Anything else
(missing, empty, or a non-http(s) scheme like `ftp://`) is rejected.

**Success response — `200 OK`**

```json
{
  "url": "https://example.com/",
  "httpStatus": 200,
  "responseTimeMs": 142,
  "contentType": "text/html; charset=UTF-8",
  "title": "Example Domain",
  "metaDescription": null,
  "h1Count": 1,
  "imageCount": 0,
  "imagesMissingAlt": 0,
  "wordCount": 28
}
```

Fields that can't be found on the page (e.g. no `<meta name="description">`)
come back as `null` rather than being omitted, so the frontend never has to
guess whether a key exists.

**Error responses** — always a JSON body of the shape `{ "error": "..." }`,
with a status code that reflects what actually went wrong:

| Status | Cause |
|---|---|
| `400` | Missing/empty `url`, or a non-http(s) scheme |
| `405` | Wrong HTTP method (only `POST` is allowed) |
| `415` | The URL resolved, but didn't return HTML (e.g. a PDF or JSON API) |
| `502` | The target site couldn't be reached, or returned a non-2xx status |
| `504` | The request to the target site timed out (8s budget) |
| `500` | Anything unexpected — a fallback so the API never crashes |

## Design decisions

**1. Parsing logic is separated from fetching.**
`lib/parseHtml.js` (`buildReport`) is a pure function: HTML string in,
report object out — no network calls. `lib/auditUrl.js` owns the fetch,
timeout, and validation, and calls into `buildReport` once it has HTML in
hand. This is what makes the test suite possible without mocking `fetch`
or hitting the network for every test run, and it means the parsing rules
can be reused (e.g. in a CLI or batch job) without dragging the HTTP layer
along.

**2. Word count is measured from `<body>` text only, after stripping
`<script>`/`<style>`/`<noscript>`.** A naive `document.textContent`-style
count would include JS variable names and CSS rules, badly inflating the
number on pages with large inline bundles. Stripping those tags first
keeps the count closer to what a reader (or a search engine) would
actually see.

**3. Errors are typed with an explicit HTTP status per failure mode**
(`AuditError`), rather than one generic "audit failed" message. A timeout,
a 404 on the target site, and a non-HTML response are different problems
with different next steps for the user — collapsing them into one error
string would make the tool harder to debug and less honest about what
happened. The API route also has a final catch-all so an unanticipated
exception still returns a clean `500` instead of taking the function down.

## What I'd change with another day

See the Loom walkthrough — I talk through the biggest one there (short
version: no caching, so auditing the same URL twice re-fetches it every
time; a short-lived in-memory or edge cache would cut response time and
avoid hammering the same site on repeat submissions).

## AI usage note

_Add your own paragraph here per the task kit's rules: which AI tool(s) you
used, what you used them for, and what you changed after the fact. This
needs to be your own honest account — don't skip it._
