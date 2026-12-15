# Coverage by field

[Breadth and depth by subfield](BREADTH.md) · [Review unmatched education fields](BREADTH.md#external-review) · [Explore the matrix](https://marcinb-pwr.github.io/hko/#coverage=all)

The [concept directory](../data/concepts.jsonl) groups 19292 source definitions into 16664 distinct normalized labels from 35 sources. 1473 labels occur in multiple sources, including 366 across publishers. A shared spelling can hide different meanings. These counts do not measure independent confirmation.

The [graph](../data/graph/) contains 44500 directed links. 14017 go between different field IDs, including 7056 crossing top-level families. 9836 definitions have at least one link to another field. The links include 6278 mapped prerequisite edges and 3614 cross-field exercises. A source and target pair is counted once per direction.

**Depth coverage** · 160 scoped foundations, 5269 other mapped definitions, 5363 estimates, 0 provisional lower bounds and 8500 unknown. The 5429 mapped meanings span 4688 distinct labels. [Calculation and limitations](FRAMEWORK.md#the-concept-graph).

## Personalized study plans

Every source meaning supports a three-stage self-study plan. 5269 have explicit prerequisites and 160 are mapped starting points. For 5363 others the learner may opt into preparation using broader source categories. 8500 have no established prerequisite depth. Links inferred from wording stay outside depth calculations.

The [teaching material](../data/teaching.json) includes 58 optional checks covering 84 meanings, 675 worked applications for 797 meanings, and 8 links from authored skills to 25 meanings. Some definitions use the same exercise. Other applications are general prompts with a self-check. [How a plan works](FRAMEWORK.md#personalized-concept-plans).

## Worked practice by field

[Browse worked problems](https://marcinb-pwr.github.io/hko/#practice=all) by field, activity and quick check. Each row counts source meanings with explicit prerequisites. The last two columns count how many times other meanings directly require one of these targets, grouped by the field of the prerequisite. A single prerequisite can support many plans. Foundations, optional reading and inferred links are excluded.

| Field | Mapped targets | With worked practice | Missing practice | Direct uses | Uses with practice |
|---|---:|---:|---:|---:|---:|
| [Agriculture, food and forestry](https://marcinb-pwr.github.io/hko/#practice=agriculture) | 27 | 24 | 3 | 16 | 13 |
| [Arts](https://marcinb-pwr.github.io/hko/#practice=arts) | 148 | 32 | 116 | 159 | 120 |
| [Computing](https://marcinb-pwr.github.io/hko/#practice=computing) | 135 | 21 | 114 | 136 | 117 |
| [Education and learning](https://marcinb-pwr.github.io/hko/#practice=education) | 44 | 15 | 29 | 42 | 40 |
| [Engineering](https://marcinb-pwr.github.io/hko/#practice=engineering) | 101 | 40 | 61 | 61 | 54 |
| [Evidence and inference](https://marcinb-pwr.github.io/hko/#practice=inquiry) | 12 | 12 | 0 | 29 | 29 |
| [Health and wellbeing](https://marcinb-pwr.github.io/hko/#practice=health) | 19 | 19 | 0 | 13 | 13 |
| [Humanities](https://marcinb-pwr.github.io/hko/#practice=humanities) | 75 | 35 | 40 | 34 | 14 |
| [Language](https://marcinb-pwr.github.io/hko/#practice=language) | 155 | 43 | 112 | 164 | 128 |
| [Mathematics](https://marcinb-pwr.github.io/hko/#practice=math) | 493 | 72 | 421 | 496 | 360 |
| [Natural sciences](https://marcinb-pwr.github.io/hko/#practice=science) | 1891 | 239 | 1652 | 1800 | 1647 |
| [Practical skills](https://marcinb-pwr.github.io/hko/#practice=practice) | 24 | 19 | 5 | 12 | 9 |
| [Society and decisions](https://marcinb-pwr.github.io/hko/#practice=society) | 2145 | 226 | 1919 | 1759 | 1573 |
| **Total** | 5269 | 797 | 4472 | 4721 | 4117 |

Of the 4472 targets still missing worked practice, 461 serve as prerequisites. The most frequently required gap has 2 direct dependents. Run `node scripts/swarm.js gaps --limit 10` to see which additions would support the most other meanings. These counts measure the availability of exercises. Learner outcomes require separate evaluation.

## Teaching methods

The 78 skill examples and 675 concept problems are separate collections. Every concept problem includes another case with feedback. 17 source meanings offer more than one worked method. The rightmost column counts meanings in the plan directory. A meaning can appear in more than one row. General practice prompts are excluded. [How methods work](FRAMEWORK.md#teaching-methods).

| Method | Skill examples | Concept problems | Source meanings | Plans in directory |
|---|---:|---:|---:|---:|
| [Tell cases apart](https://marcinb-pwr.github.io/hko/#practice=all&method=distinguish) | 13 | 191 | 224 | 150 |
| [Explain how it works](https://marcinb-pwr.github.io/hko/#practice=all&method=explain) | 7 | 136 | 183 | 133 |
| [Calculate a result](https://marcinb-pwr.github.io/hko/#practice=all&method=calculate) | 21 | 142 | 182 | 123 |
| [Perform a task](https://marcinb-pwr.github.io/hko/#practice=all&method=perform) | 10 | 16 | 16 | 13 |
| [Make a decision](https://marcinb-pwr.github.io/hko/#practice=all&method=decide) | 4 | 23 | 28 | 18 |
| [Build a proof](https://marcinb-pwr.github.io/hko/#practice=all&method=prove) | 6 | 6 | 14 | 14 |
| [Evaluate evidence](https://marcinb-pwr.github.io/hko/#practice=all&method=evaluate) | 10 | 105 | 117 | 84 |
| [Create and revise](https://marcinb-pwr.github.io/hko/#practice=all&method=create) | 5 | 34 | 34 | 24 |
| [Diagnose a problem](https://marcinb-pwr.github.io/hko/#practice=all&method=diagnose) | 2 | 22 | 24 | 21 |

## Prerequisites by field

**4186 plans** include at least one prerequisite activity before the target for a new learner. These span 3731 distinct labels. They add 9683 activities across all default plans. Shared lessons count once per plan. Your progress can shorten a plan.

Each definition belongs to one of four groups. Foundations specify a starting task. Mapped targets list required concepts. Optional targets propose a broader category. Unknowns have no recorded starting point. The “With prior activity” column is a subset of mapped targets, excluding those with only inline refreshers. The last column counts direct prerequisite links to a different top-level field.

| Field | Definitions | Foundations | Mapped targets | With prior activity | Optional targets | Unknowns | Cross-field prerequisites |
|---|---:|---:|---:|---:|---:|---:|---:|
| Agriculture, food and forestry | 899 | 7 | 27 | 18 | 863 | 2 | 8 |
| Arts | 1317 | 10 | 148 | 129 | 1125 | 34 | 15 |
| Computing | 215 | 2 | 135 | 123 | 76 | 2 | 15 |
| Education and learning | 83 | 2 | 44 | 41 | 33 | 4 | 11 |
| Engineering | 2545 | 4 | 101 | 75 | 785 | 1655 | 68 |
| Evidence and inference | 14 | 0 | 12 | 10 | 0 | 2 | 11 |
| Health and wellbeing | 205 | 3 | 19 | 14 | 183 | 0 | 5 |
| Humanities | 1304 | 7 | 75 | 45 | 138 | 1084 | 55 |
| Language | 219 | 2 | 155 | 138 | 53 | 9 | 35 |
| Mathematics | 727 | 32 | 493 | 373 | 176 | 26 | 50 |
| Natural sciences | 4378 | 41 | 1891 | 1526 | 1118 | 1328 | 137 |
| Practical skills | 845 | 8 | 24 | 14 | 813 | 0 | 3 |
| Society and decisions | 6541 | 42 | 2145 | 1680 | 0 | 4354 | 152 |
| **Total** | 19292 | 160 | 5269 | 4186 | 5363 | 8500 | 565 |

## Field breakdown

There are 5976 explicit broader-term links. Counts below include descendants. Terms may occur in multiple domains. Skills and paths count authored curricula only. A zero indicates a gap.

| Domain | Book sections | All definitions | Distinct labels | Skills | Paths using a skill |
|---|---:|---:|---:|---:|---:|
| **Agriculture, food and forestry** | 0 | 899 | 887 | 0 | 0 |
| ↳ Farming and forestry | 0 | 54 | 54 | 0 | 0 |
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
| **Education and learning** | 42 | 83 | 80 | 0 | 0 |
| ↳ Teaching and learning | 29 | 69 | 67 | 0 | 0 |
| **Engineering** | 7 | 2545 | 2515 | 4 | 1 |
| ↳ Electrical engineering | 0 | 255 | 253 | 0 | 0 |
| ↳ Energy systems | 0 | 1691 | 1688 | 4 | 1 |
| ↳ ↳ Electricity supply and demand | 0 | 180 | 180 | 0 | 0 |
| ↳ ↳ Energy markets and policy | 0 | 142 | 142 | 0 | 0 |
| ↳ ↳ Energy use in buildings | 0 | 62 | 61 | 0 | 0 |
| ↳ ↳ Fossil energy resources | 0 | 220 | 220 | 0 | 0 |
| ↳ ↳ Renewable energy | 0 | 53 | 53 | 0 | 0 |
| ↳ Machines and mechanisms | 0 | 223 | 219 | 0 | 0 |
| ↳ Measurement and instrumentation | 7 | 351 | 340 | 0 | 0 |
| **Evidence and inference** | 0 | 14 | 13 | 3 | 4 |
| ↳ Environmental assessment | 0 | 11 | 10 | 1 | 1 |
| ↳ Systems thinking | 0 | 2 | 2 | 1 | 3 |
| **Health and wellbeing** | 6 | 205 | 202 | 0 | 0 |
| ↳ Medicine and care | 0 | 1 | 1 | 0 | 0 |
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
| **Natural sciences** | 621 | 4378 | 3865 | 13 | 3 |
| ↳ Astronomy and space | 145 | 369 | 344 | 0 | 0 |
| ↳ ↳ Galaxies and cosmology | 26 | 52 | 49 | 0 | 0 |
| ↳ ↳ Observational astronomy | 20 | 69 | 68 | 0 | 0 |
| ↳ ↳ Planetary science | 44 | 73 | 70 | 0 | 0 |
| ↳ ↳ Stellar physics | 45 | 88 | 87 | 0 | 0 |
| ↳ Biology | 92 | 1190 | 1171 | 7 | 1 |
| ↳ ↳ Animal anatomy and physiology | 34 | 551 | 545 | 0 | 0 |
| ↳ ↳ Ecology and conservation | 19 | 178 | 177 | 0 | 0 |
| ↳ ↳ Evolution and diversity | 23 | 260 | 258 | 0 | 0 |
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
| **Practical skills** | 0 | 845 | 832 | 10 | 2 |
| ↳ Crafts, trades and repair | 0 | 516 | 507 | 0 | 0 |
| ↳ ↳ Textiles and needlework | 0 | 350 | 345 | 0 | 0 |
| ↳ Home, travel and services | 0 | 327 | 323 | 0 | 0 |
| ↳ Spatial reasoning | 0 | 2 | 2 | 9 | 1 |
| ↳ ↳ Cube solving | 0 | 1 | 1 | 8 | 1 |
| **Society and decisions** | 1222 | 6541 | 5391 | 7 | 1 |
| ↳ Business and management | 477 | 2415 | 2040 | 0 | 0 |
| ↳ ↳ Accounting and reporting | 27 | 113 | 94 | 0 | 0 |
| ↳ ↳ Business ethics | 57 | 179 | 160 | 0 | 0 |
| ↳ ↳ Corporate finance | 46 | 236 | 221 | 0 | 0 |
| ↳ ↳ Entrepreneurship | 65 | 290 | 252 | 0 | 0 |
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
| ↳ Psychology | 154 | 1286 | 1158 | 0 | 0 |
| ↳ ↳ Cognition and learning | 25 | 275 | 273 | 0 | 0 |
| ↳ ↳ Developmental psychology | 73 | 552 | 511 | 0 | 0 |
| ↳ ↳ Mental health | 20 | 139 | 139 | 0 | 0 |
| ↳ ↳ Social psychology | 11 | 84 | 84 | 0 | 0 |
| ↳ Sociology and anthropology | 140 | 960 | 885 | 0 | 0 |
| ↳ ↳ Anthropology | 78 | 464 | 446 | 0 | 0 |
| ↳ ↳ Kinship and social organization | 0 | 52 | 51 | 0 | 0 |
| ↳ ↳ Sociology | 62 | 444 | 430 | 0 | 0 |

Generated by `node scripts/catalog.js` from the checked-in graph. See [book and licensing details](SOURCES.md).
