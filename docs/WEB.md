# HKO on the web

## GitHub Pages

[The atlas](https://marcinb-pwr.github.io/hko/) uses the repository root on `main`. Its [study app](https://marcinb-pwr.github.io/hko/HKO.html) is self-contained. On the first search or field selection the atlas fetches the graph shards from the same site. The language comparison loads `data/languages.json` only when opened. World history cases are included in the atlas index. The study app reads an embedded copy of the graph and its sources. Neither needs a database, API key, CDN or paid service.

1. With Node 20+ at the repository root, run `npm run refresh`, `node hko.js validate` and `node --test`. No package installation is required.
2. Run `python3 -m http.server 8000 --bind 127.0.0.1` from a public-only working copy and visit <http://127.0.0.1:8000/>. Try a field, [a direct link](http://127.0.0.1:8000/#node=oewn-04544161-n), **Study this meaning** and [a personal plan](http://127.0.0.1:8000/HKO.html#plan=oewn-04544161-n). Static file servers can expose every file in the directory. Keep private drafts, credentials and profiles elsewhere.
3. Commit the public data, code and generated files together. These include `index.html`, `.nojekyll`, `web/atlas.*`, `lib/coverage.js`, `data/languages.json`, `assets/*.svg`, `data/graph/*.jsonl`, `HKO.html` and the generated reports. Keep **Settings → Pages → Deploy from a branch → main → / (root)**. GitHub publishes changes to this branch automatically.
4. Check the Pages deployment and repeat the same test at the public URL. Use the downloaded HTML file for offline study. Opening `index.html` via a file URL can prevent the browser from loading the graph.

The atlas puts searches and selected nodes after the URL fragment marker so Back, Forward and shared links work. A copied URL or browser history may include that text. Avoid putting private information into questions. GitHub hosts the files and handles web requests. The planner runs in the browser. Shared plan links contain the source ID. The recipient’s own profile determines which steps appear. HKO saves progress in browser storage when available and contains no analytics script. Browser storage can be shared by other pages on the same origin. A progress backup includes notes.

## Optional model access

GitHub Pages hosts static files. HKO can also serve the standalone learning app through a separate Node process. By default `node hko.js serve` works without a model. For opt-in access, set `OPENAI_API_KEY` in the server's environment through a secret manager or a private shell session, then run

```sh
node hko.js serve --model MODEL_ID
```

Replace `MODEL_ID` with a Responses API model that supports JSON mode. Visit <http://127.0.0.1:4173/>. **Ask the AI tutor** appears on a built-in definition, reading or skill. **Generate draft** appears for a new question. Each request can cost money. A model can give a confident wrong answer. Verify it against the linked sources.

- **Tutor** sends the question and relevant material selected on the server from the public catalog. The UI displays the answer as text and supplies source links separately. The model cannot mark a skill complete.
- **Draft** sends the idea, context, chosen teaching method, curriculum instructions and matching references. The generator requires one goal with the requested method. HKO checks the example structure, assessment settings, IDs and dependencies before opening the draft. These checks cannot establish correctness or safety. Local use with `--library` can include legacy material in a draft prompt.
- Both routes request `store: false`. Provider processing, safety monitoring and retention policies still apply. The app does not automatically transmit progress, notes, scratch work or quiz answers. Text a learner pastes into a question or context is sent.

### A small private group

For a shared instance, use an HTTPS reverse proxy on the same machine. Preserve the public Host and Origin headers, limit request sizes, and forward only this site's requests to the loopback server on port 4173. Use a separate origin from public Pages. Configure the following variables on the server.

| Setting | Meaning |
|---|---|
| `HKO_SITE_ORIGIN` | Exact public HTTPS origin, for example `https://learn.example.org`, without a trailing slash or path. |
| `HKO_ACCESS_TOKEN` | A private access code independent of the provider key. Generate a random value, for example with `openssl rand -hex 32`. Required for a public origin. |
| `HKO_MAX_CALLS` | Total model attempts per process, default 20. Failures count. A process restart resets the allowance. |

Only the site access code belongs in the browser's HKO access field. The app clears it after use. The API key stays on the server. With a public origin the CLI rejects private packs and legacy libraries. Access control applies to model requests. The page itself is readable by visitors.

The service enforces exact origin and host, JSON requests, a 12,000-byte body limit, one in-flight request, six attempts per minute and model output limits. These limits are shared across users on one process. A shared secret offers no per-user accounting or individual revocation. Set spending controls with the provider and use durable quotas, individual authentication and abuse monitoring before expanding access. Review privacy, age suitability and moderation before giving young learners access. Local text filtering is limited. There is no unattended public AI service in this deployment.

