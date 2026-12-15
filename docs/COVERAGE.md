# Coverage by field

The [concept directory](../data/concepts.jsonl) groups 19248 source definitions into 16620 distinct normalized labels from 34 sources. 1473 labels occur in multiple sources, including 366 across publishers. A shared spelling can hide different meanings. These counts do not measure independent confirmation.

The [graph](../data/graph/) contains 44373 directed links. 13790 go between different field IDs, including 6978 crossing top-level families. 9716 definitions have at least one link to another field. The links include 6074 mapped prerequisite edges and 3614 cross-field exercises. A source and target pair is counted once per direction.

**Depth coverage** · 156 scoped foundations, 5115 other mapped definitions, 5396 estimates, 0 provisional lower bounds and 8581 unknown. The 5271 mapped meanings span 4545 distinct labels. [Calculation and limitations](FRAMEWORK.md#the-concept-graph).

## Personalized study plans

Every source meaning supports a three-stage self-study plan. 5115 have explicit prerequisites and 156 are mapped starting points. For 5396 others the learner may opt into preparation using broader source categories. 8581 have no established prerequisite depth. Links inferred from wording stay outside depth calculations.

The [teaching material](../data/teaching.json) includes 58 optional checks covering 84 meanings, 587 worked applications for 709 meanings, and 8 links from authored skills to 25 meanings. Some definitions use the same exercise. Other applications are general prompts with a self-check. [How a plan works](FRAMEWORK.md#personalized-concept-plans).

## Worked practice by field

[Browse worked problems](https://marcinb-pwr.github.io/hko/#practice=all) by field, activity and quick check. Each row counts source meanings with explicit prerequisites. The last two columns count how many times other meanings directly require one of these targets, grouped by the field of the prerequisite. A single prerequisite can support many plans. Foundations, optional reading and inferred links are excluded.

| Field | Mapped targets | With worked practice | Missing practice | Direct uses | Uses with practice |
|---|---:|---:|---:|---:|---:|
| [Agriculture, food and forestry](https://marcinb-pwr.github.io/hko/#practice=agriculture) | 22 | 22 | 0 | 13 | 13 |
| [Arts](https://marcinb-pwr.github.io/hko/#practice=arts) | 134 | 26 | 108 | 150 | 120 |
| [Computing](https://marcinb-pwr.github.io/hko/#practice=computing) | 130 | 18 | 112 | 134 | 114 |
| [Education and learning](https://marcinb-pwr.github.io/hko/#practice=education) | 44 | 15 | 29 | 42 | 40 |
| [Engineering](https://marcinb-pwr.github.io/hko/#practice=engineering) | 95 | 37 | 58 | 59 | 54 |
| [Evidence and inference](https://marcinb-pwr.github.io/hko/#practice=inquiry) | 10 | 10 | 0 | 28 | 28 |
| [Health and wellbeing](https://marcinb-pwr.github.io/hko/#practice=health) | 18 | 18 | 0 | 13 | 13 |
| [Humanities](https://marcinb-pwr.github.io/hko/#practice=humanities) | 35 | 10 | 25 | 20 | 11 |
| [Language](https://marcinb-pwr.github.io/hko/#practice=language) | 134 | 19 | 115 | 138 | 100 |
| [Mathematics](https://marcinb-pwr.github.io/hko/#practice=math) | 489 | 69 | 420 | 482 | 350 |
| [Natural sciences](https://marcinb-pwr.github.io/hko/#practice=science) | 1872 | 232 | 1640 | 1777 | 1639 |
| [Practical skills](https://marcinb-pwr.github.io/hko/#practice=practice) | 16 | 16 | 0 | 7 | 7 |
| [Society and decisions](https://marcinb-pwr.github.io/hko/#practice=society) | 2116 | 217 | 1899 | 1732 | 1564 |
| **Total** | 5115 | 709 | 4406 | 4595 | 4053 |

Of the 4406 targets still missing worked practice, 412 serve as prerequisites. The most frequently required gap has 2 direct dependents. Run `node scripts/swarm.js gaps --limit 10` to see which additions would support the most other meanings. These counts measure the availability of exercises. Learner outcomes require separate evaluation.

## Teaching methods

The 78 skill examples and 587 concept problems are separate collections. Every concept problem includes another case with feedback. 17 source meanings offer more than one worked method. The rightmost column counts meanings in the plan directory. A meaning can appear in more than one row. General practice prompts are excluded. [How methods work](FRAMEWORK.md#teaching-methods).

| Method | Skill examples | Concept problems | Source meanings | Plans in directory |
|---|---:|---:|---:|---:|
| [Tell cases apart](https://marcinb-pwr.github.io/hko/#practice=all&method=distinguish) | 13 | 166 | 199 | 129 |
| [Explain how it works](https://marcinb-pwr.github.io/hko/#practice=all&method=explain) | 7 | 124 | 171 | 124 |
| [Calculate a result](https://marcinb-pwr.github.io/hko/#practice=all&method=calculate) | 21 | 133 | 173 | 115 |
| [Perform a task](https://marcinb-pwr.github.io/hko/#practice=all&method=perform) | 10 | 14 | 14 | 11 |
| [Make a decision](https://marcinb-pwr.github.io/hko/#practice=all&method=decide) | 4 | 22 | 27 | 17 |
| [Build a proof](https://marcinb-pwr.github.io/hko/#practice=all&method=prove) | 6 | 5 | 13 | 13 |
| [Evaluate evidence](https://marcinb-pwr.github.io/hko/#practice=all&method=evaluate) | 10 | 75 | 87 | 60 |
| [Create and revise](https://marcinb-pwr.github.io/hko/#practice=all&method=create) | 5 | 29 | 29 | 19 |
| [Diagnose a problem](https://marcinb-pwr.github.io/hko/#practice=all&method=diagnose) | 2 | 19 | 21 | 18 |

## Prerequisites by field

**4077 plans** include at least one prerequisite activity before the target for a new learner. These span 3635 distinct labels. They add 9446 activities across all default plans. Shared lessons count once per plan. Your progress can shorten a plan.

Each definition belongs to one of four groups. Foundations specify a starting task. Mapped targets list required concepts. Optional targets propose a broader category. Unknowns have no recorded starting point. The “With prior activity” column is a subset of mapped targets, excluding those with only inline refreshers. The last column counts direct prerequisite links to a different top-level field.

| Field | Definitions | Foundations | Mapped targets | With prior activity | Optional targets | Unknowns | Cross-field prerequisites |
|---|---:|---:|---:|---:|---:|---:|---:|
| Agriculture, food and forestry | 898 | 7 | 22 | 15 | 867 | 2 | 5 |
| Arts | 1313 | 10 | 134 | 119 | 1135 | 34 | 12 |
| Computing | 210 | 2 | 130 | 119 | 76 | 2 | 12 |
| Education and learning | 83 | 2 | 44 | 41 | 33 | 4 | 11 |
| Engineering | 2548 | 4 | 95 | 69 | 789 | 1660 | 63 |
| Evidence and inference | 12 | 0 | 10 | 9 | 0 | 2 | 8 |
| Health and wellbeing | 204 | 3 | 18 | 13 | 183 | 0 | 3 |
| Humanities | 1298 | 5 | 35 | 28 | 139 | 1119 | 20 |
| Language | 199 | 1 | 134 | 117 | 54 | 10 | 24 |
| Mathematics | 725 | 32 | 489 | 369 | 177 | 27 | 50 |
| Natural sciences | 4370 | 41 | 1872 | 1510 | 1124 | 1333 | 131 |
| Practical skills | 843 | 8 | 16 | 8 | 819 | 0 | 2 |
| Society and decisions | 6545 | 41 | 2116 | 1660 | 0 | 4388 | 151 |
| **Total** | 19248 | 156 | 5115 | 4077 | 5396 | 8581 | 492 |

## Field breakdown

There are 5976 explicit broader-term links. Counts below include descendants. Terms may occur in multiple domains. Skills and paths count authored curricula only. A zero indicates a gap.

| Domain | Book sections | All definitions | Distinct labels | Skills | Paths using a skill |
|---|---:|---:|---:|---:|---:|
| **Agriculture, food and forestry** | 0 | 898 | 886 | 0 | 0 |
| ↳ Farming and forestry | 0 | 53 | 53 | 0 | 0 |
| ↳ Food and cooking | 0 | 845 | 833 | 0 | 0 |
| **Arts** | 0 | 1313 | 1237 | 6 | 1 |
| ↳ Design and architecture | 0 | 223 | 217 | 0 | 0 |
| ↳ ↳ Buildings and construction | 0 | 139 | 137 | 0 | 0 |
| ↳ Music | 0 | 630 | 607 | 6 | 1 |
| ↳ ↳ Music theory | 0 | 116 | 116 | 0 | 0 |
| ↳ ↳ Musical forms and genres | 0 | 187 | 186 | 0 | 0 |
| ↳ ↳ Musical instruments | 0 | 162 | 160 | 0 | 0 |
| ↳ ↳ Recording and production | 0 | 0 | 0 | 1 | 1 |
| ↳ ↳ Songwriting | 0 | 0 | 0 | 3 | 1 |
| ↳ Visual and performing arts | 0 | 460 | 445 | 0 | 0 |
| ↳ ↳ Dance | 0 | 99 | 97 | 0 | 0 |
| ↳ ↳ Visual arts | 0 | 361 | 348 | 0 | 0 |
| **Computing** | 79 | 210 | 209 | 4 | 1 |
| ↳ Cryptography | 0 | 0 | 0 | 4 | 1 |
| ↳ Software and information systems | 79 | 210 | 209 | 0 | 0 |
| ↳ ↳ Computer hardware | 0 | 52 | 52 | 0 | 0 |
| ↳ ↳ Programming | 73 | 135 | 134 | 0 | 0 |
| **Education and learning** | 42 | 83 | 80 | 0 | 0 |
| ↳ Teaching and learning | 29 | 69 | 67 | 0 | 0 |
| **Engineering** | 7 | 2548 | 2518 | 4 | 1 |
| ↳ Electrical engineering | 0 | 255 | 253 | 0 | 0 |
| ↳ Energy systems | 0 | 1691 | 1688 | 4 | 1 |
| ↳ ↳ Electricity supply and demand | 0 | 180 | 180 | 0 | 0 |
| ↳ ↳ Energy markets and policy | 0 | 142 | 142 | 0 | 0 |
| ↳ ↳ Energy use in buildings | 0 | 61 | 60 | 0 | 0 |
| ↳ ↳ Fossil energy resources | 0 | 220 | 220 | 0 | 0 |
| ↳ ↳ Renewable energy | 0 | 53 | 53 | 0 | 0 |
| ↳ Machines and mechanisms | 0 | 223 | 219 | 0 | 0 |
| ↳ Measurement and instrumentation | 7 | 351 | 340 | 0 | 0 |
| **Evidence and inference** | 0 | 12 | 11 | 3 | 4 |
| ↳ Environmental assessment | 0 | 11 | 10 | 1 | 1 |
| ↳ Systems thinking | 0 | 0 | 0 | 1 | 3 |
| **Health and wellbeing** | 6 | 204 | 201 | 0 | 0 |
| ↳ Medicine and care | 0 | 0 | 0 | 0 | 0 |
| ↳ Movement and sport | 0 | 204 | 201 | 0 | 0 |
| ↳ ↳ Sports and exercise | 0 | 204 | 201 | 0 | 0 |
| **Humanities** | 314 | 1298 | 1202 | 0 | 0 |
| ↳ History and archaeology | 258 | 806 | 749 | 0 | 0 |
| ↳ ↳ Early civilizations | 32 | 101 | 101 | 0 | 0 |
| ↳ ↳ Global history | 44 | 130 | 122 | 0 | 0 |
| ↳ ↳ Modern world history | 40 | 150 | 150 | 0 | 0 |
| ↳ ↳ US history | 136 | 395 | 392 | 0 | 0 |
| ↳ Literature | 0 | 155 | 155 | 0 | 0 |
| ↳ Philosophy and ethics | 48 | 271 | 245 | 0 | 0 |
| ↳ ↳ Ethics | 14 | 124 | 116 | 0 | 0 |
| ↳ ↳ Knowledge and reasoning | 11 | 41 | 41 | 0 | 0 |
| ↳ Religion and belief | 8 | 66 | 64 | 0 | 0 |
| **Language** | 132 | 199 | 198 | 14 | 2 |
| ↳ Discourse and editing | 127 | 0 | 0 | 2 | 1 |
| ↳ Linguistics | 5 | 199 | 198 | 12 | 2 |
| ↳ ↳ English grammar | 0 | 0 | 0 | 5 | 1 |
| ↳ ↳ Writing systems | 0 | 0 | 0 | 6 | 1 |
| ↳ ↳ ↳ Chinese characters | 0 | 0 | 0 | 4 | 1 |
| **Mathematics** | 286 | 725 | 665 | 17 | 5 |
| ↳ Algebra | 29 | 60 | 55 | 0 | 0 |
| ↳ Discrete mathematics | 27 | 29 | 29 | 0 | 0 |
| ↳ Functions and equations | 48 | 113 | 110 | 0 | 0 |
| ↳ Geometry | 19 | 108 | 101 | 0 | 0 |
| ↳ Logic and proof | 12 | 50 | 49 | 3 | 1 |
| ↳ Number theory | 11 | 0 | 0 | 9 | 1 |
| ↳ ↳ Elliptic curves and modular forms | 0 | 0 | 0 | 5 | 1 |
| ↳ Probability | 26 | 26 | 23 | 2 | 1 |
| ↳ Quantitative reasoning | 44 | 33 | 33 | 3 | 5 |
| ↳ Statistics and data analysis | 61 | 104 | 90 | 0 | 0 |
| ↳ ↳ Descriptive statistics | 10 | 58 | 54 | 0 | 0 |
| ↳ ↳ Statistical inference | 25 | 13 | 10 | 0 | 0 |
| **Natural sciences** | 621 | 4370 | 3858 | 13 | 3 |
| ↳ Astronomy and space | 145 | 371 | 346 | 0 | 0 |
| ↳ ↳ Galaxies and cosmology | 26 | 52 | 49 | 0 | 0 |
| ↳ ↳ Observational astronomy | 20 | 69 | 68 | 0 | 0 |
| ↳ ↳ Planetary science | 44 | 73 | 70 | 0 | 0 |
| ↳ ↳ Stellar physics | 45 | 88 | 87 | 0 | 0 |
| ↳ Biology | 92 | 1183 | 1165 | 7 | 1 |
| ↳ ↳ Animal anatomy and physiology | 34 | 551 | 545 | 0 | 0 |
| ↳ ↳ Ecology and conservation | 19 | 178 | 177 | 0 | 0 |
| ↳ ↳ Evolution and diversity | 23 | 255 | 254 | 0 | 0 |
| ↳ ↳ Metabolism | 0 | 0 | 0 | 1 | 1 |
| ↳ ↳ Photosynthesis | 3 | 36 | 34 | 6 | 1 |
| ↳ ↳ Plant science | 13 | 163 | 162 | 0 | 0 |
| ↳ Chemistry | 63 | 406 | 397 | 1 | 1 |
| ↳ ↳ Atomic structure and bonding | 22 | 164 | 156 | 0 | 0 |
| ↳ ↳ Physical chemistry | 19 | 123 | 123 | 0 | 0 |
| ↳ ↳ Solutions and equilibria | 16 | 75 | 75 | 0 | 0 |
| ↳ Earth and environmental sciences | 0 | 827 | 813 | 0 | 0 |
| ↳ ↳ Geology and landforms | 0 | 585 | 577 | 0 | 0 |
| ↳ ↳ Water and ice | 0 | 71 | 68 | 0 | 0 |
| ↳ ↳ Weather and atmosphere | 0 | 171 | 169 | 0 | 0 |
| ↳ Physics | 321 | 1583 | 1330 | 5 | 2 |
| ↳ ↳ Electricity and magnetism | 82 | 225 | 203 | 0 | 0 |
| ↳ ↳ Heat and thermodynamics | 30 | 126 | 109 | 0 | 0 |
| ↳ ↳ Mechanics | 93 | 312 | 257 | 0 | 0 |
| ↳ ↳ Modern physics | 54 | 326 | 300 | 0 | 0 |
| ↳ ↳ Optics | 33 | 159 | 141 | 0 | 0 |
| ↳ ↳ Plasma physics | 0 | 0 | 0 | 1 | 1 |
| ↳ ↳ Quantum information | 0 | 0 | 0 | 2 | 1 |
| ↳ ↳ Waves and sound | 26 | 104 | 80 | 0 | 0 |
| **Practical skills** | 0 | 843 | 830 | 10 | 2 |
| ↳ Crafts, trades and repair | 0 | 516 | 507 | 0 | 0 |
| ↳ ↳ Textiles and needlework | 0 | 350 | 345 | 0 | 0 |
| ↳ Home, travel and services | 0 | 327 | 323 | 0 | 0 |
| ↳ Spatial reasoning | 0 | 0 | 0 | 9 | 1 |
| ↳ ↳ Cube solving | 0 | 0 | 0 | 8 | 1 |
| **Society and decisions** | 1222 | 6545 | 5394 | 7 | 1 |
| ↳ Business and management | 477 | 2423 | 2046 | 0 | 0 |
| ↳ ↳ Accounting and reporting | 27 | 113 | 94 | 0 | 0 |
| ↳ ↳ Business ethics | 57 | 181 | 162 | 0 | 0 |
| ↳ ↳ Corporate finance | 46 | 236 | 221 | 0 | 0 |
| ↳ ↳ Entrepreneurship | 65 | 293 | 255 | 0 | 0 |
| ↳ ↳ Marketing | 136 | 923 | 835 | 0 | 0 |
| ↳ ↳ Organization and leadership | 131 | 584 | 552 | 0 | 0 |
| ↳ Economics | 195 | 830 | 740 | 0 | 0 |
| ↳ ↳ Financial markets | 27 | 176 | 165 | 0 | 0 |
| ↳ ↳ International economics | 34 | 134 | 123 | 0 | 0 |
| ↳ ↳ Macroeconomics | 62 | 247 | 220 | 0 | 0 |
| ↳ ↳ Microeconomics | 72 | 271 | 255 | 0 | 0 |
| ↳ Law and government | 196 | 862 | 728 | 0 | 0 |
| ↳ ↳ Intellectual property | 44 | 1 | 1 | 0 | 0 |
| ↳ ↳ Political science | 83 | 497 | 432 | 0 | 0 |
| ↳ ↳ US government and institutions | 69 | 364 | 361 | 0 | 0 |
| ↳ Media and communication | 21 | 91 | 87 | 0 | 0 |
| ↳ Personal finance | 39 | 88 | 86 | 7 | 1 |
| ↳ ↳ Portfolio decisions | 9 | 40 | 39 | 3 | 1 |
| ↳ Psychology | 154 | 1290 | 1162 | 0 | 0 |
| ↳ ↳ Cognition and learning | 25 | 275 | 273 | 0 | 0 |
| ↳ ↳ Developmental psychology | 73 | 553 | 512 | 0 | 0 |
| ↳ ↳ Mental health | 20 | 139 | 139 | 0 | 0 |
| ↳ ↳ Social psychology | 11 | 84 | 84 | 0 | 0 |
| ↳ Sociology and anthropology | 140 | 961 | 886 | 0 | 0 |
| ↳ ↳ Anthropology | 78 | 517 | 497 | 0 | 0 |
| ↳ ↳ Sociology | 62 | 444 | 430 | 0 | 0 |

Generated by `node scripts/catalog.js` from the checked-in graph. See [book and licensing details](SOURCES.md).
