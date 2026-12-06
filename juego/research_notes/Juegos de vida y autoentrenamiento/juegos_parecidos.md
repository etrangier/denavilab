# Comparable games and the design and academic literature around them (for "Denavi: Life")

Scope note: these notes come from about 20 searches and fetches, run on 2026-12-04. Every claim below has a source URL. Where a source is a designer's opinion or a talk, it is labeled **[opinion]**. Where it is a measured result, it is labeled **[empirical]**. Leads that came up but were not verified this session are listed under Gaps and are not stated as facts.

---

## 1. Design frameworks: storylets, quality-based narrative (QBN), salience-based narrative

### Takeaway
Denavi's "situation drawn from a weighted catalog, gated by variables" is a storylet system. In Kreminski and Wardrip-Fruin's terms, it uses a salience/weighted selection architecture rather than a player-browsed menu. The closest canon is Failbetter's QBN (Fallen London/StoryNexus, including its "opportunity deck"), Emily Short's 2016 taxonomy, Valve's salience-based dialog (Ruskin, GDC 2012), and Kreminski and Wardrip-Fruin's 2018 map of the storylet design space.

### Cited Findings
- **Emily Short (2016), "Beyond Branching: Quality-Based, Salience-Based, and Waypoint Narrative Structures."** **[opinion/taxonomy]**
  - QBN = storylets (a paragraph or two, a choice, an outcome) unlocked by "qualities." Qualities are numeric variables covering inventory, skills and story progress. Failbetter coined the term, and StoryNexus implements it.
  - QBN strengths: short arcs combine; players create unplanned connections; later content can call back to earlier inventory; gated storylets handle "any order" information gathering.
  - QBN weaknesses: thin until many storylets exist; large libraries flood the player with long lists; authors must track spine progression by hand.
  - Salience-based narrative (Short's term): the *system* picks the most applicable content from a pool based on tagged world-state conditions. Examples: Left 4 Dead dialog, Firewatch, The King of Chicago.
  - Salience risks: it can produce a "poorly timed ending" because nothing authors the overall shape.
  - Short's advice: include dramatic-arc variables in the matching state; run thousands of randomized playthroughs and visualize which sequences never or too often occur; start tuning weights with three constants ("a little / medium / a lot").
  - Waypoint narrative (Glass): NPCs pathfind toward topics. Advice: use negative weights on used paths to avoid repetition.
  - Source: [emshort.blog, 2016-04-12](https://emshort.blog/2016/04/12/beyond-branching-quality-based-and-salience-based-narrative-structures/)
- **Emily Short (2019), "Storylets: You Want Them"**: argues that storylet systems organize narrative more flexibly than branching. **[opinion]** — [emshort.blog](https://emshort.blog/2019/11/29/storylets-you-want-them/)
- **Kreminski, M. & Wardrip-Fruin, N. (2018), "Sketching a Map of the Storylets Design Space."** ICIDS 2018, LNCS 11318, pp. 160–164, DOI 10.1007/978-3-030-04028-4_14. **[academic survey]**
  - Defines storylets as reorderable narrative modules gated by preconditions.
  - Proposes four dimensions: (1) how preconditions are defined; (2) whether storylets can repeat; (3) what content a storylet holds; (4) the *content selection architecture*, i.e. how eligible storylets are chosen for display.
  - Cites Reigns as an example. Their prototype, Starfreighter, is a hybrid.
  - Sources: [PDF](https://mkremins.github.io/publications/Storylets_SketchingAMap.pdf); [Springer](https://link.springer.com/10.1007/978-3-030-04028-4_14); [Short's summary](https://emshort.blog/2019/01/06/kreminski-on-storylets/)
  - Note: one Waterloo syllabus miscites it as FDG 2018. Springer and the author confirm ICIDS.
- **Failbetter (Fallen London / Echo Bazaar / StoryNexus).** **[designer writing]**
  - Storylets "appear or vanish" according to qualities and tend to be discrete chunks that can be replayed.
  - The Echo Bazaar narrative-structures posts describe the need for moral branches and social stories, which pushed new storylet–quality interactions. — [Failbetter, Echo Bazaar Narrative Structures pt. 2](https://www.failbettergames.com/echo-bazaar-narrative-structures-part-two)
  - Writer guidelines warn that a string of quality changes in one result makes each change matter less. — [Fallen London Writer Guidelines pt. II](https://www.failbettergames.com/news/fallen-london-writer-guidelines-part-ii); [pt. I](https://www.failbettergames.com/news/fallen-london-writer-guidelines-part-i); [pt. III](https://www.failbettergames.com/fallen-london-writer-guidelines-part-iii)
  - StoryNexus dev diary: a world holds storylets, qualities, areas, settings and characters. — [StoryNexus Developer Diary 1](https://www.failbettergames.com/storynexus-developer-diary-1-worlds-exist)
  - Engineering principles: [Don't Poke That: Narrative Engineering Principles pt. 1](https://www.failbettergames.com/dont-poke-that-narrative-engineering-principles-part-1)
- **Opportunity deck (Short on StoryNexus).** The player sees a limited hand of storylets drawn from a big collection rather than every storylet at once. This enables "narrative deck-building." Short also warns to balance the economy when qualities can be acquired in one area and sold in another. **[opinion]** — [emshort.blog tag: fallen-london](https://emshort.blog/tag/fallen-london/)
- **Terminology.** Failbetter has stopped using "quality-based," and Alexis Kennedy proposed "resource narrative" instead. This came from search-result snippets of Short's posts and was not read in full. — [emshort.blog tag: quality-based-narrative](https://emshort.blog/tag/quality-based-narrative/)
- **Elan Ruskin (Valve), GDC 2012, "AI-driven Dynamic Dialog through Fuzzy Pattern Matching. Empower Your Writers!"** **[designer talk]**
  - The Source-engine response system (Left 4 Dead 2, Dota) matches rule criteria against world-state facts and fires the most specific matching line, falling back to defaults.
  - Its stated aim is to "let writers write."
  - Sources: [GDC Vault](https://gdcvault.com/play/1015317/AI-driven-Dynamic-Dialog-through); [slides PDF (Valve CDN)](https://cdn.fastly.steamstatic.com/apps/valve/2012/GDC2012_Ruskin_Elan_DynamicDialog.pdf); [Short's write-up](https://emshort.blog/2012/03/16/gdc-2012-talk-on-dynamic-dialogue/); [Robert Yang, "Rule databases for contextual narrative" (2012)](https://www.blog.radiator.debacle.us/2012/07/rule-databases-for-contextual-narrative.html)
- **Storylet development process**: Short's mailbag on how to author storylet IF in practice. — [emshort.blog 2020-02-18](https://emshort.blog/2020/02/18/mailbag-development-process-for-storylet-based-interactive-fiction/); [High-agency narrative systems, 2017](https://emshort.blog/2017/05/25/mailbag-high-agency-narrative-systems/)

### Inferences
- In Kreminski's terms, Denavi = system-selected (weighted) storylets plus a single player choice, with heavy numeric qualities. That makes it closer to King of Chicago, KoDP and Reigns than to Fallen London's browsable menu.
- Short's two warnings both apply directly to Denavi:
  - "Poorly timed ending" risk: add arc-phase variables (career stage, year) to the catalog weights.
  - Repetition: add negative weights or cooldowns for recently seen situations.
- Short's "thousands of randomized playthroughs" advice can be applied with a headless simulation of the quarterly loop, logging situation frequency per stage.
- Failbetter's "many quality changes dilute each one" suggests limiting each outcome to 1–3 visible variable changes out of the six (cash, health, motivation, reputation, credibility, contacts).

### Gaps
- Bruno Dias on salience-based narrative: the search did not find his specific post or talk (believed to be on his blog or in a ProcJam/Roguelike Celebration talk). Not verified.
- Alexis Kennedy's "resource narrative" essay itself was not located. Only the mention in Short's tag page appeared.

---

## 2. Life-sim and career-sim designs: what designers say

### Takeaway
The most useful primary material is:
- Dunham's Six Ages retrospective, which gives scene counts and production timelines for KoDP-style "scene" games.
- Alliot's GDC 2017 Reigns talk: four meters, binary choice, losing at either extreme of a meter.
- Kennedy's Cultist Simulator retrospectives.
- Princess Maker's scheduling loop, the closest analogue to Denavi's weekly hour plan.

Rigorous postmortems for BitLife, Game Dev Tycoon, Football Manager and music-career sims were not found in this session.

### Cited Findings
- **King of Dragon Pass / Six Ages (A Sharp; David Dunham, writer Robin Laws).** **[designer retrospective]**
  - The Six Ages retrospective says the plan was 275 interactive scenes and the game shipped with 412, against about 600 in KoDP. KoDP took about 33 months, Six Ages 46.
  - Sources: [Game Developer, "Making Six Ages for iOS: A Retrospective"](https://www.gamedeveloper.com/production/making-six-ages-for-ios-a-retrospective); [Six Ages blog version](https://blog.sixages.com/?p=432)
- **Dunham on systemic stories**: [Game Developer, "The designer of Six Ages/King of Dragon Pass on the power of systemic stories"](https://gamedeveloper.com/design/the-designer-of-i-six-ages-i-i-king-of-dragon-pass-i-on-the-power-of-systemic-stories); [How Six Ages builds a game around myth](https://www.gamedeveloper.com/design/how-i-six-ages-i-builds-a-game-around-the-power-of-myth); [Six Ages blog, "Not Branching"](https://blog.sixages.com/index.php/page/2)
- **Academic interview**: Klaehn, J., "An Interview with David Dunham, lead designer of King of Dragon Pass," *Loading…* (Canadian Game Studies Association). — [Loading journal](https://loading.journals.publicknowledgeproject.org/index.php/loading/article/view/166)
- **Historical framing**: Aaron Reed, *50 Years of Text Games*, "1999: King of Dragon Pass." — [if50.substack.com](https://if50.substack.com/p/1999-king-of-dragon-pass)
- **Reigns (Nerial; François Alliot), GDC 2017 talk "The Casual (but Regal) Swipe: Creating Game Mechanics in Reigns."** **[designer talk]**
  - Binary swipe choices act on four "pillars": church, military, people, wealth.
  - Alliot: weighting decisions with consequences on the four dimensions "gave a lot of meaning to very simple swiping gestures."
  - Coverage stresses constant iteration and self-imposed constraints.
  - Sources: [GDC Vault](https://gdcvault.com/play/1024278/The-Casual-(but-Regal)-Swipe); [Game Developer video post](https://gamedeveloper.com/design/video-swipe-rite---crafting-i-reigns-i-elegant-game-mechanics); [Game Developer deep dive, adaptive narrative in Reigns](https://gamedeveloper.com/design/game-design-deep-dive-creating-an-adaptive-narrative-in-i-reigns-i-); [PC Gamer, "Tinderocracy"](https://pcgamer.com/how-reigns-and-its-forthcoming-sequel-make-their-tinderocracy-work); [Inverse interview](https://www.inverse.com/article/23117-reigns-francois-alliot-nerial-developer-interview)
- **Cultist Simulator / Sunless Sea (Alexis Kennedy, Weather Factory; ex-Failbetter).** **[designer writing]**
  - Kennedy's stated interest is unifying narrative and mechanics: one card-combination verb unlocks story text and choices. — [itch.io interview](https://itch.io/blog/37131/the-internet-is-not-a-kind-place-for-human-brains-an-interview-with-the-masterminds-behind-cultist-simulator)
  - GDC 2019 talk on the trade-offs of building an experimental game for commercial success. — [Game Developer](https://gamedeveloper.com/design/designing-experimental-game-i-cultist-simulator-i-for-commercial-success)
  - Retrospective: the team played the game continuously throughout development and had no dedicated QA. — [Game Developer, "Cultist Simulator: the retrospective"](https://www.gamedeveloper.com/business/cultist-simulator-the-retrospective)
  - Kennedy's own design-history series. — [Medium, "The Way through the Wood, Part 1"](https://medium.com/@alexiskennedy/alexis-kennedy-on-the-cultist-simulator-the-way-through-the-wood-part-1-c53ca6a39e0)
  - Co-founders' account. — [Game Developer, Weather Factory co-founders on the making of Cultist Simulator](https://gamedeveloper.com/design/weather-factory-s-co-founders-explain-the-making-of-i-cultist-simulator-i-)
  - Further reading: [Game Developer, "Why the Cultist Simulator devs built their game on a house of cards"](https://gamedeveloper.com/design/why-the-i-cultist-simulator-i-devs-built-their-lovecraftian-game-on-a-house-of-cards); [MCV, "When We Made… Cultist Simulator"](https://mcvuk.com/development-news/when-we-made-cultist-simulator/)
- **Princess Maker (Gainax; Takami Akai).** **[reviews/wiki, secondary]**
  - The core loop is a monthly calendar where the player assigns education, part-time jobs, rest and vacation, and stats shift with the assignments.
  - Rest is mandatory, or illness and poor performance follow.
  - Jobs trade money against training time.
  - A fixed yearly calendar gives the eight-year run a predictable frame.
  - The stated design intent is multiple branching endings and replay.
  - Reviewers repeatedly criticize the loop as repetitive.
  - Sources: [CRPG Addict on PM2 (2024)](https://crpgaddict.blogspot.com/2024/05/game-514-princess-maker-2-1993.html); [Wikipedia, Princess Maker](https://en.wikipedia.org/wiki/Princess_Maker_(video_game)); [Wikipedia, Princess Maker 2](https://en.wikipedia.org/wiki/Princess_Maker_2); [Noobfeed, Children of Revelation review](https://noobfeed.com/reviews/princess-maker-children-of-revelation-review)
- **Game Dev Tycoon (Greenheart Games; Patrick & Daniel Klug, 2012).** **[studio sources]**
  - Inspired by Kairosoft's Game Dev Story. The aim was "finer control over the decisions of what to focus on."
  - Known for a piracy experiment in which pirated copies made the player's studio go bankrupt from in-game piracy.
  - No full design postmortem found.
  - Sources: [Greenheart blog](https://greenheartgames.com/blog); [Wikipedia, Greenheart Games](https://en.wikipedia.com/wiki/Greenheart_Games)
- **Music-career and band-manager sims.** **[commercial; no academic literature found]**
  - Rock Manager (2001). — [Wikipedia](https://en.wikipedia.org/wiki/Rock_Manager)
  - Music Band Manager, mixed Steam reviews. — [Steam](https://store.steampowered.com/app/730410)
  - Rockbeasts, a 1990s touring-manager RPG about "rebels or sellouts" narrative choices. — [Gematsu](https://www.gematsu.com/games/rockbeasts)
  - Label Maker. — [itch.io](https://josh04.itch.io/label-maker)
  - Gentle People, a 1960s label sim with devlogs on recording, gig and media systems. — [devlog](https://josh04.itch.io/gentle-people/devlog/868330/tinkering-2)
  - MTV Star Factory: matching genre-specialist managers improves bands. — [Gamezebo review](https://www.gamezebo.com/reviews/mtv-star-factory-review/)
  - A "grunge band" management game. — [Hypebot](https://www.hypebot.com/a-new-video-game-lets-you-manage-a-90s-grunge-band-its-so-fun.md)
  - "Indie Band Oregon Trail." — [Riverfront Times](https://riverfronttimes.com/music/introducing-indie-band-oregon-trail-the-hardest-videogame-ever-2679876)

### Inferences
- Content-volume benchmark: KoDP-scale "scene" games needed about 400–600 hand-written scenes and 3–4 years. Denavi's weighted catalog should plan for scale through combinatorial variation (relationships, career stage, money state) rather than raw scene count.
- Reigns' "lose at either extreme" meters are a cheap way to make Denavi's six variables two-sided. For example, too much reputation could invite envy or scrutiny, too little cash could lead to debt spirals.
- Princess Maker's rest-or-illness rule maps directly onto Denavi's weekly hour plan plus health variable. Reviewers' repetitiveness complaint argues for situation variety tied to the plan, not just stat deltas.

### Gaps
- No primary design writing was retrieved this session for:
  - BitLife (Candywriter)
  - The Sims (Will Wright's talks on "possibility space" and motives)
  - Football Manager (Miles Jacobson)
  - Hustle Cat (actually a dating visual novel with a café-job frame, not a music-career sim; probably not comparable)
- Leads to verify: Will Wright GDC talks; Football Manager GDC/press interviews; Kairosoft's Game Dev Story; Gamasutra "Postmortem" series entries for life sims.
- No academic study of music-career game design was found.

---

## 3. Dice, displayed vs. true odds, loss aversion, perception of randomness

### Takeaway
There is strong designer consensus, but it is opinion: players read displayed percentages emotionally and over-attribute failures at high odds (Meier, Solomon). XCOM's config files show hidden aim assist on displayed odds of 50% or more. There is one solid empirical game study: Tomé et al., CHI PLAY 2020, finding that in-game loss aversion is real and scales with stakes.

### Cited Findings
- **Sid Meier, GDC 2010 keynote, "The Psychology of Game Design (Everything You Know Is Wrong)."** **[opinion/anecdote]**
  - Civilization (Revolution) playtesters complained about losing a 3:1 battle (about 25% loss rate) but credited their own strategy when they won at 1:3.
  - The team added more dice rolls per battle so results regressed toward the expected outcome, and rebalanced so 3:1 favored the player more.
  - Players also did not treat 20:10 as equal to 2:1.
  - Sources: [Game Developer, "GDC: Sid Meier's Lessons On Gamer Psychology"](https://www.gamedeveloper.com/game-platforms/gdc-sid-meier-s-lessons-on-gamer-psychology); [Game Informer, "Gamers aren't logical"](https://gameinformer.com/b/news/archive/2010/03/12/sid-meier-gamers-arent-logical); [VentureBeat quotes](https://venturebeat.com/2010/03/12/quotes-from-sid-meiers-keynote-gdc-speech); [Strong Museum blog](https://www.museumofplay.org/blog/gdc-2010-game-psychology-101/)
  - Reports differ on whether the game was Civ or Civ Revolution.
- **Jake Solomon (XCOM 2).** **[opinion]**
  - "Players may view that number not from a mathematical sense, but from an emotional sense."
  - He used randomness carefully and acknowledged that players don't read 85% as "15% miss."
  - Source: [Game Developer, "Jake Solomon explains the careful use of randomness in XCOM 2"](https://www.gamedeveloper.com/design/jake-solomon-explains-the-careful-use-of-randomness-in-xcom-2-)
- **XCOM 2 hidden aim assist.** **[config evidence, community-sourced]**
  - Config keys `ReasonableShotMinimumToEnableAimAssist=50` and `MaxAimAssistScore=95` imply hidden help on shots displayed at 50% or more.
  - Difficulty-dependent accuracy multipliers are reported by users, not by Firaxis.
  - One player's logs found hit rates in line with displayed odds.
  - Sources: [Steam discussion](https://steamcommunity.com/app/268500/discussions/0/2944746708998250511); [Giant Bomb blog "XCOM 2 Is (Un)Fair"](https://www.giantbomb.com/profile/mirado/blog/xcom-2-is-un-fair/112632/)
  - No official Firaxis quantification was found.
- **A recent example of the same approach:** the superhero comedy *Dispatch* reportedly auto-succeeds anything over 76% displayed. — [PC Gamer](https://www.pcgamer.com/games/strategy/just-like-xcom-superhero-comedy-dispatch-cheats-random-percentages-of-success-in-the-players-favor-anything-that-had-over-a-76-percent-success-chance-would-automatically-succeed) (reported; not independently verified)
- **Tomé, N. B. R., Klarkowski, M., Gutwin, C., Phillips, C., Mandryk, R. L., Cockburn, A. (2020), "Risking Treasure: Testing Loss Aversion in an Adventure Game."** CHI PLAY 2020, DOI 10.1145/3410404.3414250. **[empirical]**
  - Method: N=96 MTurk players; a Zelda-style game with 18 gold wagers at varying win:loss ratios.
  - Players refused wagers until the ratio was strongly favorable (clear loss aversion).
  - Loss aversion was stronger when more gold was at stake.
  - Gender, age, player type and gambling risk did not substantially change it.
  - Losing a wager reduced satisfaction more than winning raised it.
  - Sources: [DOI](https://doi.org/10.1145/3410404.3414250); [author PDF](https://hci.usask.ca/wp-content/cache/mendeley-file-cache/6eb59aeb-38be-37ad-950c-7c625cb4cce2.pdf)
- **Pseudo-randomness and pity timers.** Riot's Paul Sottosanti, cited in a Nautilus feature: once players notice pseudo-randomness, it risks undermining the joy of getting lucky. **[opinion]** — [Nautilus, "How designers engineer luck into video games"](https://nautil.us/how-designers-engineer-luck-into-video-games-236363)
- **Opinion essay:** more dice means less variance, yet players often feel the opposite. **[opinion]** — [Game Developer, "Take a Chance: The Illusion of Randomness in Games"](https://www.gamedeveloper.com/design/take-a-chance-the-illusion-of-randomness-in-games)
- **Student thesis:** player risk estimates diverge from a game's supplied probabilities. **[thesis]** — [Aalborg University, "Probability in Video Games"](https://projekter.aau.dk/projekter/files/202105490/Probability_in_Video_Games.pdf)
- **Non-game study:** gains and losses both lower judged randomness. Zysberg & Kimhi, *J. Gambling Studies*, N=110. **[empirical]** — [Springer PDF](https://link.springer.com/content/pdf/10.1007%2Fs10899-011-9289-2.pdf)

### Inferences
- Denavi's "d100 vs. threshold with visible modifiers" is the XCOM model. The designer evidence suggests three options:
  - (a) keep displayed odds honest, but soften streaks with a bad-luck mitigation, e.g. +X% after consecutive failures, shown as a visible modifier such as "persistence";
  - (b) show odds in words for high values ("almost certain");
  - (c) never let a high-odds failure cause an irreversible loss.
- Making mitigation *visible* as a modifier avoids Sottosanti's "discovered cheating" problem, which fits Denavi's transparent-modifiers philosophy.
- Tomé et al. imply that players will avoid risky options for cash and debt more than expected value would justify, and more so at high stakes. If the design wants players to take career risks (quitting a job, recording an album), the upside should be clearly larger than the downside, or losses should be framed as recoverable.

### Gaps
- Sid Meier's GDC 2010 video is on GDC Vault but was not watched. Details come from press coverage.
- No peer-reviewed study comparing displayed vs. true odds in games was found. Kahneman & Tversky's prospect theory, including probability weighting, is the presumed theory base but was not fetched this session.

---

## 4. Serious games and simulations on personal finance, career decisions, artist careers and life planning

### Takeaway
Evidence exists but is thin. For finance games, randomized evidence shows gains in knowledge and confidence, but little on actual behavior. For career-choice games, small RCTs and quasi-experiments show gains in career-adaptability self-reports. No academic studies of artist or musician career games were found.

### Cited Findings
- **Maynard, N. et al. (2012), "Can Games Build Financial Capability? Financial Entertainment research overview" (RAND WR-963 / Doorways to Dreams).** **[empirical, RCT]**
  - Low- and moderate-income adults were randomly assigned to play *Farm Blitz* or to read a brochure.
  - Outcomes were pre/post financial knowledge and self-confidence.
  - The DOL CLEAR clearinghouse rated the causal evidence high quality.
  - Sources: [RAND WR963 PDF](https://www.rand.org/content/dam/rand/pubs/working_papers/2012/RAND_WR963.pdf); [CLEAR review](https://clear.dol.gov/Study/Can-games-build-financial-capability-Financial-entertainment-research-overview-Maynard-et-al)
  - Effect sizes not extracted this session.
- **FDIC, "How Money Smart Are You?" games evaluation.** **[quasi-experimental]**
  - Positive associations with subjective knowledge, skill and well-being.
  - Not enough evidence of gains in *objective* knowledge.
  - Source: [FDIC](https://www.fdic.gov/node/125256)
- **Suna & Aprea (2026), "Serious Games in Financial Education: A Scoping Review and Critical Appraisal."** Reports a lack of empirical research on the instructional design of such games. **[review]** — [Uni Mannheim PDF](https://www.uni-mannheim.de/media/Lehrstuehle/bwl/Aprea/Dokumente/Suna___Aprea__2026_._Serious_Games_in_Financial_Education_A_Scoping_Review_and_Critical_Appraisal.pdf)
- **Platz & Juettler (2025), PLOS One.** Varies core game mechanics and reflection prompts in a finance game and measures play experience. **[empirical]** — via [Uni Konstanz project page](https://wiwi.uni-konstanz.de/en/schumann/research/research-projects/current-projects/game-based-learning-and-financial-literacy)
  - Results not extracted.
- **Mainz Discussion Paper 2603.** Three-arm RCT with 704 Italian undergraduates trading fictitious assets. **[empirical]** — [PDF](https://download.uni-mainz.de/RePEc/pdf/Discussion_Paper_2603.pdf)
  - Results not extracted.
- **like2be (University of Basel, 2023).** Intervention with 809 lower-secondary adolescents. The serious game stimulated cognitive processes in career-choice classes; the authors note limited occupational coverage. **[empirical, quasi-experimental]** — [PDF](https://bildungswissenschaften.unibas.ch/fileadmin/user_upload/bildungswissenschaften/04_Forschung/Dokumente/Career-Choice-With-the-Serious-Game-Like2be.pdf)
- **Youth@Work (Iceland/Romania).** **[empirical, RCT, small]**
  - 93 high-school students; game vs. paper version of the same activities.
  - Game players showed faster growth in career adaptability ("concern," "control," "confidence").
  - Source: [Interactive Learning Environments, 10.1080/10494820.2017.1402062](https://informahealthcare.com/doi/full/10.1080/10494820.2017.1402062)
- **MeTycoon (Coventry).** Reports reach only: 38,097 site visits and 408,247 views of embedded content. No outcome measures. — [CORE PDF](https://core.ac.uk/download/162613881.pdf)
- **MIT CHI PLAY 2022 (Kao et al.).** Protocol for studying how design decisions affect a career-exploration game's effectiveness. Not a results paper. — [PDF](https://people.csail.mit.edu/dkao/pdf/chiplay2022exploration.pdf)
- **UK nursing/midwifery career game (2024).** Pre/post with 137 sixteen- and seventeen-year-olds; improved *perceptions* of the professions. — [BMC Nursing](https://link.springer.com/10.1186/s12912-024-02045-1)

### Inferences
- If Denavi aims for real-world effects (e.g. for CFT students or musicians), the literature suggests realistic targets: self-efficacy, career adaptability and financial knowledge or confidence, not behavior change.
- Reflection prompts (studied by Platz & Juettler) and the narrative epilogue are a natural place to add a debrief.

### Gaps
- No academic serious games on artist or musician careers were found. Candidate search terms: "music business education game," "creative careers simulation," "arts entrepreneurship serious game."
- Long-term behavioral effects (saving, debt) of finance games: none found.
- Effect sizes for Maynard et al. and the Mainz RCT were not extracted.

---

## 5. Patterns for opportunity cost, deadlines, "what you missed," and relationships/NPC bonds

### Takeaway
The deepest academic models of NPC relationships in narrative sims are:
- **Comme il Faut / Prom Week** (McCoy, Treanor, Samuel, Reed, Mateas, Wardrip-Fruin): about 5,000 authored "social considerations" over relationship networks.
- **Versu** (Evans & Short, 2014): social practices as joint plans offering affordances to autonomous agents.

For opportunity cost and deadlines, the clearest found pattern is Princess Maker's slot-budget calendar, where work competes with training and rest. No primary source on "what you missed" feedback was found this session.

### Cited Findings
- **Comme il Faut / Prom Week.** **[academic system + game]**
  - The "social physics" engine uses about 5,000 social considerations or rules that decide what characters want and how they respond.
  - The authors explicitly do *not* aim to model social cognition accurately. They draw loosely on social and psychological theories to make playable experiences.
  - Sources: [McCoy et al., "Prom Week: Designing past the game/story dilemma" / AIIDE papers](https://ojs.aaai.org/index.php/AIIDE/article/view/12381); [Comme il Faut: A System for Authoring Playable Social Models (AIIDE)](https://ojs.aaai.org/index.php/AIIDE/article/view/12454); [McCoy et al. 2014, "Social Story Worlds With Comme il Faut," IEEE TCIAIG (PDF)](https://cs.uky.edu/~sgware/reading/papers/mccoy2014cif.pdf); [UCSC news 2012](https://news.ucsc.edu/2012/02/prom-week/)
  - CiF was later renamed **Ensemble**. — [AAAI](https://ojs.aaai.org/index.php/AIIDE/article/view/12662)
  - Note: the AIIDE 12381 entry is titled "The Prom: An Example of Socially-Oriented Gameplay."
- **Evans, R. & Short, E. (2014), "Versu—A Simulationist Storytelling System."** IEEE TCIAIG 6(2): 113–130. **[academic system]**
  - Text-based simulationist interactive drama with autonomous agents.
  - Social practices describe recurring situations, as successors to Schank's scripts. They are implemented as reactive joint plans that *offer affordances* but never control agents.
  - Practices are role-agnostic.
  - Sources: [PDF](https://www.cs.uky.edu/~sgware/reading/papers/evans2014versu.pdf); [Evans, "Computer Models of Constitutive Social Practices" (PhilArchive)](https://philarchive.org/rec/EVACMO)
  - IEEE metadata misnames the first author as "Roger."
- **Short on character memory and knowledge**: [emshort.blog 2019](https://emshort.blog/2019/03/05/describing-a-procedurally-generated-world/)
- **Princess Maker time budget**: work vs. training vs. rest competing for monthly slots (see section 2). — [Noobfeed](https://noobfeed.com/reviews/princess-maker-children-of-revelation-review); [Wikipedia](https://en.wikipedia.org/wiki/Princess_Maker_(video_game))
- **Opportunity deck as scarcity**: a limited hand from a larger pool forces choosing among visible opportunities, a natural opportunity-cost device. **[opinion]** — [emshort.blog](https://emshort.blog/tag/fallen-london/)

### Inferences
- For Denavi's bond and trust, fights and repairs:
  - CiF's lesson: many small, authored, legible rules over a relationship graph beat a psychologically "accurate" model.
  - Versu's lesson: model recurring situations (rehearsal, gig, family lunch, grant committee) as practices offering role-based affordances. This suits a catalog of situations with NPC roles filled at draw time.
- "What you missed" feedback can be built from storylets that were eligible but not drawn, or whose deadline expired. Surfacing those in the epilogue or quarterly summary turns opportunity cost into narrative. This is an inference, not a sourced pattern.
- Grant calls with deadlines and letters behave like Fallen London's multi-step quality-gated arcs. Short's advice to surface important storylets with ranking or colors applies to deadline visibility.

### Gaps
- No primary source found for "what you missed" or FOMO feedback patterns. Leads:
  - Frostpunk / This War of Mine end-of-game recaps
  - Pentiment's (Josh Sawyer) talks on consequences and time
  - Persona's calendar and social links
  - Stardew Valley
  - Academic work on "regret" in games
- Not verified this session.
- No designer source was found on The Sims' motive and relationship decay, on BitLife's relationship meters, or on Persona social links (Persona would be a highly relevant calendar-plus-bonds comparison).
- James Ryan's *Talk of the Town* / "Curating Simulated Storyworlds" (UCSC 2018 dissertation) is a likely relevant lead but was not verified.
