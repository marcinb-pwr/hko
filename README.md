# HKO · Human Knowledge Organizer

**Turn “I want to understand X” into the next useful thing to learn.** Choose what success looks like, try an optional check, and spend your time on the gaps. A private profile remembers evidence across subjects.

## Try it in a minute

[Download HKO.html](https://github.com/marcinb-pwr/hko/raw/refs/heads/main/HKO.html) and open the saved file in a current browser with gzip decompression support. The paths and the searchable library work offline. On GitHub, use **Download raw file** if you see source code.

1. Ask *How does quantum cryptography work?* Choose **Explain**. HKO shows one task you can attempt now, why it comes next and any skills it will unlock.
2. Already familiar? Try the optional **Quick check**. For a demonstration, select only “Publicly comparing bases need not disclose every retained bit.” HKO will suggest practicing measurements in two bases before retrying the original problem.
3. Complete the task or check your work against the answer. Use **I can do this** to record a self-assessment. Open **My progress** to revisit an inferred skill. You can export the checklist at any time.

**Was this a useful next step?** Rate it **Useful**, **Too easy** or **Too hard**. A rating can show a shortcut or a way to revisit a prerequisite. You decide whether to take it. The private tally in **My progress** counts the latest rating per skill. It gives you a way to judge the suggestions without sending data anywhere.

The nine example paths cover quantum key distribution, fusion energy, Fermat’s Last Theorem, plant oxygen production, long-term investing, a 3×3 cube, hard rock songwriting, English tenses and Chinese writing. The 78 skills, 45 level outcomes and 18 quick checks are educational starting points. They have not undergone independent subject review.

## Knowledge that ships with the app

Ask *How do ocean tides work?* Try explaining what causes tides on Earth from memory, then compare your account with **Ocean Tides and the Moon**. Or choose a section in **Library** and click **Build a path from this**. HKO can suggest an exercise based on an objective or definition in 1,634 of the 1,677 sections. These suggestions carry no skill credit.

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
node hko.js next oxygen --level 2
node hko.js next oxygen --level 2 --known water
node hko.js next "How do ocean tides work?"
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

Use `next` for a single exercise or `plan` for the whole checklist. Both accept `--profile progress.json` for browser evidence and `--json` for machine-readable results. A full plan includes the recommendation, prerequisites, session order and inferences. Use `node hko.js help` for optional draft generation and legacy commands.

## How we check the recommendations

Our main question is whether the next task helps the learner make progress. [The test cases](tests/next-cases.json) describe 22 situations with an expected next step. The [automated checks](tests/recommendation.test.js) also follow every level from a fresh start and after each possible nonempty response to a single available quiz. They check readiness, order and completion. [The evaluation guide](docs/FRAMEWORK.md#evaluating-the-next-step) describes how to test usefulness with people.

## What belongs here

This is an open-ended educational framework with a searchable reference library and a smaller set of assessed paths. New paths should answer actual questions. Explicit sexual material and instructions facilitating harm or crime are outside its scope. The local text screen is a heuristic and can miss or misclassify requests. Human review remains necessary.

The earlier 12,245-topic experiment informed the design. Its generated records, prompts and exports stay outside this repository. If you have the historical master, `node hko.js audit /path/to/master.json` checks it locally. The optional `--library` flag adds search candidates. Avoid including private material in prompts or builds you share.

Read the [authoring guide and graph design](docs/FRAMEWORK.md) for a worked example, review criteria and lessons from the earlier project. The [pack schema](schema/pack.schema.json) and [plant path](data/packs/oxygen.json) are starting points for authors. Edit the sources under `data/`, `lib/` and `web/`, then run `node hko.js build` to refresh the single-file app.
