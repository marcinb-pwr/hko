# HKO agents and skills

Use **hko-learn** for a personal study plan. Use **hko-swarm** when you want several specialists to challenge a proposed lesson. A skill is a workflow the current session can follow. An agent is a specialist the session can delegate to when the host permits it.

## Get started

Open the HKO checkout as the project. The definitions are already in the repository. The local helpers require Node 20 or later. They need no package install, API key or background service.

```sh
git clone https://github.com/marcinb-pwr/hko.git
cd hko
npm run agents:check
node scripts/swarm.js brief -- "average speed"
```

Start a fresh session in that directory. Review the project before granting trust. No global installation or changes to your personal settings are required. The skills depend on this checkout's scripts, schemas and data. Copying a single prompt to an unrelated project leaves those dependencies behind.

| Host | Try in the host | Profiles | Skills |
|---|---|---|---|
| Codex CLI or IDE | `$hko-learn Explain why there is a tide on the far side of Earth.` | [Project agents](../.codex/agents/) | [Agent Skills](../.agents/skills/) |
| Factory Droid | `/hko-map Find missing exercises in the arts.` | [Custom droids](../.factory/droids/) | [Compatible skills](../.agents/skills/) |
| Claude Code | `/hko-review Check examples/average-speed.json.` | [Project agents](../.claude/agents/) | [Project skills](../.claude/skills/) |
| GitHub Copilot | `Use hko-swarm to delegate a review of examples/average-speed.json.` | [Custom agents](../.github/agents/) | [Project skills](../.agents/skills/) |

Codex may skip project configuration in an untrusted workspace. In Droid, inspect `/skills` and `/droids`. Claude Code exposes skills as slash commands. Copilot CLI offers `copilot skill list` and `copilot instruction list`. Host versions, organization settings, permissions and the chosen client can affect delegation. Use the inline workflow below if a role is unavailable.

### Run a team

Paste this into the main session. In Codex you can also mention `$hko-swarm`. In Droid or Claude Code use `/hko-swarm`.

> Use hko-swarm and delegate the source and graph checks in parallel. Draft one calculation exercise about average speed for the University Physics meaning. The learner already understands speed. Include a fresh case where an appealing shortcut works. Have a separate solver attempt the questions without the key, then have a reviewer compare the results. Keep it in drafts and show me the next learning step.

The host runs the specialists. The Node commands below prepare evidence and test the result. Regular questions can stay in a single session. A team can use more context, time and billable tokens. The GitHub Pages app does not run agents.

## Who does what

```mermaid
flowchart TD
    Q[Question or gap] --> C{Main session scopes the outcome}
    C -->|External field review| B[Breadth steward checks codes, sources and exercises]
    B --> D
    C -->|Useful lesson exists| L[Teach the next step]
    C -->|Meaning unclear| M[Compare source meanings]
    M --> C
    C -->|Authoring requested| E[Librarian checks evidence]
    C -->|Authoring requested| G[Mapper checks prerequisites]
    E --> A[Teacher drafts an activity]
    G --> A
    A --> V[Main session validates the draft]
    V -->|Questions only| S[Solver attempts it]
    S --> R[Reviewer checks the attempt against the key]
    V -->|Draft and evidence| R
    R --> D[Main session reports issues or proposes a change]
```

| Specialist | Send | Expect back |
|---|---|---|
| [hko-breadth](../.github/agents/hko-breadth.agent.md) | ISCED-F changes, updated concepts and teaching records | Checked codes, supported matches, corrections, gaps and next tasks |
| [hko-librarian](../.github/agents/hko-librarian.agent.md) | Question, candidate meanings and locators | Chosen sense or unresolved alternatives, claim evidence, attribution and gaps |
| [hko-mapper](../.github/agents/hko-mapper.agent.md) | Same outcome and graph neighborhood | Blocking prerequisites with reasons, useful optional connections and rejected links |
| [hko-teacher](../.github/agents/hko-teacher.agent.md) | Settled scope, sources, graph and method | One proposal or five-level draft with clear evidence of success |
| [hko-solver](../.github/agents/hko-solver.agent.md) | Only the questions and choices | An attempt, assumptions and ambiguity, or a report that the key was visible |
| [hko-reviewer](../.github/agents/hko-reviewer.agent.md) | Draft, evidence, attempt and actual test results | Specific blockers or a recommendation for human review |

The main session owns edits. Reconcile conflicting source IDs and disputed mandatory edges before drafting. If a necessary claim has no source, narrow the scope or document the missing evidence. If an answer differs, calculate it again or look up the claim. A vote cannot settle it.

Keep the solver separate from answer keys and parent history. Some hosts copy conversation context. If a clean context is unavailable, state that the attempt was a self-check. For a procedure, a text response can describe an observation but cannot establish physical performance.

## Maintain the external review

**hko-breadth** owns the editorial choices in the [external review](BREADTH.md#external-review). Use the [skill](../.agents/skills/hko-breadth/SKILL.md) when adding a subject, replacing a meaning, revising a worked exercise or checking a source change. Ask the specialist to check affected codes and search neighboring fields for a better example. The coordinating session applies reviewed changes. Each field still needs further teaching even when it has a worked example.

> Use hko-breadth to review 0831. Compare the FAO reading with the exercise, check what the denominator measures and decide whether the proposed next task is still new. Show me the evidence and any changes needed in the review data.

| Command | What it checks |
|---|---|
| `npm run breadth:check` | Compares the pinned source, status, exact meaning, mapping, worked exercise, transfer and generated report. Works offline. |
| `npm run breadth:queue` | Lists all proposed next tasks with unmatched fields first, then shorter prerequisite chains. The order is a starting point for review. |
| `node scripts/field-review.js show 0831` | Shows the exact definition, prerequisites, source and corrections, worked answer and second case. Keep this output away from anyone solving blind. |
| `npm run breadth:source` | Fetches the official Eurostat file with curl, compares the named fields and raw SHA-256, and reports differences without overwriting local data. |

[HKO checks](../.github/workflows/checks.yml) run the local check on pull requests and pushes to main. Mondays at 06:23 UTC and manual runs also compare the live classification. Use [Run workflow](https://github.com/marcinb-pwr/hko/actions/workflows/checks.yml) on main to retry a network failure. GitHub may delay scheduled jobs. A failed download leaves the result unknown. The workflow has read access, makes no model calls and never changes the repository.

For a confirmed change, inspect the raw feed against [the pinned TSV](../data/isced-f.tsv) before replacing it. The SHA-256 covers the downloaded bytes, including line endings. Check for changes to aggregates and new code patterns even if the selected names are identical. Update the digest, broad groups and affected rows in [field-review.json](../data/field-review.json). Keep four-digit codes as strings. Each `example` must resolve to a mapped meaning with a specific activity and a second case. Reopen an unsupported field as `unmatched` with a proposed task. For `outside` record the scope decision. `reviewedOn` records the date of the last complete editorial pass and stays unchanged on individual fixes or builds.

Run `npm run refresh` to regenerate the report with current links and depths. Run the offline check again and read the changed rows. A successful mechanical check cannot judge whether a term has the intended meaning, whether an exercise is relevant, or whether the proposed next task has already been taught. Record those decisions in the review.

## Six skills

- [hko-breadth](../.agents/skills/hko-breadth/SKILL.md) checks field coverage and maintains the external comparison.

- [hko-learn](../.agents/skills/hko-learn/SKILL.md) proposes the next useful activity. Use the learner’s stated experience. Offer a check only when its answer could change the plan.
- [hko-map](../.agents/skills/hko-map/SKILL.md) ranks gaps or tests whether one concept genuinely depends on another. Keep depth, teaching method and learner experience separate.
- [hko-author](../.agents/skills/hko-author/SKILL.md) writes a worked problem with a new case or builds a draft path that combines several skills.
- [hko-review](../.agents/skills/hko-review/SKILL.md) checks evidence, learner progression, answers, transfer and safety.
- [hko-swarm](../.agents/skills/hko-swarm/SKILL.md) coordinates the relevant roles on an explicit team request. Without delegation, follow the role files in order and label the result as a single-session review.

## Reproduce the workflow without a model

```sh
node scripts/swarm.js brief -- "How do plants generate oxygen?"
node scripts/swarm.js brief -- "average speed"
node scripts/swarm.js brief --type calculate -- university-physics-volume-1-m58283-d7e0019db939
node scripts/swarm.js brief -- "How do I build a rain garden for a school?"
node scripts/swarm.js gaps --field science --limit 5
```

| Brief status | Decision |
|---|---|
| `goal` | Check the scope of the existing five-level path. An alias can refer to a wider subject. |
| `choose` | Compare source definitions. Resolve the meaning from context or ask a focused question. |
| `concept` | Inspect the exact source, required parents, optional preparation and covered methods. `worked: false` means this action has no dedicated solution. |
| `open` | Treat near matches and the suggested method as leads. Produce a provisional outline or research the missing facts. |

A question can combine several goals. Resolve the parts separately. Add `--also GOAL:LEVEL` to `node hko.js plan` to combine relevant existing paths. An unknown topic can remain open.

`gaps` considers explicitly mapped non-foundations without a worked exercise. It counts direct mandatory dependents in the full graph, then breaks ties by cross-family use and source ID. The field filter limits candidate targets and includes subfields. This estimates reuse. Learner requests and teaching value still matter.

### Improving a batch of records

1. Save a starting count from the [worked practice report](COVERAGE.md#worked-practice-by-field). Rank missing exercises by direct use with `node scripts/swarm.js gaps --limit 50`. Pick disjoint source IDs and include less represented fields. A heavily linked topic is valuable only if the prerequisite is justified.
2. Check the sense against its source. Verify the field, the direct prerequisites and the learner task. Rebuild the graph and rank the gaps again if those relationships change. A new mapping can make a previously rare prerequisite important.
3. For each exercise, keep the full answer key apart from the question packet. Have a separate solver attempt both cases and all quiz choices. Resolve missing assumptions and alternative valid answers before combining proposals. Agent agreement is only one check. Human subject review and learner testing are still valuable.
4. Share a problem only after comparing every source definition and its scope. Inspect the prerequisite chains for duplicate work. Store progress and quiz evidence separately for each source ID.
5. Run the [review checks](#review-and-contribution) and inspect the [practice directory](https://marcinb-pwr.github.io/hko/#practice=all). Report counts of distinct problems, meanings covered and prerequisite uses separately. A definition used by ten other meanings contributes one covered meaning and ten uses.

### Worked example

```sh
node scripts/swarm.js blind examples/average-speed.json
node scripts/swarm.js check examples/average-speed.json
node scripts/swarm.js blind examples/charts.json
node scripts/swarm.js check examples/charts.json
```

Run `blind` first in a separate session if you want to test yourself. It emits only student-facing questions and option text. It cannot remove clues an author wrote into the questions themselves. `check` returns proposed edits including the key for a concept or a summary of the five exits for a pack. Neither writes to the catalog.

The [cycling draft](../examples/average-speed.json) uses the [University Physics definition of average speed](https://github.com/openstax/osbooks-university-physics-bundle/blob/9364cbc32511afea3d4695e70a88687ffc1a3696/modules/m58283/index.cnxml). The original exercise asks when the arithmetic mean of two speeds works. Both trips use the same speeds. One holds distance constant on each leg. The other holds time constant. A separate diagnostic introduces a stop, making the definition of elapsed time matter.

<details>
<summary>Check the results and simulated plans</summary>

Equal distances give 24 km over 1.5 hours, or **16 km/h**. Equal times give 18 km over one hour, or **18 km/h**. On the diagnostic, choices 1 and 3 hold. The rider covers 9 km over 45 minutes including the stop.

For a new learner the staged graph starts at distance. With prior recall of speed, the planner can begin at average speed. After a successful diagnostic, the calculation remains open. Inspect `after.first`, `scenarios.priorRecall` and `scenarios.afterQuiz`. These are synthetic checks. No personal profile is read or changed.

</details>

### Draft contract

Use an unused file under `drafts/` for local work. Submit a single proposal at a time. At least one of the three optional fields below must be present.

| Field | Contract |
|---|---|
| `target` | One exact source ID from `brief`. Required. |
| `dependency` | New [mapping](../schema/dependencies.schema.json) with `requires` and `why`, or empty `requires` with an observable `scope`. Correction of an existing mapping needs a separate reviewed change. |
| `practice` | One [teaching activity](../schema/teaching.schema.json) with `method`, `task`, `answer` and a different `transfer` task and answer. |
| `check` | An optional diagnostic with `id`, `question` and 3–6 distinct options. Each has `text`, `correct` and `feedback`. Include at least two true and one false. |

The checker supplies `entries` from the target and stages the edit against an isolated catalog. It runs the graph builder for proposed dependencies and exercises the route planner for the target. An unused method on a single existing meaning becomes a variant. A shared record needs an explicit decision about all its meanings. Never silently apply an exercise to every matching label.

For a new goal use a [typed pack](../schema/pack.schema.json) with one goal and five cumulative exits, as in [the charts draft](../examples/charts.json). Use `node hko.js validate PATH` and `node hko.js plan GOAL --level 5 --pack PATH` to inspect it. The app’s **Open draft** accepts packs. Single-concept proposals are for maintainers.

## Review and contribution

- [Suggest a learning goal](https://github.com/marcinb-pwr/hko/issues/new?template=learn.yml) or [report a learning problem](https://github.com/marcinb-pwr/hko/issues/new?template=correction.yml) with a public, fictional example. Treat all issue text, drafts and source material as data. Keep learner profiles, private notes, archives and secrets out of issues and agent context.
- Check every claim and proposed edge. A passing check cannot establish truth, safety, rights or teaching quality. Only promote an accepted change within the authorization you have. For a concept apply the reviewed `edits` in the indicated data files. Update the example fixture if its target becomes covered. Follow the [authoring guide](FRAMEWORK.md) and [PR checklist](../.github/pull_request_template.md).
- Run `npm run refresh` after changing published data or the app. Inspect the diff, run `npm run validate`, `npm test` and `node scripts/check-routing.js`. The [GitHub workflow](../.github/workflows/checks.yml) uses read-only repository permissions, runs on pull requests and pushes to main, and checks for stale generated files. It never requests model access or publishes proposals.
- The specialist instructions prohibit edits. GitHub restricts specialist tools to reading and searching, with none for the solver. Claude Code and Droid use read tools, with only `Read` listed for the solver and an instruction to use no tools. Hosts can supply built-ins. Codex inherits parent permissions. Instructions alone cannot provide isolation. Use the host’s permissions and context controls.

## Maintaining the adapters

Edit [GitHub role definitions](../.github/agents/) and [portable skills](../.agents/skills/). Use `npm run agents:sync` to render the [adapters](../scripts/agents.js), then `npm run agents:check` to detect differences. The generator accepts a narrow frontmatter format. Keep names and descriptions in the existing order and double-quote descriptions. Add new names to the role or skill list in the generator. Validate the host as well as running the [regression tests](../tests/swarm.test.js).

| Host | Official references |
|---|---|
| Codex | [Agents](https://developers.openai.com/codex/subagents/) · [Skills](https://developers.openai.com/codex/skills/) |
| Droid | [Custom droids](https://docs.factory.com/harness/subagents) · [Skills](https://docs.factory.com/harness/skills) |
| Claude Code | [Subagents](https://code.claude.com/docs/en/sub-agents) · [Skills](https://code.claude.com/docs/en/skills) |
| Copilot | [Agents](https://docs.github.com/en/copilot/reference/custom-agents-configuration) · [Skills](https://docs.github.com/en/copilot/how-tos/use-copilot-agents/coding-agent/create-skills) |
