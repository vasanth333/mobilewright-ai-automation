---
name: add-test
description: Writes one new Mobilewright test for a requirement ID, for Android and iOS, from a plan the user approves. Use when asked to add, write or create a test. Ends with a Reviewer report; never commits.
---

# Add a test

**Input:** a requirement ID (e.g. `CART-02`) and what the user should see. If either is missing, ask.

Model tests: `tests/checkout/checkout.spec.ts` (CHK-01), `tests/auth/login.spec.ts` (AUTH-01). Rules: `CLAUDE.md`, SPEC §9–§11, D16, D24. Load **locator-strategy** for every new locator and **wait-strategy** for every new wait.

## 1. Plan, then stop

1. Check the ID is not used yet: search `tests/` for `id: '<ID>'`.
2. Find what already exists and reuse it: `src/fixtures/index.ts` (screens, flows, `users`, `products`, `newCustomer`, `loggedIn`), `src/flows/`, `src/screens/`, `src/components/`, `src/data/`.
3. If the **planner** agent (D37) already gave a plan, check its reuse and new items against the code and its IDs against the Explorer report, correct what is wrong, and show it. Otherwise write the plan below. Show it and **wait for approval**. Change no files before it.

```text
ID / title:   <ID>: <what the user does and sees>
Feature:      <one test.describe per feature; file tests/<area>/<name>.spec.ts>
Severity:     blocker | critical | normal | minor | trivial      Tags: @smoke only if it is a key path
Description:  <one sentence; every part of it gets a step and an assertion>
Given:        <start state, from fixtures and flows>
When:         <user actions, as flow calls>
Then:         <what the user sees, as an assertion on a screen locator>
Reuse:        <fixtures, flows, screens, data used as they are>
New:          <each new locator, flow method or data entry, and why nothing existing fits>
Fails if:     <the broken behaviour each assertion catches>
```

If the test needs a new fixture or a change to `src/platform/`, `config/` or `byId()`, stop: those need the user (D16).

## 2. Read the IDs from the live screens

For each new locator, follow locator-strategy step 2 on **both** devices: `mobile_list_available_devices`, launch the app, drive to the screen, `mobile_list_elements_on_screen`. Android ID = label, iOS ID = identifier. Never guess an ID or copy it across platforms. MCP refs and coordinates never go into code. If an ID differs between platforms or is missing, stop and report it.

## 3. Write, bottom up

- **Data:** new values in `src/data/` (`products.ts`, `users.ts`, the `customers.ts` builder). No loose names, passwords or prices in the test.
- **Screen or component:** locators in the class constructor, scoped with `byId(id, this.content)`; repeated items filtered by content from `src/data/`, then the child by ID. A new screen gets `content` and `waitUntilShown()`.
- **Flow:** a public method with a one-line TSDoc, its body in `test.step` from `@playwright/test`, no password in the title. It waits for the next screen (`waitUntilShown()`); typing is `tap()`, `toBeFocused()`, `fill()`.
- **Test:** `test` and `expect` from `src/fixtures`. `details({ id, feature, severity, description, tags })`. Steps marked `// Given`, `// When`, `// Then`. No locators, platform checks or launch code; assertions only in the test, auto-retrying (`await expect(...)`).
- If the test adds a key locator, add it to `tests/health/locators.spec.ts` as a `toHaveCount(1)` soft check.

## 4. Prove it can fail

For each assertion: change only its expected value in the test (a wrong count, text or price), run once with `--retries=0` on one platform, check it fails **on that assertion** with the wrong value in the message, then restore the exact line and confirm `git diff` shows no trace of the change. A test that still passes is wrong; fix it before going on.

## 5. Verify

Run one platform at a time (SPEC §16):

```bash
npm run -s lint && npm run -s typecheck
npm run -s run:android -- tests/<area>/<name>.spec.ts --repeat-each=3 --retries=0
npm run -s run:ios -- tests/<area>/<name>.spec.ts --repeat-each=3 --retries=0
npm run -s test:health          # if a locator was added
```

All 3 runs must pass on both platforms (D24). A failure is fixed at its cause (wait-strategy, locator-strategy), never with a sleep, a retry, a higher timeout or a weaker assertion.

## 6. Review, fix, stop

1. Send the **reviewer** agent the changed paths, the full diff (`git diff`, plus new files) and the requirement ID. Do not explain your choices.
2. Fix every high and medium finding that holds up when you check its evidence; rerun step 5 for any code change. Do not fix a finding you disagree with: show it with your reason.
3. Stop and report: the plan, files changed, the fail-proof results, the run table (Android / iOS, 3/3), lint and typecheck, and the Reviewer's verdict and findings with what you did about each. **Do not commit**; the user reviews first (D23).
