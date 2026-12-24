# CLAUDE.md

Cross-platform mobile test framework: Mobilewright 1.3.0 + TypeScript, one suite for Android and iOS, testing the Sauce Labs sample app 2.7.1.

**`SPEC.md` is the source of truth** (decisions, config, phases, phase status). `requirements.md` is the original brief; where they differ, `SPEC.md` wins. Do not repeat the spec here. Link to it.

## Commands

```bash
npx mobilewright doctor                       # check Android + iOS setup
emulator -avd Pixel_9_Pro                     # start Android emulator
xcrun simctl boot "iPhone 16 Pro"             # start iOS 18.2 simulator (no window needed)
npm test                                      # run all tests (mobilewright test)
npx mobilewright test --project android       # one platform (projects arrive in phase 1)
npx mobilewright test --project ios
npx mobilewright show-report                  # open the HTML report
npx tsc --noEmit                              # type-check
```

Devices must already be running before a test run (SPEC D5). To run both platforms at once, run the two `--project` commands side by side, each with 1 worker (SPEC D7). App files: see SPEC §3 for the download command. Add the Allure command here once phase 1 chooses it.

## Folder layout

```text
config/          env.ts, apps.ts, devices.ts
src/platform/    by-id.ts
src/screens/     one class per screen
src/components/  header, menu, product card
src/flows/       login, shopping, checkout
src/fixtures/    test + expect with screens, flows, users
src/data/        users, products, customers
tests/           auth, catalog, cart, checkout, e2e
apps/            git-ignored app files
```

## Layer rules

- tests > flows > screens/components > `byId()` > Mobilewright. Call downward only.
- Tests contain no locators, platform checks or launch code.
- One screen class for both platforms. No Android/iOS copies of a screen.
- Tests import `test` and `expect` from `src/fixtures`, never from `@mobilewright/test`.
- Setup goes in fixtures, assertions go in tests. Prefer fixtures to long `beforeEach` blocks.
- This project's screens, flows and fixtures take priority over Mobilewright's inline-step test style.

## byId() rule

- `src/platform/by-id.ts` is the **only** code that knows the platform difference:
  Android uses `getByLabel(id)` and iOS uses `getByTestId(id)`.
- The `ids` fixture is the only fixture that reads `platform`.
- Products all share `test-ADD TO CART`: find the product card by name first, then the button inside it.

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
