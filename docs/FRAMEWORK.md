# From a question to a useful next step

HKO succeeds if a learner can attempt an appropriate task, see what is missing and improve on a second attempt. The number of nodes is a coverage measure. It cannot tell us whether the teaching works.

## Coverage before expansion

Start with the [field matrix](BREADTH.md) to check what a new case adds. A new meaning has a source and a place in the graph. A new application of an existing meaning can be a case, exercise or observation. The language of an explanation, the languages being described and the communities in an example are separate facts.

For an original explanation that fills a documented gap, follow the [field note schema](../schema/field-notes.schema.json). Check the linked reading directly, record its language in the reading’s `language` field and write the explanation in your own words. Register its domain, map its direct dependencies in [dependencies.json](../data/dependencies.json), and add practice and a transfer case in [teaching.json](../data/teaching.json). Keep the ID stable if the title or classification changes. A regional comparison belongs in [world.json](../data/world.json) when the same question can be investigated through several situated cases. Link the original meaning by ID. Document source limitations and avoid inferring coverage from a name alone.

## What the repository stores

| Record | Identity | Purpose |
|---|---|---|
| Domain | Stable lowercase ID | A subject or subfield with one optional parent. Its children are navigation choices. |
| Source book | Slug and pinned commit | A particular edition with credit, license and primary domain. |
| Chapter | Book slug and chapter ID | Source grouping in book order. |
| Section | Book slug and original module ID, such as `astronomy-2e/m59789` | Objectives, summary or excerpt, definitions and practice material. |
| Concept | Unique source entry ID | One contextual definition. A term can appear with different meanings in different disciplines. |
| [Field note](../data/field-notes.json) | HKO concept ID | An original definition with a reading. The external author is responsible for the reading only. |
| [Comparative inquiry](../data/world.json) | Question ID and existing concept IDs | A cross-field question with cases situated in a place, community or period. |
| [Language observation](../data/languages.json) | WALS variety ID and feature ID | A source-coded observation linked to a concept for that feature. A missing pair is unobserved in this extract. |
| [Education field](../data/field-review.json) | Four-digit ISCED-F code | A worked example, an unmatched area or a scope decision. [hko-breadth](SWARM.md#maintain-the-external-review) checks the source, the fit of the example and the next open task. |
| Source question | Section ID and local question ID | A question with a written answer or a single correct option from the book. |
| Teaching method | Stable activity ID | Observable product, guided questions, independent exercise and assessment criteria. |
| Skill | Stable lowercase ID | One observable act, method, worked example, independent check, pass criterion and sources. |
| Goal | Stable lowercase ID | One interpretation of a question, its scope, aliases and five cumulative sets of targets. |
| Learner evidence | Local profile and skill ID | Status, evidence time, optional notes, quiz history flags, suggested prerequisite IDs and latest usefulness rating. |

Use the [book schema](../schema/book.schema.json), [reference schema](../schema/reference.schema.json), [learning pack schema](../schema/pack.schema.json) and [profile schema](../schema/profile.schema.json). The JSON files are the materialized data. The in-memory maps, book search index and compressed browser copy can all be rebuilt. No external graph database is required.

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

## The concept graph

A [directory entry](../data/concepts.jsonl) groups definition IDs by normalized term. Normalization supports lookup, including case and punctuation variants. A **node** represents one source meaning. The [JSON Lines files](../data/graph/) are split by top-level field. Each line follows the [node schema](../schema/node.schema.json). Look up a node with `node hko.js graph violin --json` and see its source and exercise with `node hko.js study violin --json`. Pass an ID instead of a term to select a particular sense.

| Attribute | How to interpret it |
|---|---|
| `id`, `term` | Stable source locator and display label. OpenStax combines book, module and local concept IDs. Additional references use prefixed entry IDs. |
| `domain` | Primary field ID from the [hierarchy](../data/packs/fields.json). [Classification](../data/classification.json) assigns every book chapter a field and allows entry-level overrides. Reference entries carry their own fields. |
| `requires`, `why` | IDs of explicitly mapped conceptual prerequisites and the reason they help with the task. An author records them in [dependencies](../data/dependencies.json). These are independent of assessed skill requirements. |
| `scope` | A short, observable task for an explicit foundation. It sets a boundary for this plan and is available as an optional refresher. |
| `suggested` | The source’s first broader category, only if the comparison exercise uses it. This preparation is optional. Mentions stay outside the dependency graph. The builder rejects cycles. |
| `depth`, `basis` | Number of dependency steps and how the number was obtained. An absent mapping can leave depth unknown. |
| `links` | Directed pairs of relationship and destination ID. The builder retains one relationship per target, with explicit prerequisites first. Reverse lookups are derived. |

### Correcting a source meaning

Keep the imported record and its ID intact. If a glossary and an explanation disagree, check the exact edition, identify the affected sense and follow the reasoning in the full chapter. For example, the semiconductor glossary swaps the carriers associated with [donors and acceptors](SOURCES.md#corrections-and-clarifications). The chapter traces an electron moving in opposite directions in the two cases.

Add a [correction](../data/errata.json) keyed by source ID. Copy the exact imported wording into `original`, give a scoped replacement in `definition`, explain the change in `note` and supply a precise HTTPS link in `evidence`. The [loader](../lib/errata.js) verifies the original wording before applying the replacement. Check the related prerequisites, examples, comparison tasks and quiz feedback against the corrected meaning. Rebuild the graph and offline app with `npm run refresh`.

### Computing depth

The value belongs to the source meaning and remains the same for every learner. An explicitly declared starting point has `depth = 0` and `basis = foundation`. Otherwise take one plus the largest depth among its dependencies. Use `mapped` for explicit chains. Use `estimate` if a suggestion leads back to a known starting point. Use `minimum` if a proposed chain reaches a meaning with unknown prerequisites. That number counts visible steps, provisionally treating an unknown end as zero. It is a lower bound **conditional on the proposed edges being correct**. An unmapped node with no proposed prerequisites has `depth = null` and `basis = unknown`. No depth measures intelligence, grade, learning time or personal mastery.

![A mapped depth of three for violin and a separate link to sound](../assets/depth.svg)

For skills the same longest-chain rule applies, taking the minimum depth within each group of valid alternatives before taking the maximum across groups. A learner may follow a different valid route using their own evidence. The five outcomes for a goal specify what the learner wants to accomplish.

### Reviewing a new connection

1. Check the definition in its original source. Resolve ambiguous terms first. Look at [memory in two domains](https://marcinb-pwr.github.io/hko/#search=memory). Correct an exceptional entry in `classification.entries` when its chapter is too broad.
2. Ask whether the learner could explain the target without the candidate prerequisite. If they could, choose a reading, comparison or application. For an explicit dependency, add the target and its parents to `data/dependencies.json`. For a starting point use an empty `requires` array and a `scope` task. For a dependent concept provide both `requires` and `why`. Write a concrete exercise that needs each direct parent. Check the [input schema](../schema/dependencies.schema.json).
3. Inspect the kind. `broader` and `narrower` record lexical relations. `mentions`, `same-label`, `same-section`, `same-chapter` and `referenced-by` help discovery. `compare` points to a [worked source pair](../data/comparisons.json). An `application` uses an [exercise shared by a field](../data/bridges.json). A generic exercise or automatic mention can be a poor fit for a particular entry. Test it with concrete examples before using it as a lesson.
4. Run `npm run refresh` and `node --test`. The [builder](../scripts/connect.js) and [validator](../lib/graph.js) check target IDs, prerequisites, depth and links. Review the diff, the generated atlas and the study task. Link coverage is a structural check. It cannot verify the relevance of every connection.

### A worked prerequisite review

Consider a [part-of-speech tagger](https://marcinb-pwr.github.io/hko/#node=oewn-06590092-n). A learner needs both the idea of attaching labels to text and the idea of a word class. The following entries are excerpts from the dependency file. The two intermediate parent entries are in that file too.

```json
{
  "oewn-03086983-n": {
    "requires": [],
    "scope": "Recognize a machine that processes information by following instructions."
  },
  "oewn-06590092-n": {
    "requires": ["oewn-06589761-n", "oewn-06328457-n"],
    "why": "Tag “book” in “book a room” and “a good book” and explain why the program should assign different word classes."
  }
}
```

- **Remove one parent at a time.** Knowing tagging alone leaves the label type unspecified. Knowing word classes alone leaves the program’s job unexplained. Keep both. A nearby sense tagger assigns meanings instead and belongs outside this required sequence.
- **Check the full route.** Run `node hko.js route "part-of-speech tagger"`. Grammar appears on a shared branch exactly once. Adding grammar again as a direct parent would duplicate an existing path. The validator rejects these redundant links, circular dependencies, missing tasks and links between identical normalized labels.
- **Check the learner view.** For an ordinary mapped comparison, the first source is available as `compareWith` and any other direct sources as `compareAlso`. An explicit two-source comparison retains its own question and answer. The full checklist includes all prerequisite branches in either case.
- **Try a near miss.** Test the task with a word that keeps the same class in two contexts. Decide whether the explanation and answer still work. Record progress only for the chosen meaning.

The [plan directory](https://marcinb-pwr.github.io/hko/#plans=all) and [coverage table](COVERAGE.md#prerequisites-by-field) use the same calculation. Build each default plan with an empty learner profile, then count the activities before the three goal activities. A positive count qualifies the plan. A depth-one target with only optional refreshers stays available through normal search. Counts describe the curriculum structure. Establishing that it improves learning requires trials with learners.

### Finding what you can study next

Search [plans that use gravity](https://marcinb-pwr.github.io/hko/#plans=all&q=gravity). The directory looks first at the target label, then at the labels of its direct prerequisites. The cards show which concept matched under **Builds on** when the title differs. A mention, a distant ancestor or an optional category alone does not qualify. The field filter applies to the target. The check filter applies to assessments of that target. The URL fragment stores the filters, so you can share a search without exporting your profile.

For example, the [tides plan](https://marcinb-pwr.github.io/hko/HKO.html#plan=astronomy-2e-m59789-0e714fd92f75) has depth two. Force and mass are available as refreshers. Gravity is the first activity. Passing the tides check takes you to the calculation about three markers. On another plan gravity will still be available unless the learner has separate evidence for it.

### Keeping progress specific to a meaning

Self-assessed concept practice stores a stage from one to three in `profile.study[entryId]`. Recall the idea, distinguish it from a neighbor, then apply it to a new case. Other senses of the word keep their own progress. Completing a practice sequence leaves the skill evidence unchanged.

## Teaching methods

**Choose the evidence first.** Ask what the learner should be able to produce or demonstrate on a new case. That answer determines the method. Put the subject in the field hierarchy, conceptual prerequisites in the graph and the method on the activity. A learner can explain a physical law at one depth and calculate with it at the same depth. A goal can combine several activities. For instance, the investing path uses calculation for the effect of fees, then decision making for the household policy.

| Method ID | Choose it when the learner must… | Decisive evidence |
|---|---|---|
| `distinguish` | Separate similar cases | One consistent criterion and the detail that changes the classification |
| `explain` | Account for a result | A supported chain of causes or rules and a prediction under a change |
| `calculate` | Obtain a quantity | Inputs, working, units or counts, and a check of the result |
| `perform` | Carry out a repeatable task | An observed attempt, checkpoints and independent repetition |
| `decide` | Choose under constraints | Feasible alternatives, trade-offs and a condition that reverses the choice |
| `prove` | Establish or refute a claim | Justification of each inference, or a valid counterexample |
| `evaluate` | Judge whether a claim is supported | A rival explanation and a conclusion limited to the evidence |
| `create` | Make something for an intended effect | A prototype and a revision informed by feedback or comparison |
| `diagnose` | Correct a mismatch | The first divergence, a test separating causes and verification after the fix |

These categories organize work. They say nothing about a learner’s supposed learning style. **Compare** can mean several things. Comparing two interest calculations to find an error calls for diagnosis. Ranking two offers under the same constraints calls for a decision. If the task requires both, split it into activities and connect them only if one is needed for the other.

### How HKO chooses

1. An authored goal specifies its primary `method`. The planner uses each skill’s own method when proposing the next step. The skill graph still determines order. Selecting a later skill in a shared link opens a preview and awards no evidence.
2. A source meaning may have a default worked problem and additional `variants`. A wording cue can suggest a different worked problem only when one exists for that meaning. The learner can select a method explicitly under **Apply**. The first two stages are shared within the meaning. The default unworked exercise is to compare an example with a near miss.
3. For an unfamiliar question, the [wording rules](../lib/methods.js) suggest an outcome and retain the matched phrase and other candidates. The rules use English phrases and can misread negation, context or a question with several aims. A question with no recognized cue starts with an editable explanation worksheet. This is a fallback, with no assertion about the topic. Choosing a method changes the five planning questions and the optional model request. The worksheet cannot certify competency.
4. An independent practice prompt uses the method’s general rubric. Check that the task is appropriate to the subject. For example, an empirical claim may require evidence evaluation instead of deductive proof. The atlas activity filter counts only worked cases. See [coverage by method](COVERAGE.md#teaching-methods).

### Authoring contract

The [method catalog](../data/methods.json) defines the product, three prompts, an independent task, a rubric and five planning stages. The [method schema](../schema/methods.schema.json) and tests keep the identifiers consistent across the pack, teaching and profile formats.

- In a [skill pack](../schema/pack.schema.json), give the goal a primary method and cover it on the default route. Give each skill its own method. Supply `example.prompt` and three distinct `example.steps` in the order of that method’s parts. Write the independent `check` around a different case. Use `passCriterion` to describe an observable result or a defensible rubric. Check the [chart draft](../examples/charts.json) for a complete example.
- In [concept practice](../data/teaching.json), use exact `entries`, a method, a `task` and an `answer`. Add a `transfer` pair with a different case and an answer. Change a condition that matters. Put additional methods in `variants` on that same record. A source entry has one default and at most one problem per method. Share a problem only if every selected definition supports it. Keep learner evidence separate for the individual entry IDs.
- The optional `experiment` field selects a built-in [illustrative model](../lib/experiments.js). The relative acceleration model takes the center acceleration out of all three readings. It illustrates the tidal effect without attempting a coastal forecast. The fictional loss model checks reserved cash and loss tolerance independently. It gives no investment advice. Imported data cannot provide executable code.
- For a skill quiz use `credit: "diagnostic"` unless choosing answers demonstrates the whole recognition task. Only a `distinguish` skill can specify `credit: "recognition"`. Specify the role even for an easy check. A correct answer to a diagnostic can still earn a milestone and show feedback. It leaves the independent task open.
- Older v1 drafts without any method fields can still be previewed. Unclassified quizzes are diagnostic. New generated drafts must identify the selected goal method. Partial migrations, mismatched experiments, unknown methods and repeated example steps fail validation.

### A test for a new application

Open [tides](https://marcinb-pwr.github.io/hko/HKO.html#plan=astronomy-2e-m59789-0e714fd92f75&method=calculate). Complete the calculation. Switch to **Evaluate evidence**. The gauge readings give way to a claim about a storm. The learner keeps the earlier stages, and the claim still needs a verdict. Switch back to the calculation and confirm it remains complete. The underlying depth and source ID must stay fixed.

Run `node --test tests/methods.test.js` for the data, evidence, application and example checks. Use `node hko.js methods` to list methods, `node hko.js route tides --type decide` to inspect a worked variant and `node hko.js outline "Planning an exhibition" --type create` for an independent worksheet.

## Personalized concept plans

The [planner](../lib/routes.js) takes a source entry ID, an outcome, a private profile and a choice about optional preparation. The web app, the downloaded file and the CLI use the same function. The planner has no network calls. Try this exercise with and without evidence.

```sh
node hko.js route violin
node hko.js route violin --known oewn-02883788-n
node hko.js route violin --level 2 --per-session 3 --json
node hko.js route memory
node hko.js route Amati --prepare
```

With a fresh profile the violin plan offers **musical instrument** as a refresher. It asks about **stringed instrument**, then **bowed stringed instrument**, then gives the learner three activities on **violin**. Knowing bowed strings lets the learner start with violin. A successful violin check goes directly to a worked application. A learner may reopen any skipped step. The connection to sound stays optional.

### Selecting an outcome

| Outcome | What counts | Sample task |
|---|---|---|
| 1 · Recall | Explain the selected meaning. | Describe a violin and give a distinguishing feature. |
| 2 · Distinguish | Show how the idea differs from a related idea, or compare sources. | Compare the violin with other bowed instruments. |
| 3 · Apply | Use it in an unfamiliar example and check the reasoning. | Does plucking a violin and bowing a cello change which one is the violin? |

The five exits on an authored goal describe a broader performance. A concept exercise can be much smaller. A record with no known dependencies still has a source and three practice prompts. Most use a common structure. The [teaching file](../data/teaching.json) supplies selected worked applications and optional checks. Every prompt should be checked against the source before use with students.

### How the planner chooses the next task

1. Resolve the meaning. The app first looks for an authored goal. A unique canonical term can open its study plan. Ambiguous words and terms extracted from a longer question are offered as choices. A lexical match in a question gives no evidence that one concept requires another.
2. Walk every mapped branch in prerequisite order, including each meaning once. A plan includes parallel branches even though depth measures only the longest one. Turning on **optional preparation** also includes the broader terms used for source comparisons and their supporting steps.
3. Attach a depth-zero foundation as a refresher beside its first use. The learner can request an exercise on it. A refresher alone earns no credit. For each other supporting concept the route asks for recall. For the target it includes the stages through the selected outcome.
4. Stop descending a branch when there is evidence of recall. Another unfinished branch may still need a shared foundation. A request to review a specific meaning reopens it even below a covered step. The plan distinguishes direct completion, skipped items and optional refreshers. It never writes an inference to the profile.
5. Offer the first pending activity. Group the remaining activities by the profile’s session size. Rebuild the plan after every action, so the learner can start at the goal and revisit missing foundations later. A finished plan has a null recommendation.

### Evidence and checks

The [profile schema](../schema/profile.schema.json) remains compatible with version 1. `study` stores the highest self-assessed stage for a meaning. `checkedTerms` stores a passed check’s versioned ID for that meaning. `reviewTerms` records explicit requests to practice. `applications` stores completed method IDs for each source meaning. A legacy stage-three entry with no method record covers the historical default for that source. The frozen `legacyApplications` map records exceptions to the original comparison task. Leave the map unchanged when adding a new problem. This keeps old comparison credit separate from a newly offered calculation or other task. `lastPlan` remembers the last target, outcome, method and preparation choice. The app rebuilds the checklist from the current graph when resumed. Quiz selections and skipped concepts are never persisted.

- A check requires every true statement and no distractor. Success covers recall and distinction only for the chosen meaning. A miss shows feedback without changing existing evidence. Changing the tested claim requires a new check ID.
- A directly passed or checked skill can support recall only where an explicit [teaching record](../data/teaching.json) names the source entry and explains why. Inferred skills do not transfer. Reopening a concept overrides this shortcut. Concept activity never grants credit in an assessed skill path.
- Reuse an exercise across sources only after confirming the meanings support the same problem and answer. Keep separate IDs for different senses. Mechanical resistance and electrical resistance require different reasoning. A word shared by music and hydrology does not make those meanings interchangeable.

Use the [teaching schema](../schema/teaching.schema.json) for structure. A complete `npm run refresh` rebuilds all dependent files. Run `node --test tests/routes.test.js` to simulate completion across the catalog, test optional preparation, try each nonempty answer subset and verify the evidence rules. These tests catch structural errors. They cannot establish that the proposed order improves learning.

## How to author a path for an unfamiliar X

1. **Keep the original question.** Write one observable outcome and state important assumptions. For “learn harmony”, composing a four-bar progression and recognizing a cadence need different evidence. Offer another interpretation if the distinction would materially change the path.
2. **Choose the right kind of evidence.** Explanation calls for a prediction. A procedure calls for a demonstration. A decision needs constraints and a sensitivity check. A proof needs stated premises. A creative task needs an intended audience, a work sample and a reasoned revision.
3. **Find source material.** Search the local library. Inspect the section in context and check its date. Add external references when the local content is incomplete. Keep examples original or attribute adaptations. Never invent a citation.
4. **Design the final task first.** Ask what the learner must do to pass it. For each proposed prerequisite, imagine a learner failing it. Keep the edge if that failure blocks this task. If the connection simply enriches the explanation, add a reading.
5. **Design smaller exits.** Each level adds an observable capability. Stop as soon as the learner’s objective is met. A higher level can pull in a new branch from another subject. No global age, grade or difficulty score is inferred.
6. **Create and test the pack.** Supply the lesson, a check that does not merely repeat it, an answer or scoring rubric, and evidence for the factual claims. Add a select-all diagnostic near the core task when a factual distinction can be tested. Give feedback for every option. If a wrong decision on a specific choice points to a direct prerequisite, add its skill ID as `review` on that choice. Test the link by making the mistake. Leave the field out when there is no clear connection.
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

The learner graph is sparse. Unknown means there is no evidence. The browser can offer an optional check for the deepest available uncredited goal target on the chosen path. It pauses that invitation while a missed or reopened skill needs attention. It never requires an exhaustive placement test. A self-assessed demonstration stores `passed`. A successful recognition check stores `checked`. Passing a diagnostic sets `quizPassed` and leaves the task uncredited unless the learner has already demonstrated it. An older `checked` entry for a diagnostic cannot substitute for that demonstration. A miss or manual correction stores `practice`. Notes alone give no credit.

Each time a plan is built, direct evidence supports a provisional inference down mandatory prerequisite links. A practice flag stops that inference. Inference from a recognition check stops before tasks outside recognition and explanation. Alternative routes cannot be inferred. No credits propagate upward to harder tasks, across similar words or to all members of a domain. Only the original evidence is stored. The learner can inspect the supporting task and reopen an inferred skill. A short quiz can overestimate ability. For consequential decisions require a separate demonstration and qualified review.

The three milestones recognize a first successful check, correcting an earlier miss and a self-assessed task shared across paths. No inferred skill earns a milestone. No streak expires.

### Choosing one next task

The same rule in [the learner planner](../lib/profile.js) chooses what appears first in the app, Markdown, JSON and the next study session.

1. Find the skills required for the selected goals. Apply direct and inferred evidence and keep explicit practice requests open.
2. Prioritize a practice task that can be attempted now, favoring a recent request when several are ready. If a practice task has gaps, follow its missing prerequisites. A missed choice can put one branch first. Satisfying the branch brings the learner back to the original task once its requirements are met.
3. Otherwise, start with the earliest unfinished milestone. Among tasks at that milestone, prefer a ready goal target to opening another branch. Break ties in graph traversal order.
4. Return one exercise with the reason, the relevant outcome and any skills for which this is the last missing prerequisite. Recompute after each change. A finished plan has a null recommendation.

For example, the [BB84 check](../data/packs/quantum.json) has two different kinds of mistakes. Missing the matching positions points to `bases`. Treating the sifted bits as a final key points to `qkd-goal`. Both an omitted true choice and a selected false choice count. The profile stores a deduplicated list of suggested prerequisite IDs in option order. It discards the raw answers. Suggestions cannot create edges, overwrite credit or force an unchosen alternative.

The `next` command returns just the recommended activity. Add `--json` for its object. A skill recommendation has a `kind` of `learn`, `foundation`, `prepare` or `practice`. A question outside the graph can get a provisional `reading` tied to a source objective or definition. These use word matching and carry no assessment or personalization. Selecting a source fixes the book and section. An uncertain match can return no exercise. Use `plan --json` to distinguish a completed path from an open question with `status: "outline"`.

## Evaluating the next step

**Primary signal.** Out of the skills a learner rated, how many were marked useful? Show both counts. In **My progress**, each skill contributes its latest rating once. Unrated tasks stay out of both counts. Too easy can offer a harder check. Too hard can offer a prerequisite to reopen. The learner explicitly chooses any change to their evidence. Ratings remain in the local profile and its backup. There is no central analytics service.

**Pilot with people.** Ask a newcomer and someone with prior knowledge to bring their own questions. Let each try the suggested exercise unaided. Invite a rating and ask what was missing or redundant. For a missed check, watch whether the next step helps them solve a different problem using the same idea. A day later, try an unfamiliar example without the hints. Record the question type, rating and result only with permission. Keep the notes and profile private. Treat a useful rating as a report about fit. Delayed performance tests whether the learning transferred.

**Automated regression checks.** Run `node --test tests/recommendation.test.js`. For a scheduling change, write the expected next skill or `null` in [the scenario file](../tests/next-cases.json) before changing the planner. The suite also simulates accepting each recommendation from all 45 goal and level combinations, both fresh and after each nonempty selection on any single eligible quiz. It verifies readiness, prerequisite order, agreement with the first session, absence of repeated tasks and eventual completion. It checks that an exercise drawn from a selected section keeps its source. These cases are synthetic. They cannot establish learning gains or factual accuracy.

## Review and maintenance

- A **draft** is a local candidate. A **seed** is an included example. A **reviewed** pack needs a reviewer, date and notes. Do not equate any source’s reputation with independent review of a generated path.
- Keep the same skill ID only while the meaning and pass standard stay stable. Assign a new ID when the assessed performance changes. Use topic-specific IDs to avoid collisions between separate drafts. Evidence is local to one browser profile and is not isolated between people sharing it.
- Screen both the question and the resulting material. Exclude explicit sexual content and operational help for harm or illegal activity. Keep protective, historical or ethical education at an appropriate level. A keyword filter is incomplete, especially outside English. Do not deploy the local demo as an unattended child-facing service.
- For medicine, finance or law, distinguish educational scenarios from individual advice. For unresolved research, require the learner to distinguish measurement, assumptions and unresolved engineering. Identify what evidence would change a conclusion.
- Check every source against its claim. Work the numerical examples. Confirm that at least one novice and one experienced learner can reach a sensible next task. Look for an unnecessary prerequisite and a missing bridge between subjects. Record corrections and rerun `node hko.js validate`, `npm run refresh` and `node --test`.

## What the earlier experiment taught us

The supplied April 2026 master contains 12,245 unique IDs, 50 domains and 12,122 prerequisite references. It has 130 roots and seven topics with multiple prerequisites. Only 50 references cross domains. Tier counts from zero through four are 970, 1,602, 5,718, 3,955 and zero. The provided ingestion script required a child’s requirements to equal the single parent ID, even though its generator allowed extra prerequisites. Its issue file reported 23 mismatches. An old visualization also combined similarity scores and requirements in a limited neighbor list.

HKO keeps those original files out of the product. A local `audit` checks the master for malformed records, duplicate IDs, missing links and cycles. A local `search` returns candidates, and `outline --topic` preserves mandatory and alternative groups. No old edge automatically becomes learner evidence or a required skill. A full local master is unnecessary for normal use.
