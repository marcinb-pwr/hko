# Coverage by field

[Breadth and depth by subfield](BREADTH.md) · [Review unmatched education fields](BREADTH.md#external-review) · [Explore the matrix](https://marcinb-pwr.github.io/hko/#coverage=all)

The [concept directory](../data/concepts.jsonl) groups 19319 source definitions into 16691 distinct normalized labels from 35 sources. 1473 labels occur in multiple sources, including 366 across publishers. A shared spelling can hide different meanings. These counts do not measure independent confirmation.

The [graph](../data/graph/) contains 44550 directed links. 14075 go between different field IDs, including 7107 crossing top-level families. 9869 definitions have at least one link to another field. The links include 6340 mapped prerequisite edges and 3612 cross-field exercises. A source and target pair is counted once per direction.

**Depth coverage** · 161 scoped foundations, 5307 other mapped definitions, 5362 estimates, 0 provisional lower bounds and 8489 unknown. The 5468 mapped meanings span 4727 distinct labels. [Calculation and limitations](FRAMEWORK.md#the-concept-graph).

## Personalized study plans

Every source meaning supports a three-stage self-study plan. 5307 have explicit prerequisites and 161 are mapped starting points. For 5362 others the learner may opt into preparation using broader source categories. 8489 have no established prerequisite depth. Links inferred from wording stay outside depth calculations.

The [teaching material](../data/teaching.json) includes 58 optional checks covering 84 meanings, 715 worked applications for 837 meanings, and 8 links from authored skills to 25 meanings. Some definitions use the same exercise. Other applications are general prompts with a self-check. [How a plan works](FRAMEWORK.md#personalized-concept-plans).

## Worked practice by field

[Browse worked problems](https://marcinb-pwr.github.io/hko/#practice=all) by field, activity and quick check. Each row counts source meanings with explicit prerequisites. The last two columns count how many times other meanings directly require one of these targets, grouped by the field of the prerequisite. A single prerequisite can support many plans. Foundations, optional reading and inferred links are excluded.

| Field | Mapped targets | With worked practice | Missing practice | Direct uses | Uses with practice |
|---|---:|---:|---:|---:|---:|
| [Agriculture, food and forestry](https://marcinb-pwr.github.io/hko/#practice=agriculture) | 29 | 26 | 3 | 17 | 14 |
| [Arts](https://marcinb-pwr.github.io/hko/#practice=arts) | 148 | 32 | 116 | 159 | 120 |
| [Computing](https://marcinb-pwr.github.io/hko/#practice=computing) | 135 | 22 | 113 | 136 | 117 |
| [Education and learning](https://marcinb-pwr.github.io/hko/#practice=education) | 46 | 17 | 29 | 43 | 41 |
| [Engineering](https://marcinb-pwr.github.io/hko/#practice=engineering) | 109 | 47 | 62 | 66 | 58 |
| [Evidence and inference](https://marcinb-pwr.github.io/hko/#practice=inquiry) | 15 | 15 | 0 | 31 | 31 |
| [Health and wellbeing](https://marcinb-pwr.github.io/hko/#practice=health) | 32 | 31 | 1 | 16 | 14 |
| [Humanities](https://marcinb-pwr.github.io/hko/#practice=humanities) | 75 | 35 | 40 | 34 | 14 |
| [Language](https://marcinb-pwr.github.io/hko/#practice=language) | 155 | 44 | 111 | 164 | 129 |
| [Mathematics](https://marcinb-pwr.github.io/hko/#practice=math) | 493 | 72 | 421 | 501 | 365 |
| [Natural sciences](https://marcinb-pwr.github.io/hko/#practice=science) | 1892 | 241 | 1651 | 1801 | 1649 |
| [Practical skills](https://marcinb-pwr.github.io/hko/#practice=practice) | 29 | 24 | 5 | 13 | 10 |
| [Society and decisions](https://marcinb-pwr.github.io/hko/#practice=society) | 2149 | 231 | 1918 | 1774 | 1586 |
| **Total** | 5307 | 837 | 4470 | 4755 | 4148 |

Of the 4470 targets still missing worked practice, 463 serve as prerequisites. The most frequently required gap has 2 direct dependents. Run `node scripts/swarm.js gaps --limit 10` to see which additions would support the most other meanings. These counts measure the availability of exercises. Learner outcomes require separate evaluation.

## Teaching methods

The 78 skill examples and 715 concept problems are separate collections. Every concept problem includes another case with feedback. 17 source meanings offer more than one worked method. The rightmost column counts meanings in the plan directory. A meaning can appear in more than one row. General practice prompts are excluded. [How methods work](FRAMEWORK.md#teaching-methods).

| Method | Skill examples | Concept problems | Source meanings | Plans in directory |
|---|---:|---:|---:|---:|
| [Tell cases apart](https://marcinb-pwr.github.io/hko/#practice=all&method=distinguish) | 13 | 197 | 230 | 150 |
| [Explain how it works](https://marcinb-pwr.github.io/hko/#practice=all&method=explain) | 7 | 136 | 183 | 134 |
| [Calculate a result](https://marcinb-pwr.github.io/hko/#practice=all&method=calculate) | 21 | 151 | 191 | 129 |
| [Perform a task](https://marcinb-pwr.github.io/hko/#practice=all&method=perform) | 10 | 16 | 16 | 13 |
| [Make a decision](https://marcinb-pwr.github.io/hko/#practice=all&method=decide) | 4 | 28 | 33 | 22 |
| [Build a proof](https://marcinb-pwr.github.io/hko/#practice=all&method=prove) | 6 | 6 | 14 | 14 |
| [Evaluate evidence](https://marcinb-pwr.github.io/hko/#practice=all&method=evaluate) | 10 | 114 | 126 | 92 |
| [Create and revise](https://marcinb-pwr.github.io/hko/#practice=all&method=create) | 5 | 39 | 39 | 29 |
| [Diagnose a problem](https://marcinb-pwr.github.io/hko/#practice=all&method=diagnose) | 2 | 28 | 30 | 26 |

## Prerequisites by field

**4216 plans** include at least one prerequisite activity before the target for a new learner. These span 3761 distinct labels. They add 9728 activities across all default plans. Shared lessons count once per plan. Your progress can shorten a plan.

Each definition belongs to one of four groups. Foundations specify a starting task. Mapped targets list required concepts. Optional targets propose a broader category. Unknowns have no recorded starting point. The “With prior activity” column is a subset of mapped targets, excluding those with only inline refreshers. The last column counts direct prerequisite links to a different top-level field.

| Field | Definitions | Foundations | Mapped targets | With prior activity | Optional targets | Unknowns | Cross-field prerequisites |
|---|---:|---:|---:|---:|---:|---:|---:|
| Agriculture, food and forestry | 901 | 7 | 29 | 20 | 863 | 2 | 12 |
| Arts | 1317 | 10 | 148 | 129 | 1125 | 34 | 15 |
| Computing | 215 | 2 | 135 | 123 | 76 | 2 | 15 |
| Education and learning | 85 | 2 | 46 | 43 | 33 | 4 | 13 |
| Engineering | 2550 | 4 | 109 | 81 | 784 | 1653 | 77 |
| Evidence and inference | 17 | 0 | 15 | 11 | 0 | 2 | 14 |
| Health and wellbeing | 219 | 4 | 32 | 25 | 183 | 0 | 23 |
| Humanities | 1304 | 7 | 75 | 50 | 138 | 1084 | 54 |
| Language | 219 | 2 | 155 | 138 | 53 | 9 | 35 |
| Mathematics | 727 | 32 | 493 | 373 | 176 | 26 | 50 |
| Natural sciences | 4377 | 41 | 1892 | 1526 | 1118 | 1326 | 138 |
| Practical skills | 850 | 8 | 29 | 17 | 813 | 0 | 11 |
| Society and decisions | 6538 | 42 | 2149 | 1680 | 0 | 4347 | 152 |
| **Total** | 19319 | 161 | 5307 | 4216 | 5362 | 8489 | 609 |

## Field breakdown

There are 5976 explicit broader-term links. Counts below include descendants. Terms may occur in multiple domains. Skills and paths count authored curricula only. A zero indicates a gap.

| Domain | Book sections | All definitions | Distinct labels | Skills | Paths using a skill |
|---|---:|---:|---:|---:|---:|
| **Agriculture, food and forestry** | 0 | 901 | 889 | 0 | 0 |
| ↳ Farming and forestry | 0 | 54 | 54 | 0 | 0 |
| ↳ Fisheries and forest surveys | 0 | 2 | 2 | 0 | 0 |
| ↳ Food and cooking | 0 | 845 | 833 | 0 | 0 |
| **Arts** | 0 | 1317 | 1241 | 6 | 1 |
| ↳ Design and architecture | 0 | 224 | 218 | 0 | 0 |
| ↳ ↳ Buildings and construction | 0 | 140 | 138 | 0 | 0 |
| ↳ Music | 0 | 633 | 610 | 6 | 1 |
| ↳ ↳ Music theory | 0 | 117 | 117 | 0 | 0 |
| ↳ ↳ Musical forms and genres | 0 | 185 | 184 | 0 | 0 |
| ↳ ↳ Musical instruments | 0 | 162 | 160 | 0 | 0 |
| ↳ ↳ Recording and production | 0 | 2 | 2 | 1 | 1 |
| ↳ ↳ Songwriting | 0 | 2 | 2 | 3 | 1 |
| ↳ Visual and performing arts | 0 | 460 | 445 | 0 | 0 |
| ↳ ↳ Dance | 0 | 99 | 97 | 0 | 0 |
| ↳ ↳ Visual arts | 0 | 361 | 348 | 0 | 0 |
| **Computing** | 79 | 215 | 214 | 4 | 1 |
| ↳ AI and machine learning | 0 | 7 | 7 | 0 | 0 |
| ↳ Cryptography | 0 | 1 | 1 | 4 | 1 |
| ↳ Software and information systems | 79 | 206 | 205 | 0 | 0 |
| ↳ ↳ Computer hardware | 0 | 52 | 52 | 0 | 0 |
| ↳ ↳ Programming | 73 | 131 | 130 | 0 | 0 |
| **Education and learning** | 42 | 85 | 82 | 0 | 0 |
| ↳ Teaching and learning | 29 | 71 | 69 | 0 | 0 |
| **Engineering** | 7 | 2550 | 2520 | 4 | 1 |
| ↳ Electrical engineering | 0 | 255 | 253 | 0 | 0 |
| ↳ Energy systems | 0 | 1689 | 1686 | 4 | 1 |
| ↳ ↳ Electricity supply and demand | 0 | 180 | 180 | 0 | 0 |
| ↳ ↳ Energy markets and policy | 0 | 142 | 142 | 0 | 0 |
| ↳ ↳ Energy use in buildings | 0 | 62 | 61 | 0 | 0 |
| ↳ ↳ Fossil energy resources | 0 | 220 | 220 | 0 | 0 |
| ↳ ↳ Renewable energy | 0 | 53 | 53 | 0 | 0 |
| ↳ Human factors and ergonomics | 0 | 4 | 4 | 0 | 0 |
| ↳ Machines and mechanisms | 0 | 223 | 219 | 0 | 0 |
| ↳ Materials and process engineering | 0 | 2 | 2 | 0 | 0 |
| ↳ Measurement and instrumentation | 7 | 352 | 341 | 0 | 0 |
| **Evidence and inference** | 0 | 17 | 16 | 3 | 4 |
| ↳ Environmental assessment | 0 | 14 | 13 | 1 | 1 |
| ↳ Systems thinking | 0 | 2 | 2 | 1 | 3 |
| **Health and wellbeing** | 6 | 219 | 216 | 0 | 0 |
| ↳ Community care and participation | 0 | 6 | 6 | 0 | 0 |
| ↳ Medicine and care | 0 | 9 | 9 | 0 | 0 |
| ↳ Movement and sport | 0 | 204 | 201 | 0 | 0 |
| ↳ ↳ Sports and exercise | 0 | 204 | 201 | 0 | 0 |
| **Humanities** | 314 | 1304 | 1208 | 0 | 0 |
| ↳ Cultural landscapes | 0 | 3 | 3 | 0 | 0 |
| ↳ History and archaeology | 258 | 809 | 752 | 0 | 0 |
| ↳ ↳ Early civilizations | 32 | 101 | 100 | 0 | 0 |
| ↳ ↳ Global history | 44 | 136 | 125 | 0 | 0 |
| ↳ ↳ Migration and exchange | 0 | 14 | 14 | 0 | 0 |
| ↳ ↳ Modern world history | 40 | 151 | 151 | 0 | 0 |
| ↳ ↳ Oral traditions and historical evidence | 0 | 4 | 4 | 0 | 0 |
| ↳ ↳ US history | 136 | 372 | 369 | 0 | 0 |
| ↳ Literature | 0 | 155 | 155 | 0 | 0 |
| ↳ Philosophy and ethics | 48 | 271 | 245 | 0 | 0 |
| ↳ ↳ Ethics | 14 | 124 | 116 | 0 | 0 |
| ↳ ↳ Knowledge and reasoning | 11 | 41 | 41 | 0 | 0 |
| ↳ Religion and belief | 8 | 66 | 64 | 0 | 0 |
| **Language** | 132 | 219 | 218 | 14 | 2 |
| ↳ Discourse and editing | 127 | 1 | 1 | 2 | 1 |
| ↳ Language and community | 0 | 10 | 10 | 0 | 0 |
| ↳ Linguistics | 5 | 208 | 207 | 12 | 2 |
| ↳ ↳ English grammar | 0 | 2 | 2 | 5 | 1 |
| ↳ ↳ Language typology | 0 | 10 | 10 | 0 | 0 |
| ↳ ↳ Writing systems | 0 | 29 | 29 | 6 | 1 |
| ↳ ↳ ↳ Chinese characters | 0 | 1 | 1 | 4 | 1 |
| ↳ ↳ ↳ Scripts and sound systems | 0 | 14 | 14 | 0 | 0 |
| **Mathematics** | 286 | 727 | 667 | 17 | 5 |
| ↳ Algebra | 29 | 58 | 53 | 0 | 0 |
| ↳ Calculus | 0 | 2 | 2 | 0 | 0 |
| ↳ Discrete mathematics | 27 | 29 | 29 | 0 | 0 |
| ↳ Functions and equations | 48 | 113 | 110 | 0 | 0 |
| ↳ Geometry | 19 | 107 | 100 | 0 | 0 |
| ↳ Logic and proof | 12 | 50 | 49 | 3 | 1 |
| ↳ Number theory | 11 | 4 | 4 | 9 | 1 |
| ↳ ↳ Elliptic curves and modular forms | 0 | 2 | 2 | 5 | 1 |
| ↳ Probability | 26 | 26 | 23 | 2 | 1 |
| ↳ Quantitative reasoning | 44 | 33 | 33 | 3 | 5 |
| ↳ Statistics and data analysis | 61 | 104 | 90 | 0 | 0 |
| ↳ ↳ Descriptive statistics | 10 | 58 | 54 | 0 | 0 |
| ↳ ↳ Statistical inference | 25 | 13 | 10 | 0 | 0 |
| **Natural sciences** | 621 | 4377 | 3864 | 13 | 3 |
| ↳ Astronomy and space | 145 | 369 | 344 | 0 | 0 |
| ↳ ↳ Galaxies and cosmology | 26 | 52 | 49 | 0 | 0 |
| ↳ ↳ Observational astronomy | 20 | 69 | 68 | 0 | 0 |
| ↳ ↳ Planetary science | 44 | 73 | 70 | 0 | 0 |
| ↳ ↳ Stellar physics | 45 | 88 | 87 | 0 | 0 |
| ↳ Biology | 92 | 1189 | 1170 | 7 | 1 |
| ↳ ↳ Animal anatomy and physiology | 34 | 551 | 545 | 0 | 0 |
| ↳ ↳ Ecology and conservation | 19 | 178 | 177 | 0 | 0 |
| ↳ ↳ Evolution and diversity | 23 | 259 | 257 | 0 | 0 |
| ↳ ↳ Metabolism | 0 | 2 | 2 | 1 | 1 |
| ↳ ↳ Photosynthesis | 3 | 36 | 34 | 6 | 1 |
| ↳ ↳ Plant science | 13 | 163 | 162 | 0 | 0 |
| ↳ Chemistry | 63 | 406 | 397 | 1 | 1 |
| ↳ ↳ Atomic structure and bonding | 22 | 164 | 156 | 0 | 0 |
| ↳ ↳ Physical chemistry | 19 | 123 | 123 | 0 | 0 |
| ↳ ↳ Solutions and equilibria | 16 | 75 | 75 | 0 | 0 |
| ↳ Earth and environmental sciences | 0 | 828 | 814 | 0 | 0 |
| ↳ ↳ Geology and landforms | 0 | 585 | 577 | 0 | 0 |
| ↳ ↳ Water and ice | 0 | 72 | 69 | 0 | 0 |
| ↳ ↳ Weather and atmosphere | 0 | 171 | 169 | 0 | 0 |
| ↳ Physics | 321 | 1585 | 1332 | 5 | 2 |
| ↳ ↳ Electricity and magnetism | 82 | 225 | 203 | 0 | 0 |
| ↳ ↳ Heat and thermodynamics | 30 | 125 | 108 | 0 | 0 |
| ↳ ↳ Mechanics | 93 | 312 | 257 | 0 | 0 |
| ↳ ↳ Modern physics | 54 | 326 | 300 | 0 | 0 |
| ↳ ↳ Optics | 33 | 159 | 141 | 0 | 0 |
| ↳ ↳ Plasma physics | 0 | 2 | 2 | 1 | 1 |
| ↳ ↳ Quantum information | 0 | 1 | 1 | 2 | 1 |
| ↳ ↳ Waves and sound | 26 | 104 | 80 | 0 | 0 |
| **Practical skills** | 0 | 850 | 837 | 10 | 2 |
| ↳ Crafts, trades and repair | 0 | 516 | 507 | 0 | 0 |
| ↳ ↳ Textiles and needlework | 0 | 350 | 345 | 0 | 0 |
| ↳ Home, travel and services | 0 | 327 | 323 | 0 | 0 |
| ↳ Personal and household services | 0 | 3 | 3 | 0 | 0 |
| ↳ Spatial reasoning | 0 | 2 | 2 | 9 | 1 |
| ↳ ↳ Cube solving | 0 | 1 | 1 | 8 | 1 |
| ↳ Travel and transport services | 0 | 2 | 2 | 0 | 0 |
| **Society and decisions** | 1222 | 6538 | 5388 | 7 | 1 |
| ↳ Business and management | 477 | 2414 | 2039 | 0 | 0 |
| ↳ ↳ Accounting and reporting | 27 | 113 | 94 | 0 | 0 |
| ↳ ↳ Business ethics | 57 | 179 | 160 | 0 | 0 |
| ↳ ↳ Corporate finance | 46 | 236 | 221 | 0 | 0 |
| ↳ ↳ Entrepreneurship | 65 | 289 | 251 | 0 | 0 |
| ↳ ↳ Marketing | 136 | 920 | 832 | 0 | 0 |
| ↳ ↳ Organization and leadership | 131 | 584 | 552 | 0 | 0 |
| ↳ Economics | 195 | 827 | 737 | 0 | 0 |
| ↳ ↳ Financial markets | 27 | 176 | 165 | 0 | 0 |
| ↳ ↳ International economics | 34 | 134 | 123 | 0 | 0 |
| ↳ ↳ Macroeconomics | 62 | 247 | 220 | 0 | 0 |
| ↳ ↳ Microeconomics | 72 | 268 | 252 | 0 | 0 |
| ↳ Law and government | 196 | 874 | 735 | 0 | 0 |
| ↳ ↳ Intellectual property | 44 | 12 | 7 | 0 | 0 |
| ↳ ↳ Political science | 83 | 498 | 433 | 0 | 0 |
| ↳ ↳ US government and institutions | 69 | 364 | 361 | 0 | 0 |
| ↳ Media and communication | 21 | 91 | 87 | 0 | 0 |
| ↳ Personal finance | 39 | 88 | 86 | 7 | 1 |
| ↳ ↳ Portfolio decisions | 9 | 40 | 39 | 3 | 1 |
| ↳ Psychology | 154 | 1284 | 1156 | 0 | 0 |
| ↳ ↳ Cognition and learning | 25 | 275 | 273 | 0 | 0 |
| ↳ ↳ Developmental psychology | 73 | 551 | 510 | 0 | 0 |
| ↳ ↳ Mental health | 20 | 139 | 139 | 0 | 0 |
| ↳ ↳ Social psychology | 11 | 83 | 83 | 0 | 0 |
| ↳ Sociology and anthropology | 140 | 960 | 885 | 0 | 0 |
| ↳ ↳ Anthropology | 78 | 464 | 446 | 0 | 0 |
| ↳ ↳ Kinship and social organization | 0 | 52 | 51 | 0 | 0 |
| ↳ ↳ Sociology | 62 | 444 | 430 | 0 | 0 |

Generated by `node scripts/catalog.js` from the checked-in graph. See [book and licensing details](SOURCES.md).
