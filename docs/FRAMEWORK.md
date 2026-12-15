# From a question to a useful next step

HKO succeeds if a learner can attempt an appropriate task, see what is missing and improve on a second attempt. The number of nodes is a coverage measure. It cannot tell us whether the teaching works.

## What the repository stores

| Record | Identity | Purpose |
|---|---|---|
| Domain | Stable lowercase ID | A subject or subfield with one optional parent. Its children are navigation choices. |
| Source book | Slug and pinned commit | A particular edition with credit, license and primary domain. |
| Chapter | Book slug and chapter ID | Source grouping in book order. |
| Section | Book slug and original module ID, such as `astronomy-2e/m59789` | Objectives, summary or excerpt, definitions and practice material. |
| Concept | Section ID and local concept ID | One contextual definition. A term can appear with different meanings in different disciplines. |
| Source question | Section ID and local question ID | A question with a written answer or a single correct option from the book. |
| Skill | Stable lowercase ID | One observable act, micro-lesson, diagnostic, pass criterion and sources. |
| Goal | Stable lowercase ID | One interpretation of a question, its scope, aliases and five cumulative sets of targets. |
| Learner evidence | Local profile and skill ID | Latest status, time, optional notes and quiz history flags. |

Use the [reference schema](../schema/book.schema.json), [learning pack schema](../schema/pack.schema.json) and [profile schema](../schema/profile.schema.json). The JSON files are the materialized data. The in-memory maps, book search index and compressed browser copy can all be rebuilt. No external graph database is required.

### Three different relationships

1. **Belongs to** allows navigation. A source section belongs to a chapter. A skill belongs to one primary domain.
2. **Requires** changes a learning plan. A skill lists mandatory prerequisites, each with a reason. If one entry has alternatives, the learner can satisfy that entry with any one of the listed skills, including the default. The planner favors a credited option and otherwise takes the default. Skill dependencies and domain parents must be acyclic.
3. **Refers to** supplies context. A skill can cite a source, link to local reading IDs or retain an old topic ID for provenance. A matching word, shared source, neighboring chapter or old similarity score adds no prerequisites.

```mermaid
flowchart LR
  G["Explain oxygen production"] -->|targets| C["Connect the light reactions"]
  C -->|requires| W["Balance water oxidation"]
  W -->|requires| A["Track atoms"]
  W -->|requires| L["Trace the oxygen source"]
  W -.->|readings| R["Biology 2e · m66474"]
  P["Private learner"] -->|checked| C
  P -.->|inferred| W
  P -->|needs practice| A
```

The example shows the graph after a learner challenges one inference. The next session includes atom tracking again. Reopening that skill leaves evidence on the other skills intact.

## How to author a path for an unfamiliar X

1. **Keep the original question.** Write one observable outcome and state important assumptions. For “learn harmony”, composing a four-bar progression and recognizing a cadence need different evidence. Offer another interpretation if the distinction would materially change the path.
2. **Choose the right kind of evidence.** Explanation calls for a prediction. A procedure calls for a demonstration. A decision needs constraints and a sensitivity check. A proof needs stated premises. A creative task needs an intended audience, a work sample and a reasoned revision.
3. **Find source material.** Search the local library. Inspect the section in context and check its date. Add external references when the local content is incomplete. Keep examples original or attribute adaptations. Never invent a citation.
4. **Design the final task first.** Ask what the learner must do to pass it. For each proposed prerequisite, imagine a learner failing it. Keep the edge if that failure blocks this task. If the connection simply enriches the explanation, add a reading.
5. **Design smaller exits.** Each level adds an observable capability. Stop as soon as the learner’s objective is met. A higher level can pull in a new branch from another subject. No global age, grade or difficulty score is inferred.
6. **Create and test the pack.** Supply the lesson, a check that does not merely repeat it, an answer or scoring rubric, and evidence for the factual claims. Add a select-all diagnostic near the core task when a factual distinction can be tested. Give feedback for every option.
7. **Preview before publication.** Run the graph checks below, inspect the citations, solve the tasks independently and review safety and accessibility. Merge duplicate skills only when the required performance and assessment are equivalent. Keep new, unreviewed output in a draft.

| Exit | What the learner demonstrates | Example from the chart draft |
|---|---|---|
| 1 · Recognize | Identify the object and its boundary | Read the units and denominator |
| 2 · Explain | Give a causal or logical account | Explain the effect of a truncated baseline |
| 3 · Apply | Complete a concrete case | Redraw bars from zero |
| 4 · Evaluate | Find an error or compare plausible alternatives | Distinguish total sign-ups from conversion rate |
| 5 · Transfer | Defend a result in an unfamiliar setting | Construct new data and write a defensible headline |

### Try the tenth question

The [chart draft](../examples/charts.json) illustrates an extension without a code change. It reuses `ratio` from mathematics and `compare` from evidence and inference. Those IDs carry a learner’s previous progress into this new field.

```sh
node hko.js find "ocean tides"
node hko.js read astronomy-2e/m59789
node hko.js validate examples/charts.json
node hko.js plan charts --level 5 --pack examples/charts.json --known ratio
node hko.js build preview.local.html --pack examples/charts.json
node --test
node scripts/check-routing.js
```

The last command checks 10,000 synthetic variations made from 400 section titles, five question beginnings and five contexts. It tests routing and preservation of the input. It measures neither accuracy of generated curricula nor the number of authored paths.

## Planning and the learner graph

A plan takes every target through the chosen exit, visits prerequisites before their dependents and emits a shared skill once. Earlier milestones remain part of the contract. Combining goals with different depths uses the union of their requirements. A session is an ordered group of unfinished skills. Complete earlier items before later ones with unmet requirements. Session size measures the number of tasks, with no assumed time per task.

The learner graph is sparse. Unknown means there is no evidence. The browser offers an optional check for the deepest available uncredited quiz in the plan. It never requires an exhaustive placement test. A self-assessed demonstration stores `passed`. Getting exactly the correct set of options stores `checked`. A miss or manual correction stores `practice`. Notes alone give no credit.

Each time a plan is built, direct evidence supports a provisional inference down mandatory prerequisite links. A practice flag stops that inference. Alternative routes cannot be inferred. No credits propagate upward to harder tasks, across similar words or to all members of a domain. Only the original evidence is stored. The learner can inspect the supporting task and reopen an inferred skill. A short quiz can overestimate ability. For consequential decisions require a separate demonstration and qualified review.

The three milestones recognize a first successful check, correcting an earlier miss and a self-assessed task shared across paths. No inferred skill earns a milestone. No streak expires.

## Review and maintenance

- A **draft** is a local candidate. A **seed** is an included example. A **reviewed** pack needs a reviewer, date and notes. Do not equate any source’s reputation with independent review of a generated path.
- Keep the same skill ID only while the meaning and pass standard stay stable. Assign a new ID when the assessed performance changes. Use topic-specific IDs to avoid collisions between separate drafts. Evidence is local to one browser profile and is not isolated between people sharing it.
- Screen both the question and the resulting material. Exclude explicit sexual content and operational help for harm or illegal activity. Keep protective, historical or ethical education at an appropriate level. A keyword filter is incomplete, especially outside English. Do not deploy the local demo as an unattended child-facing service.
- For medicine, finance or law, distinguish educational scenarios from individual advice. For unresolved research, require the learner to distinguish measurement, assumptions and unresolved engineering. Identify what evidence would change a conclusion.
- Check every source against its claim. Work the numerical examples. Confirm that at least one novice and one experienced learner can reach a sensible next task. Look for an unnecessary prerequisite and a missing bridge between subjects. Record corrections and rerun `node hko.js validate`, `node hko.js build`, `node scripts/catalog.js` and `node --test`.
- For a small pilot, track how often a learner reopens an inferred skill, whether the next task was useful and whether they can solve an unseen transfer case later. Collect only with consent. The local app has no analytics.

## What the earlier experiment taught us

The supplied April 2026 master contains 12,245 unique IDs, 50 domains and 12,122 prerequisite references. It has 130 roots and seven topics with multiple prerequisites. Only 50 references cross domains. Tier counts from zero through four are 970, 1,602, 5,718, 3,955 and zero. The provided ingestion script required a child’s requirements to equal the single parent ID, even though its generator allowed extra prerequisites. Its issue file reported 23 mismatches. An old visualization also combined similarity scores and requirements in a limited neighbor list.

HKO keeps those original files out of the product. A local `audit` checks the master for malformed records, duplicate IDs, missing links and cycles. A local `search` returns candidates, and `outline --topic` preserves mandatory and alternative groups. No old edge automatically becomes learner evidence or a required skill. A full local master is unnecessary for normal use.
