# CLAUDE.md

Cross-platform mobile test framework: Mobilewright 1.3.0 + TypeScript, one suite for Android and iOS, testing the Sauce Labs sample app 2.7.1.

**`SPEC.md` is the source of truth** (decisions, config, phases, phase status). `requirements.md` is the original brief; where they differ, `SPEC.md` wins. Do not repeat the spec here. Link to it.

## Commands

```bash
npx mobilewright doctor                       # check Android + iOS setup
emulator -avd Pixel_9_Pro                     # start Android emulator
xcrun simctl boot "iPhone 14"                 # start iOS 18.2 simulator (D12)
npm run test:android                          # Android tests
npm run test:ios                              # iOS tests
npm run test:all                              # Android then iOS, one report (also: npm test)
npm run test:smoke                            # @smoke tests, Android then iOS
npm run test:health                           # @health: every key locator matches one element, Android then iOS
npm run lint                                  # ESLint (missing awaits, test.only, wrong imports)
npm run format                                # Prettier (format:check to only check)
npm run typecheck                             # tsc --noEmit
npm run report                                # build and open the Allure report
npx mobilewright show-report                  # open the HTML report
```

The npm scripts set `APP_ENV=qa EXECUTION=local DO_NOT_TRACK=1` (D13, D22). Plain `npx mobilewright test` stops with an error unless you set them yourself.

Devices must already be running before a test run (SPEC D5). Both platforms at once: `npm run run:android` and `npm run run:ios` in two terminals; this Mac struggles with both busy (SPEC §6, §16). `npm run record -- tests/checkout` runs both at once with video and keeps only the latest run in `recordings/`. App files: see SPEC §3 for the download command. Each test script clears old results first.

## Folder layout

```text
config/          env.ts, apps.ts, devices/android.ts, devices/ios.ts
src/platform/    by-id.ts, device-logs.ts
src/screens/     one class per screen
src/components/  header, menu, product card
src/flows/       login, shopping, checkout
src/fixtures/    test + expect with screens, flows, users
src/data/        users, products, customers
tests/           auth, catalog, cart, checkout, e2e
scripts/         test-all.sh (Android then iOS), record.sh + make-recordings.sh (videos)
apps/            git-ignored app files
recordings/      git-ignored, latest recorded run only
.claude/skills/  locator-strategy, wait-strategy (SPEC D32), add-test (SPEC D35)
.claude/agents/  healer (D33; guard in .claude/hooks/), reviewer (D34), explorer (D36), planner (D37)
.claude/hooks/   healer-guard (D33), lint-on-edit (D38), privacy-guard (D39), protected-files-guard (D40); all three registered in .claude/settings.json
docs/exploration/  approved Explorer reports, one per feature (SPEC D36)
```

## Layer rules

- tests > flows > screens/components > `byId()` > Mobilewright. Call downward only.
- Tests contain no locators, platform checks or launch code.
- One screen class for both platforms. No Android/iOS copies of a screen.
- Tests import `test` and `expect` from `src/fixtures`, never from `@mobilewright/test`. Flows take `test.step` from `@playwright/test`.
- Setup goes in fixtures, assertions go in tests. Prefer fixtures to long `beforeEach` blocks.
- This project's screens, flows and fixtures take priority over Mobilewright's inline-step test style.

## byId() rule

- `src/platform/` is the **only** code that knows the platform difference.
  `by-id.ts`: Android uses `getByLabel(id)` and iOS uses `getByTestId(id)`. `device-logs.ts`: failure logs (SPEC D29).
- Only the `ids` and device-log fixtures read `platform`.
- Products all share `test-ADD TO CART`: find the product card by name first, then the button inside it.

## Locators and assertions

Full guides: the `locator-strategy` and `wait-strategy` skills (SPEC D32). Lint enforces the rules below. Weak locators: SPEC §13.

- Locator order: `byId()`, then role and name, then text. No coordinates. Avoid `nth()`: filter repeated items by content.
- Earlier screens stay in the tree, so screens search inside their own container (`byId(id, within)`) and wait for it.
- In flows, tap a field and wait for `toBeFocused()` before `fill()`, so text never lands in the previous field (SPEC §16).
- Use auto-retrying assertions (`await expect(locator).toBeVisible()`), and keep them in tests.

## Naming and annotations

- Files `login.screen.ts`, `checkout.flow.ts`, `login.spec.ts`. Classes `LoginScreen`, `CheckoutFlow`. Elements `usernameInput`, `loginButton`. Methods start with a verb.
- One `test.describe` per feature. Every test passes `details({ id, feature, severity, description, tags })` from `src/fixtures`; it adds `@regression` itself. Mark the steps with `// When` / `// Then` comments.
- Every public flow method runs inside `test.step` and has a one-line TSDoc. No passwords in step titles.

## Workflow

- One short branch per change, reviewed by a person before `main` (SPEC D23).
- Done = passes 3 runs in a row on both platforms, lint and typecheck pass, has ID, tags and description, reviewed (SPEC D24).
- Fix a flaky test or quarantine it with `@quarantine` and a reason. Never hide it.

## Test data rules

- Users by role in `src/data/users.ts`, products in `src/data/products.ts`, customers via the builder in `src/data/customers.ts`.
- No loose usernames, passwords or prices in tests. Validation cases (input + expected message) sit next to the test.
- Data is fixed by default. Attach any random data to the report.
- Real passwords come from `.env` and use `fill(value, { mask: true })`. Commit `.env.example` only.
- The sample app's public password `secret_sauce` may stay in `src/data/users.ts`. Do not move it to `.env`.

## Never do

- Never use fixed sleeps. Wait for a screen or element.
- Never depend on `clearData()` or on another test's state. Clean up at the start of a test.
- Never add a big base class or wrappers around tap, fill or expect.
- Never put MCP element refs or coordinates into tests.
- Never weaken an assertion to make a test pass.
- Never fall back silently when `APP_ENV` or `EXECUTION` is missing. Stop with a clear error.
- Never commit credentials, `.env`, app files or reports.
- Never use `^` or `~` versions. Pin exact versions.
- Never assume a Playwright API works the same in Mobilewright. Check its docs or the installed package first.
- Never create `README.md` (phase 1) or `.claude/agents`/`skills` (phase 3) ahead of their phase.
- Never write code outside the current phase in `SPEC.md` §15. Explain trade-offs before implementing.
