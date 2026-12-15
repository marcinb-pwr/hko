# HKO · Human Knowledge Organizer

**Turn “I want to understand X” into the next useful thing to learn.** Choose what success looks like, try an optional check, and spend your time on the gaps. A private profile remembers evidence across subjects.

## Try it in a minute

[Download HKO.html](https://github.com/marcinb-pwr/hko/raw/refs/heads/main/HKO.html) and open the saved file in a current browser with gzip decompression support. The paths and the searchable library work offline. On GitHub, use **Download raw file** if you see source code.

1. Ask *How do plants generate oxygen?* Choose **Explain**, then **Quick check**. Select every statement you think is true.
2. Read the feedback for each choice. A pass can provisionally cover earlier skills. Open **My progress** to challenge an inference.
3. Choose **Apply**. The next exercise asks where an oxygen isotope will appear. You can reopen covered skills, record evidence or export a Markdown checklist.

The nine example paths also cover fusion energy, Fermat’s Last Theorem, quantum key distribution, long-term investing, a 3×3 cube, hard rock songwriting, English tenses and Chinese writing. The 78 skills, 45 level outcomes and 18 quick checks are educational starting points. They have not undergone independent subject review.

## Knowledge that ships with the app

Open **Library** or ask *How do ocean tides work?* Open **Ocean Tides and the Moon** to read the explanation, reveal definitions and see what you should be able to explain. Click **Build a path from this** to use the section as the starting point for a new question.

| Layer | Included |
|---|---|
| [Knowledge library](data/books/) | 20 source books, 354 chapters and 1,677 sections |
| Reference material | 7,580 contextual definitions, 4,618 learning objectives and 634 answered questions |
| [Learning graph](data/packs/) | 63 domain and subdomain records, 78 assessed skills and 92 prerequisite links |
| [Personal learning](lib/profile.js) | Private evidence, inferred foundations, practice requests and adaptive session order |

The library includes astronomy, biology, physics, economics, history, philosophy, psychology, programming, writing and other fields. Definitions keep their original context. The same word can have several meanings. Some fields are still empty. See [coverage by field](docs/COVERAGE.md).

Selected text is adapted from OpenStax, Rice University and the credited authors under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). See [source revisions, attribution, changes and reproduction instructions](docs/SOURCES.md). Each book has its own JSON file and a [schema](schema/book.schema.json). A textbook section is reference material. The nine authored paths add skill dependencies, assessment and adaptive planning.

## Bring a new X

Type a question, even if it is outside those examples. Close word matches are offered as suggestions. The app searches local book material, asks what you want to do and gives a provisional worksheet for explaining, performing, deciding, proving or creating.

- **With a model of your choice**, click **Copy model prompt**, run the prompt and choose **Paste draft**. HKO checks the JSON structure and graph before opening the draft. Save the draft to revisit it.
- **With the optional local server**, set `OPENAI_API_KEY` in your environment and run `node hko.js serve --model MODEL_ID`. Replace `MODEL_ID` with a Responses API model that supports JSON mode. Visit <http://127.0.0.1:4173/> and click **Generate draft** on a new question. This sends your question, context and curriculum references to OpenAI and may incur charges.
- **Without a model**, use the worksheet to structure your research. It does not generate subject facts. You can also write a pack by hand.

Try [an additional path about misleading charts](examples/charts.json) with **Open draft**. A draft can be structurally valid and factually wrong. Check citations, examples, answers, safety and prerequisite claims before teaching from it. Drafts are temporary previews. Nothing is automatically published.

## The two graphs

**Shared knowledge** links domain families, practical skills and five cumulative outcomes per goal. A prerequisite needs an explicit reason. A related topic or shared category never creates an obligation. The five levels describe what you can do with this question. They do not rank whole subjects.

**Private learning** records self-assessed demonstrations, select-all results, requested practice and notes against the same skill IDs. Passing a harder task provisionally covers its required foundations. An explicit request for practice overrides an inference. No quiz or badge certifies expertise.

Your progress lives in browser storage when available. Export it from **My progress** before moving files, clearing storage or changing browsers. The JSON includes notes. Keep it private. The app never sends learner records to the model.

## Run locally

Node 20 or later, no package installation. Use the repository root.

```sh
node hko.js list
node hko.js books
node hko.js find "ocean tides"
node hko.js read astronomy-2e/m59789
node hko.js plan "why last fermat theorem works" --level 2
node hko.js plan fusion --level 4 --also investing:2 --known ratio,ledger --per-session 3
node hko.js outline "How can I negotiate a salary?" --type perform
node hko.js prompt "How do tides work?" --context "I can read graphs but have no physics background"
node hko.js validate
node hko.js build
node --test
node hko.js serve
```

Add `--profile progress.json` to a plan to reuse browser evidence. Use `--json` for machine-readable steps, prerequisites, session order and inferences. Use `node hko.js help` for optional draft generation and legacy commands.

## What belongs here

This is an open-ended educational framework with a searchable reference library and a smaller set of assessed paths. New paths should answer actual questions. Explicit sexual material and instructions facilitating harm or crime are outside its scope. The local text screen is a heuristic and can miss or misclassify requests. Human review remains necessary.

The earlier 12,245-topic experiment informed the design. Its generated records, prompts and exports stay outside this repository. If you have the historical master, `node hko.js audit /path/to/master.json` checks it locally. The optional `--library` flag adds search candidates. Avoid including private material in prompts or builds you share.

Read the [authoring guide and graph design](docs/FRAMEWORK.md) for a worked example, review criteria and lessons from the earlier project. The [pack schema](schema/pack.schema.json) and [plant path](data/packs/oxygen.json) are starting points for authors. Edit the sources under `data/`, `lib/` and `web/`, then run `node hko.js build` to refresh the single-file app.
