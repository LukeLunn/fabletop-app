# Fabletop App: Build Plan

A living plan. It refines the phases in the roadmap, and changes as we learn.
Rules live in `docs/rules/`; this file is about **how we build the app**.

**This file is the progress tracker.** Each new session starts by reading
"Where we are" below. At the end of a session or phase, update it (and the step
list in section 7) and commit it with the code.

**Where we are:** Phases 1 and 2 are done, and Phase 3 is done up to 3.3
(114 tests). Next step: **3.4 `resources.ts`**.

Decisions made along the way:

- Creation messages are plain strings in a "do this (you have that)" style.
- Each ability has one main `type` (option A). Types can blend in the rules,
  but the main type picks the UI template. Making it configurable can come later.
- The Hybrid "different disciplines" rule is not checked yet, because ability
  categories are free flavour for now.
- The whole-number checks in `validateCreation` should move into the loading
  code in Phase 4. The UI can't create fractions, but saved files can.

---

## 1. What we are building

A static web app (no server) that a player or GM opens on a phone or laptop at
the table. It can:

1. **Create a character** with live rule checking (points, fabled skills, abilities).
2. **Show a character sheet** with skills, drives, resistances, marks, scars, abilities and loadout.
3. **Roll dice** for a skill: pick drives to spend, see the Fable Die, choose the result, see the outcome and any drive recovery, and reroll with a resistance.
4. **Track a quest**: marks and scars, the recovery pool (Heal, Rally, Prepare), objectives and the party ability.
5. **Level up** the party: proficiency, the Well, and advancement choices.
6. **Save** everything in the browser, and **export/import** characters as JSON files.

Everything runs in the browser. Data stays on the device unless exported.

### Rough size

| Part              | Files               | Approx. lines (code + tests) |
| ----------------- | ------------------- | ---------------------------- |
| Engine (rules)    | ~10 modules + tests | 2,000 to 3,000               |
| Data (rule prose) | 3 to 4 JSON files   | 300                          |
| Storage           | 4 modules + tests   | 500 to 800                   |
| UI (React)        | 25 to 35 components | 2,500 to 3,500 incl. CSS     |
| **Total**         | **~50 to 60 files** | **~5,000 to 7,500**          |

That is roughly **40 to 50 tutoring steps** at our current pace. It is a real
project, but every piece is small. Nothing in it is hard on its own; the
challenge is keeping it organised, which is what the folder plan is for.

---

## 2. Architecture

```
                  src/ui        React components: show state, send user actions.
                    │           No rules here: it calls the engine.
       ┌────────────┼─────────────┐
       ▼            ▼             ▼
   src/data     src/engine    src/storage
   rule prose   pure rules    load/save, import/export,
   (JSON)                     validation, schema versions
```

**Arrows only point down.** The engine imports nothing from UI or storage.
Storage may import engine _types_. The UI uses all three.

### Design principles (the ones we have already used, kept on purpose)

- **Pure engine.** Functions take data and return new data. No `Math.random`
  without injection, no `Date.now`, no DOM, no storage. That makes every rule
  testable with a plain table, as with `resolveOutcome`.
- **Immutable updates.** `spendDrives(character, ...)` returns a _new_
  character instead of changing the old one. This is what React needs, and it
  makes undo almost free later.
- **Derived, not stored.** If it can be calculated (resistance maximums, the roll
  level, the Well threshold), calculate it. Stored copies drift out of sync.
- **Throw for bugs, return issues for user input.** A level of 2.5 is a
  programmer error, so throw. A character with 8 skill points is a user mistake
  the UI must _show_, so return a list of issues.
- **Validate at the boundaries.** Data from JSON files and `localStorage` is
  `unknown` until checked. Once checked, the types are trusted everywhere else.
- **Make invalid states unrepresentable** where it is cheap (literal unions,
  discriminated unions), and validate where it is not.

---

## 3. File-by-file plan

### `src/engine/` (pure rules)

| File             | Status  | Responsibility                                                                 |
| ---------------- | ------- | ------------------------------------------------------------------------------ |
| `skills.ts`      | ✅ done | Skills, categories, `getSkillCategory`.                                        |
| `dice.ts`        | ✅ done | Rolling, criticals, outcomes, choosing a result.                               |
| `recovery.ts`    | ✅ done | What an outcome _earns_: `Recovery` union (none / roller drive / party).       |
| `rollLevel.ts`   | ✅ done | Skill points + Prepare + drives spent + bonus dice gives the roll level.       |
| `character.ts`   | ✅ done | `Character`, `Ability` and ability types, `maxResistances`.                    |
| `creation.ts`    | ✅ done | `validateCreation(character): string[]` for every creation rule.               |
| `resources.ts`   | next    | Spend/recover drives and resistances with caps. Apply a `Recovery`.            |
| `harm.ts`        |         | Marks, overflow into scars, pool clearing, scar skill moves, death at 3 scars. |
| `quest.ts`       |         | Recovery pool size and use (Heal, Rally, Prepare), end-of-quest reset.         |
| `levelling.ts`   |         | Proficiency, the Well threshold, valid advancement choices, applying them.     |
| `probability.ts` | stretch | Exact odds of each outcome per level (see section 6).                          |

Signature sketches (specs, not code: you write the bodies):

```ts
// recovery.ts
type Recovery =
  | { kind: "none" }
  | { kind: "roller-drive"; category: Category }
  | { kind: "party" };
recoveryFor(outcome: Outcome, skill: Skill, fabled: boolean): Recovery

// rollLevel.ts
rollLevel(base: number, opts: { drivesSpent: number; prepared: boolean; bonusDice: number }): number
rerollLevel(base: number, prepared: boolean): number   // drives already spent stay spent

// character.ts
type Character = {
  id: string; name: string; concept: string;
  characterClass: "martial" | "specialist" | "caster" | "hybrid";
  level: number;
  skills: Record<Skill, number>;
  fabled: readonly Skill[];
  drives: Record<Category, { max: number; current: number }>;
  resistancesSpent: Record<Category, number>;  // the maximum is derived from max drives
  marks: { physical: number; mental: number };
  scarsThisQuest: number;
  scars: readonly Scar[];          // narrative text + which skill lost/gained a point
  abilities: readonly Ability[];   // free text + type flags + tier
  prepared: Skill | null;
  loadout: Loadout;                // attire, weapons, pack identity + up to 5 draws
  items: readonly string[];
  objectives: readonly Objective[];
}
resistanceMax(character, category): number   // floor(max drives / 3)

// harm.ts
takeMarks(character, pool: "physical" | "mental", count: number): HarmResult
// HarmResult says what happened: marks placed, scar triggered, dead?
applyScar(character, from: Skill, to: Skill, description: string): Character

// levelling.ts
wellThreshold(level: number): number          // 12, 18, 24 ... (6 more each level)
questProficiency(questObjectivesDone: number, personalDonePerPlayer: number[]): number
advancementOptions(newLevel: number): AdvancementOption[]  // abilities on 3, 6, 9...
validateAdvancement(choices: [AdvancementOption, AdvancementOption]): Issue[]
```

One extra test file is worth calling out: **`workedExamples.test.ts`**. It turns
every roll in `Combat.md` into a test row (pool, level, fabled, expected
outcome, expected recovery). The rules docs and the engine then check each
other. (This is how the holy-water example was found to be a secret critical.)

### `src/data/` (rule prose as JSON)

Numbers that drive logic (7 skill points, a max of 2 at creation) stay as
**typed TS constants in the engine**, because the compiler checks them. JSON is
for **text the UI shows**: skill descriptions and examples, class blurbs, and
advancement option labels. Files: `skills.json`, `classes.json`,
`advancement.json`, and maybe `packs.json` (example pack identities).

Later possibility: show the actual `docs/rules/*.md` inside the app (Vite can
import a file as a string), so the app and the rules can never disagree.

### `src/storage/`

| File              | Responsibility                                                            |
| ----------------- | ------------------------------------------------------------------------- |
| `schema.ts`       | Runtime validators for `Character`, `Party`, `Campaign` (from `unknown`). |
| `migrations.ts`   | Every saved file has a `version`. Old versions are upgraded step by step. |
| `localStore.ts`   | Save/load/list/delete using an injected `Storage` (fake one in tests).    |
| `exportImport.ts` | Turn data into a downloadable `.json` file, and read an uploaded one.     |

**A decision for you then:** hand-written validators (teaches narrowing
`unknown`, more code) vs **Zod** (the most popular; like Pydantic) vs
**Valibot** (same idea, much smaller bundle). I would write one by hand first to
learn it, then decide.

### `src/ui/` (React)

```
src/ui/
  main.tsx                 entry: mounts <App/>
  App.tsx                  layout + navigation between views
  state/
    useCharacters.ts       load/save list via storage
    characterReducer.ts    useReducer: actions call engine functions
  views/
    CharacterListView.tsx
    CreationWizard/        one component per step: Class, Skills, Drives,
                           Fabled, Abilities, Loadout, Objectives, Review
    CharacterSheetView.tsx
    RollerView.tsx
    QuestView.tsx          recovery pool, objectives, party ability, Well
    LevelUpView.tsx
    RulesView.tsx          (stretch) renders docs/rules
  components/
    Die.tsx                SVG die face; Fable Die styled differently
    DicePool.tsx           a rolled pool; click a die to choose it
    SkillRow.tsx           name, pips, fabled marker, roll button
    PipTrack.tsx           reusable N-of-M boxes (drives, marks, resistances)
    MarkPool.tsx           5 boxes that overflow into a scar
    AbilityCard.tsx
    OutcomeBanner.tsx      outcome + recovery, announced to screen readers
    IssueList.tsx          shows validation issues from the engine
  styles/
    tokens.css             colours, fonts, spacing as CSS variables
    global.css
```

**The reducer is the bridge.** Each UI action becomes an engine call:
`{ type: "spend-drives", category, count }` → `spendDrives(state, category, count)`.
The engine stays pure. React only holds the current value and re-renders.

**Navigation:** start with a simple `view` state in `App` (no router library).
If we want URLs per page later, use **hash routing** (`#/sheet/123`), because
GitHub Pages cannot rewrite paths to `index.html`.

---

## 4. Tooling still to come

| Tool                             | When         | Why                                                           |
| -------------------------------- | ------------ | ------------------------------------------------------------- |
| **Vite**                         | Phase 5      | Dev server with instant reload, and builds the static site.   |
| **React + @vitejs/plugin-react** | Phase 5      | UI library; JSX support.                                      |
| **jsdom + Testing Library**      | Phase 5      | Test components the way a user sees them ("click Roll").      |
| **Fontsource**                   | Phase 5      | Self-hosted fonts via npm: works offline, no Google tracking. |
| GitHub Pages deploy workflow     | End of Ph. 5 | Build on push to `main` and publish.                          |
| Playwright (optional)            | Phase 6+     | End-to-end tests in a real browser. Alternative: Cypress.     |
| fast-check (optional)            | Any time     | Property-based tests (TS's version of Hypothesis).            |

npm scripts we will add:

```
"dev":        "vite"              local server with hot reload
"build":      "vite build"        writes dist/ (already gitignored)
"preview":    "vite preview"      serve dist/ locally to test the real build
"test:watch": "vitest"            re-run tests on save
"coverage":   "vitest run --coverage"
"check":      ...existing... + build   so CI catches build failures too
```

CI: `check.yml` already runs `npm run check`. We will add `deploy.yml` using
GitHub's official Pages actions (build → upload the artifact → deploy), and set
`base: "/fabletop-app/"` in `vite.config.ts` because Pages serves from a subpath.

---

## 5. Look and feel

### Direction

Your vault is "Illuminated Worlds", and the game is _Fable_-top, so a
**storybook / illuminated manuscript** feel fits: warm parchment, dark ink,
gilded accents for the Fable Die and fabled skills, and a decorative serif for
headings. It should still be clean and fast to read at a busy table. Decoration
belongs in headers and borders, never inside the numbers.

### How styling will work

- **Plain CSS + CSS variables (design tokens)** in `tokens.css`, with
  **CSS Modules** (`Die.module.css`) for component styles. Vite supports both
  with zero setup. Alternatives: Tailwind (fast, but you learn Tailwind instead
  of CSS) or a component library like MUI (quick, but looks generic). For a
  learning project with a distinct look, plain CSS is the better teacher.
- **Tokens:** `--ink`, `--parchment`, `--gold` (Fable Die, fabled skills),
  and one colour per category: `--physical` (rust red), `--mental` (deep blue),
  `--magical` (violet). The same three colours appear on skills, drives and
  resistances, so categories are recognisable at a glance.
- **Dark mode** by redefining the tokens under `prefers-color-scheme: dark`
  (a candlelit theme: dark brown, cream ink).
- **Fonts:** a display serif for headings (e.g. _Cormorant_ or _IM Fell_),
  plus a very readable body font. Self-hosted with Fontsource.
- **Phone first.** It will mostly be used at the table. A single column on phones,
  with the sheet in two columns on wider screens.

### Artwork and graphics

- **Dice are drawn in code** as SVG (a rounded square plus pips placed by face
  value). Tiny, sharp at any size, and easy to style (gold Fable Die,
  highlighted chosen die, faded unchosen dice). No image files needed.
- **Icons** (drives, marks, scars, resistances) as small inline SVGs.
- **Your own art** (class illustrations, borders, a logo) goes in
  `src/assets/`. Imported files get cache-busting names from Vite. Use SVG for
  line art and WebP for paintings. Check licences on anything you didn't make.
- **Motion:** a short dice-roll animation and a gold flash on a critical
  success, turned off for users with `prefers-reduced-motion`.

### Accessibility (built in from the start, not bolted on)

Real `<button>`s, visible keyboard focus, outcomes announced via `aria-live`,
colour never the _only_ signal (the Fable Die also has a label/shape), and
contrast checked for both themes.

---

## 6. More complex additions (after the core works)

Roughly in order of value for effort:

1. **Outcome probability calculator.** Exact odds of each outcome per level,
   fabled or not, by enumerating every pool (6^8 ≈ 1.7M at level 8, fine) or
   by smarter counting. Shown as a chart in the roller ("drive or not?"). It also
   helps game design: you can see what drives _really_ buy. Very data-science.
2. **Roll log** for the session, and **undo** (easy because state is immutable).
3. **Worked-example tests** for every doc example (see section 3), plus
   **property-based tests** (e.g. "a fabled roll is never worse than the same roll
   unfabled").
4. **Offline / installable app (PWA)** so it works with no signal at the table.
5. **Printable character sheet** with `@media print` CSS, or a PDF export.
6. **In-app rules viewer** rendering `docs/rules/*.md`.
7. **GM view:** the whole party's marks and drives at a glance, plus quest objectives.
8. **Shared party state across devices.** This is the big one: it needs a
   backend (e.g. Supabase or Firebase) or peer-to-peer sync, so the app is no
   longer purely static. Exporting and importing JSON covers most needs first.
9. 3D dice physics (e.g. a dice-box library). Fun, heavy, purely cosmetic.

---

## 7. Step-by-step roadmap

Each step = explain the concept → you write it → tests → checkpoint → commit.
New TypeScript ideas are listed so you can see the learning path.

**Phase 2: dice** ✅

- 2.5 `recovery.ts`: tagged object types, `switch` with no `default`, `toEqual` vs `toBe`. ✅
- 2.6 `rollLevel.ts`: an object as named arguments, default values. ✅
- 2.7 `workedExamples.test.ts`: the Combat.md fights as tests. ✅

**Phase 3: character and creation**

- 3.1 `Character` type and `maxResistances`: `Record`, `readonly`, `level`. ✅
- 3.2 `validateCreation`: return a list of problems instead of throwing, loops, `reduce`, `Set`. ✅
- 3.3 Abilities: `ABILITY_TYPES`, `.some`, `.map`, no repeated abilities. ✅
- 3.4 `resources.ts`: current drives and resistances used, spending and
  recovering with caps, applying a `Recovery`, returning updated copies.

**Phase 4: data and storage**

- 4.1 JSON prose files, `resolveJsonModule`, typing imported JSON.
- 4.2 `unknown` and narrowing: a hand-written `parseCharacter`.
- 4.3 Choose a validator (hand-written / Zod / Valibot).
- 4.4 `localStore.ts` with an injected fake `Storage` (same trick as `random`).
- 4.5 Export/import files: `Blob`, `async`/`await`, Promises (TS's asyncio).
- 4.6 Schema `version` and the first migration.

**Phase 5: UI**

- 5.1 Vite + React setup: `index.html`, `main.tsx`, JSX, the dev server.
- 5.2 `<Die>` SVG component: props, rendering from data.
- 5.3 Roller view: `useState`, events, calling the engine, choosing a die.
- 5.4 Design tokens and global styles; dark mode.
- 5.5 Character sheet (read-only) from a sample character.
- 5.6 Sheet interactivity with `useReducer`.
- 5.7 Creation wizard with live `IssueList`.
- 5.8 Character list + saving via storage (`useEffect`).
- 5.9 Component tests with Testing Library.
- 5.10 Deploy to GitHub Pages. 🎉 First usable version.

**Phase 6: the rest of the game**

- 6.1 `harm.ts` + mark pools and the scar flow in the UI.
- 6.2 `quest.ts` + Quest view (recovery pool, objectives, party ability).
- 6.3 `levelling.ts` + Level-up view.
- 6.4 Campaign: a party of characters, the Well across quests.
- 6.5 Polish: accessibility pass, print styles, PWA.

**Phase 7: stretch** (section 6), picked by what you find most fun.

Why build the UI before harm/levelling, rather than finish the whole engine first?
A usable roller and sheet early is motivating, and each later feature then goes
in as a thin vertical slice (engine + tests + UI) you can use straight away.
The rule "logic never lives in components" still holds throughout.

---

## 8. Open rule questions (to answer before the step that needs them)

Not guessed; these need your call. Answers go into `docs/rules/`.

1. **Mark overflow (6.1):** a character on 4 physical marks takes 3. One fills
   the pool, one triggers the scar and clears the pool. Does the third land in
   the fresh pool, or is it lost?
2. **Two scars at once?** Can a single big hit cause more than one scar?
3. **Bonus dice (2.6):** do extra dice from passive abilities apply to resistance rerolls?
4. **Penalty dice (2.6):** how does a penalty die (e.g. overburden) work? Does it
   lower the level? What happens below level 0?
5. **Drives at creation (3.3):** any limit per category (e.g. could all 7 go into
   Physical)?
6. **Ability disciplines (3.4):** are "disciplines" exactly the three categories
   (Physical, Mental, Magical)? Does a Caster's two non-passive abilities both
   need to be magical?
7. **Ability tiers (3.1):** is there a numbered tier (1, 2, 3...) with a maximum,
   or is it free text?
8. **Advancement "+2 drive points" (6.3):** must both go into one category, or can
   they be split?
9. **Skill maximum with scars (6.1):** a scar can't push a skill above 3. If every
   other skill is at 3 or 0, is the scar still forced to move a point?

---

## 9. Not doing (for now)

Accounts and logins, a server, real-time multiplayer, rules automation for
free-text abilities/items (the GM judges those), and enemy stat blocks (the
game has none by design).
