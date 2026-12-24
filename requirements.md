
# Requirements: Mobile Automation Framework

## 1. Objective

Build one cross-platform mobile automation framework with Mobilewright, TypeScript and Claude Code. The same tests must run on Android and iOS, because both apps have the same business functionality.

Status: original brief. `SPEC.md` was approved on 2026-12-24 and **replaces this file wherever they differ**. In particular, Sauce Labs is deferred (D1), Execution is a skill (D3), the iOS app is the Simulator zip, not the IPA, and local runs use 1 retry (D11). The "proposed" and open items below are answered in SPEC.md §2.

## 2. App under test

Sauce Labs sample app 2.7.1. The details below were read from the actual files.

| | Android | iOS |
|---|---|---|
| File in `apps/` | `Android.SauceLabs.Mobile.Sample.app.2.7.1.apk` | `iOS.Simulator.SauceLabs.Mobile.Sample.app.2.7.1.zip` |
| App ID | `com.swaglabsmobileapp` | `com.saucelabs.SwagLabsMobileApp` |
| Runs on | Real devices and emulators | iOS Simulator. Includes arm64, so it is not Intel-only |
| Signing | Valid until 2046 | Not needed on the Simulator |
| Element IDs | `test-...` as accessibility label | `test-...` as test ID |

- The real-device IPA, `iOS.RealDevice.SauceLabs.Mobile.Sample.app.2.7.1.ipa`, is not used for now. Its signing expired on 29 Dec 2020, so it would need re-signing for a real iPhone.

Facts that affect the design:

- Element IDs are translated, so the device language must be English.
- The app has no backend. Users are hard-coded: `standard_user`, `locked_out_user`, `problem_user`. The password for all is `secret_sauce`.
- Logging in empties the cart.
- Every product uses the same `test-ADD TO CART` ID, so find the product card by name first.
- Sauce Labs has deprecated this app, so do not expect fixes.

### App technology support

The sample app is built with React Native. The framework must not depend on the app's programming language, because Mobilewright reads the screen's accessibility tree, not the source code.

| App type | Support |
|---|---|
| Native Android and iOS, React Native | Supported |
| Flutter | Supported, debug build needed |
| Web views inside an app | Supported; on iOS the app must allow web inspection |
| Compose Multiplatform | Android works; full iOS support is planned |
| Games and canvas-drawn screens | Out of scope |

- Only the sample app is in scope now. Other app types are for later reuse.
- To reuse the framework for another app, keep the config, fixture pattern and reporting. Replace the screens, flows, test data and tests, and adjust `byId()` if needed.
- Ask developers for the same stable, untranslated ID on both platforms: `resource-id` on Android, `accessibilityIdentifier` on iOS, `testID` in React Native.
- Test code is TypeScript only.

## 3. Technology

- Mobilewright and its test runner, TypeScript, Node.js 22.18 or newer (Mobilewright needs 22.12, Allure 3 needs 22.18)
- Sauce Labs through `@saucelabs/mobilewright-driver`
- Claude Code with `CLAUDE.md`, skills, subagents and Mobilewright MCP
- Git and GitHub
- Allure, HTML and JUnit reports

Pin exact versions. Sauce driver 1.2.0 requires Mobilewright 1.3.0 exactly, so upgrade them together.

## 4. Platform and device support

- One suite with two projects, `android` and `ios`, chosen with `--project`.
- Every shared test runs unchanged on both platforms. With no `--project` flag, both run.
- A test for a feature that exists on one platform only gets a tag, such as `@android-only`.
- The development machine is a MacBook Air with an Apple chip (arm64). `adb` is installed. Xcode 27.3 is installed and selected.
- Android runs on a local emulator first. Android comes first.
- iOS runs on a local Simulator: iPhone 16 Pro with iOS 18.2.
  - There is no real iPhone and no paid Apple account, so there is no signing.
  - Xcode 27.3 uses `DeviceHub.app` instead of `Simulator.app`.
- On Sauce Labs, run Android and iOS as two separate commands.

## 5. Environments

Two separate settings:

| Setting | Values | Controls |
|---|---|---|
| `APP_ENV` | dev, qa, staging, prod | App build, app ID, users, URLs |
| `EXECUTION` | local, saucelabs | Driver, devices, timeouts |

- Set up `qa` first. Add the others when real builds exist.
- Stop with a clear error when a setting is missing. Never fall back silently.
- Production runs only tests tagged `@prod-safe`, and only when authorised.
- Never commit credentials. Commit `.env.example` only.

## 6. Architecture (proposed, confirm in the interview)

Layers: tests > flows > screens and components > platform `byId()` > Mobilewright

```text
mobilewright.config.ts
config/            env.ts, apps.ts, devices.ts
src/platform/      by-id.ts, the only place that knows about ID differences
src/screens/       one class per screen
src/components/    header, menu, product card
src/flows/         login, shopping, checkout
src/fixtures/      gives tests ready-made screens and flows
src/data/          users, products, customers
tests/             auth, catalog, cart, checkout, e2e
apps/              git-ignored APK and IPA
.claude/           agents and skills
.mcp.json          Mobilewright MCP
.env.example       setting names only, no secrets
CLAUDE.md
SPEC.md
```

- Tests contain no locators, platform checks or launch code.
- No separate Android and iOS class for the same screen.
- No large base class, and no custom wrappers around tap, fill or expect.

## 7. App launch and test isolation

- Install the app once per device per run.
- Quit and relaunch the app before each test. Mobilewright does this automatically.
- Wait for the Login screen. Never use fixed sleeps.
- Clean up at the start of a test, not the end.
- Do not depend on `clearData()`: it fails on a locally connected iPhone, and on Sauce Labs iPhones it reinstalls the app.
- Each test creates its own state and never depends on another test.
- Use one device per worker.

### Fixtures

Tests import `test` and `expect` from `src/fixtures`, never directly from `@mobilewright/test`. The fixtures extend Mobilewright's own `test`.

| Fixture | Gives the test | Notes |
|---|---|---|
| `device`, `screen`, `app` | Device control, elements, app under test | Built into Mobilewright; do not rebuild |
| `ids` | `byId()` already set to the current platform | The only fixture that reads `platform` |
| `loginScreen`, `products`, `cart` and others | One object per screen | Created only when a test asks for it |
| `loginFlow`, `shoppingFlow`, `checkoutFlow` | Multi-step journeys | Built from the screen fixtures |
| `users` | Users for the current `APP_ENV` | Typed by role |
| `loggedIn` | App on the Products screen as the standard user | Only tests that need it; login tests do not |

- Fixtures are per test, so nothing leaks between tests.
- Setup belongs in fixtures. Assertions belong in tests.
- Prefer fixtures to long `beforeEach` blocks.

## 8. Test data

| Data | Location | Rule |
|---|---|---|
| Users | `src/data/users.ts` | By role (`standard`, `locked`, `problem`), per environment |
| Products and prices | `src/data/products.ts` | Typed and read-only |
| Checkout customer | `src/data/customers.ts` | Builder with defaults: `customer({ postalCode: '' })` |
| Validation cases | Next to the test | Input and expected message together |

- Data is fixed by default. Attach any random data to the report so a failure can be reproduced.
- Real passwords come from `.env` files and are typed with `fill(value, { mask: true })`. The sample app's public password may stay in code.
- Tests never contain usernames, passwords or prices as loose text. Expected messages live in the validation case tables.

## 9. Test coverage

- Login and authentication
- Product listing and product details
- Cart: add and remove products
- Checkout
- Form validation
- Negative scenarios
- End-to-end shopping journeys

Target: about 25 to 30 tests, shared by both platforms.

## 10. Reporting and debugging

| Report | Purpose | Package |
|---|---|---|
| Allure | Main report: steps, features, severity, attachments | `allure-playwright` and `allure` (version 3) |
| HTML | Quick local debugging | Built in |
| JUnit | For other tools and CI later | Built in |

- All three are set in the `reporter` list and written by the same run.
- Label tests with `feature` and `severity` so Allure can group them.
- Show platform, `APP_ENV` and `EXECUTION` in Allure's environment details.
- Clear `allure-results` before each run, so old results are not mixed in.
- Attach a screenshot and the view tree on failure.
- Video: local only, kept on failure. On Sauce Labs, use the video in the Sauce Labs job.
- Add `allure-results/`, `allure-report/` and `results/` to `.gitignore`.
- No retries locally.
- Report flaky tests separately from failures.

## 11. Claude Code integration

- Agents: Explorer, Planner, Generator, and Failure Analyzer / Healer. The original brief also lists an Execution agent; the proposal is to make it a skill.
- Do not use Mobilewright MCP on Sauce Labs devices; no support for that was found.
- Normal test runs never depend on live AI decisions.
- The Healer proposes fixes and never weakens an assertion.
- A person reviews every AI-generated change before it is merged.
- `CLAUDE.md` says that this project's screens, flows and fixtures take priority. Mobilewright's own test-writing skill prefers inline steps.

### MCP

Project-level `.mcp.json`, committed to Git, with no secrets in it:

```json
{
  "mcpServers": {
    "mobilewright": {
      "command": "npx",
      "args": ["-y", "@mobilewright/mcp@latest"]
    }
  }
}
```

- Replace `latest` with an exact version once it works.
- Use it to read screens, confirm element IDs and investigate failures on a local device.
- Explorer and Healer may use it. Test runs never do.
- Never put MCP element references or coordinates into tests.

## 12. Out of scope for now

- CI/CD and GitHub Actions
- Self-healing locators during a run
- Cucumber

## 13. Working rules

- Verify Mobilewright features in its official docs before using them. Do not assume Playwright APIs work the same way.
- Prefer simple, modular code over extra abstractions.
- Build in small phases, and explain trade-offs before implementing.

## 14. Project documents

| Document | When | Contents |
|---|---|---|
| `CLAUDE.md` | Right after `SPEC.md` is approved, before any code | Commands, folder layout, layer rules, `byId()` rule, test data rules, "never do" rules |
| `README.md` | Phase 1 | Setup on a Mac, how to run Android and iOS, how to open the Allure report, common problems |
| `.claude/agents/` and `.claude/skills/` | Phase 3 | Agents and skills based on the real code |

- `CLAUDE.md` stays under 100 lines and links to `SPEC.md` instead of repeating it.
- `README.md` only includes commands that have been run and work.
- Do not create these files before their phase.

## 15. Phases

| Phase | Work | Done when |
|---|---|---|
| 0 | Device checks | App opens, manual login works, Mobilewright sees `test-Username` |
| 1 | Config, `byId()`, fixtures, test data, Allure, one login test, `README.md` | Passes on Android, then on iPhone, and shows in Allure |
| 2 | Product listing and details, cart, checkout, validation, negative and end-to-end tests | Suite is stable over repeated runs |
| 3 | MCP, Claude skills and agents | A generated test passes review without a rewrite |

## 16. Open questions for the interview (answered)

1. Does the Sauce Labs plan include the Real Device Access API? Deferred: Sauce Labs is a later phase (SPEC D1).
2. What is the framework mainly for: portfolio, client project or training? Portfolio (SPEC D2).
3. Four agents, or five to match the original brief? Four agents, with Execution as a skill (SPEC D3).
