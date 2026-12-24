# SPEC: Mobile Automation Framework

Status: **approved 2026-12-24**, amended the same day after a review (D7 changed, D11 added, §6 and §12 made precise).

**Current phase: 1.** Phase 0 was completed on 2026-12-24 (§15). Before writing anything else in phase 1, check the iOS tap-offset risk in §16.

Source: `requirements.md`, plus the decisions from the interview on 2026-12-24. Where this spec and `requirements.md` differ, this spec wins.

## 1. Goal

One cross-platform mobile test framework, built with Mobilewright and TypeScript and developed with Claude Code. The same tests run on Android and iOS against the Sauce Labs sample app 2.7.1.

Purpose: **portfolio**. The code, README and Allure report must be clean enough to show publicly.

## 2. Decisions

| # | Topic | Decision | Why |
|---|---|---|---|
| D1 | Sauce Labs | Later phase. Only local runs are built now | No confirmed Real Device Access API; avoids the Sauce driver version lock for now |
| D2 | Purpose | Portfolio | Public, deprecated demo app with no real backend |
| D3 | Claude Code | 4 agents (Explorer, Planner, Generator, Healer) and Execution as a skill | Running tests is a fixed set of commands; a skill does that reliably |
| D4 | Architecture | `requirements.md` section 6, confirmed as written | Checked against Mobilewright 1.3.0; nothing conflicts |
| D5 | Devices | Tests use devices that are already running. A missing device stops the run with a clear error | Faster runs, simpler debugging |
| D6 | App files | `apps/` is git-ignored. The README has the download command | Public files; keeps about 40 MB of binaries out of Git |
| D7 | Parallel runs | Android and iOS run at the same time as two commands, one per `--project`, each with 1 worker. Without `--project`, both platforms run one after the other in one command | Halves the run time. A worker is not tied to a platform, so 2 workers in one command could both wait for the same device and hit `allocationTimeout` |
| D8 | Git | `git init` right after approval. The first commit holds `requirements.md`, `SPEC.md` and `CLAUDE.md` | Every code change after that can be reviewed |
| D9 | Android device | Local emulator first | From `requirements.md` |
| D10 | iOS device | Local Simulator, iPhone 16 Pro, iOS 18.2, no signing | No real iPhone and no paid Apple account |
| D11 | Retries | 1 retry locally. A test that passes only on the retry is reported as flaky. Replaces "no retries locally" in `requirements.md` | A test only counts as flaky if it passes on a retry, so flaky reporting needs at least 1 |

## 3. App under test

| | Android | iOS |
|---|---|---|
| File in `apps/` | `Android.SauceLabs.Mobile.Sample.app.2.7.1.apk` | `iOS.Simulator.SauceLabs.Mobile.Sample.app.2.7.1.zip` |
| App ID | `com.swaglabsmobileapp` | `com.saucelabs.SwagLabsMobileApp` |
| Element IDs (seen in the screen tree) | `test-...` in `label` | `test-...` in `identifier` |
| Mobilewright locator | `getByLabel()` | `getByTestId()` |

- The iOS zip holds a Simulator build (`iPhoneSimulator`; i386, x86_64, arm64). Mobilewright needs a `.zip` of the `.app` for simulators, and this file is already in that form.
- The real-device IPA is not used.
- Users: `standard_user`, `locked_out_user`, `problem_user`. Password `secret_sauce`. No backend.
- Logging in empties the cart. Every product has the same `test-ADD TO CART` ID, so tests find the product card by name first.
- The device language must be English, because element IDs are translated.

Download, for the README:

```bash
gh release download 2.7.1 --repo saucelabs/sample-app-mobile --dir apps \
  --pattern 'Android.SauceLabs.Mobile.Sample.app.2.7.1.apk' \
  --pattern 'iOS.Simulator.SauceLabs.Mobile.Sample.app.2.7.1.zip'
```

## 4. Machine and devices

| | Android | iOS |
|---|---|---|
| Device | Emulator `Pixel_9_Pro` (Android 16) | Simulator iPhone 16 Pro, iOS 18.2 |
| Start | `emulator -avd Pixel_9_Pro` | `xcrun simctl boot "iPhone 16 Pro"` (iOS 18.2 runtime) |
| Window | Emulator window | Optional. Xcode 27.3 uses `DeviceHub.app`, not `Simulator.app` |
| Agent | Not needed | mobilecli DeviceKit runner `com.mobilenext.devicekit-iosUITests.xctrunner` 1.0.29 (installed). No WebDriverAgent |

- Machine: MacBook Air, Apple chip, macOS 26.6.2, Node 26.11.1, Xcode 27.3, adb 1.0.41.
- Known issue: `java` is JDK 17 but `JAVA_HOME` points to JDK 21. This does not block anything, but the README tells people to make them match.
- Running an emulator and a simulator together uses a lot of memory on the MacBook Air (see D7).

## 5. Versions

Pin exact versions in `package.json`. Today it uses `^` ranges from the scaffolder, which must change:

| Package | Version |
|---|---|
| `mobilewright` | 1.3.0 |
| `@mobilewright/test` | 1.3.0 |
| `typescript` | 7.1.2 |
| `@types/node` | 26.6.12 |
| `allure-playwright`, `allure` (3.x) | Choose in phase 1, after checking they work with the Mobilewright runner |

- Node 22.18 or newer is required (Allure 3). The machine has 26.11.1.
- When Sauce Labs is added (D1), the Sauce driver needs Mobilewright 1.3.0 exactly, so upgrade both together.

## 6. Configuration

`mobilewright.config.ts` replaces the single-platform file the scaffolder made, and gets two projects. Where each setting goes was checked against `mobilewright/dist/config.d.ts`.

**Per project, in `projects[].use`:**

| Setting | `android` | `ios` |
|---|---|---|
| `platform` | `android` | `ios` |
| `bundleId` | `com.swaglabsmobileapp` | `com.saucelabs.SwagLabsMobileApp` |
| `installApps` | the APK | the Simulator zip |
| `deviceType` | `emulator` | `simulator` |
| `deviceName`, `osVersion` | from `config/devices.ts` (`/Pixel_9_Pro/`) | from `config/devices.ts` (`/iPhone 16 Pro/`, `"18.2"`) |

**Shared, in the top-level `use`:**

- `animations: 'off'` for stable taps.
- `screenshot: 'only-on-failure'`.
- `video: 'retain-on-failure'`, local only. The runtime supports it, but `MobilewrightUseOptions` has no `video` field, so a plain `defineConfig` gives a type error. In phase 1, choose the smallest workaround (for example a typed spread) and add a comment saying why.
- `allocationTimeout`: about 60 s, not the 15-minute default, so a device that is not running fails fast (D5). This is safe because each command has 1 worker (D7), so no test waits behind another for the device.

**Top level only:**

- `workers: 1` (D7), `retries: 1` (D11).
- `autoAppLaunch: true`: Mobilewright quits and relaunches the app before each test.
- `viewTree: 'on-failure'`.
- `reporter`: Allure, HTML, and JUnit with `outputFile: 'results/junit.xml'`, all written by the same run.

All app, device and environment values come from `config/`, not from the config file itself.

**npm scripts (phase 1):** one for each platform (`--project android`, `--project ios`), and one that starts both commands at the same time (D7).

To verify in phase 1:
- whether Mobilewright starts an offline device by itself (D5 expects that it does not);
- what the error says when no device matches.

## 7. Environments

| Setting | Values now | Later |
|---|---|---|
| `APP_ENV` | `qa` | dev, staging, prod, once real builds exist |
| `EXECUTION` | `local` | `saucelabs` (D1) |

- A missing or unknown value stops the run with a clear error. There is no silent fallback.
- `EXECUTION=saucelabs` stops with "not implemented yet".
- Production runs only `@prod-safe` tests, and only when authorised.
- Commit `.env.example` only. Never commit credentials.

## 8. Architecture

Layers: tests > flows > screens and components > `byId()` > Mobilewright

```text
mobilewright.config.ts
config/            env.ts, apps.ts, devices.ts
src/platform/      by-id.ts — the only place that knows Android uses label and iOS uses test ID
src/screens/       one class per screen
src/components/    header, menu, product card
src/flows/         login, shopping, checkout
src/fixtures/      gives tests ready-made screens and flows
src/data/          users, products, customers
tests/             auth, catalog, cart, checkout, e2e
apps/              git-ignored APK and simulator zip
.claude/           agents and skills (phase 3)
.mcp.json          Mobilewright MCP (phase 3)
.env.example       setting names only
CLAUDE.md
README.md
SPEC.md
requirements.md
```

Rules:

- Tests contain no locators, platform checks or launch code.
- There is one class per screen for both platforms. No separate Android and iOS classes.
- No large base class, and no custom wrappers around tap, fill or expect.
- `byId(id)` returns `screen.getByLabel(id)` on Android and `screen.getByTestId(id)` on iOS. Nothing else checks the platform.
- The scaffolder's `tests/example.spec.ts` (it expects "Welcome", which the app never shows) is deleted in phase 1.

## 9. App launch, isolation and fixtures

- Install the app once per device per run (`installApps`).
- The app is relaunched before each test. Wait for the Login screen. Never use fixed sleeps.
- Clean up at the start of a test, not the end. Do not depend on `clearData()`.
- Each test creates its own state. One device per worker.

Tests import `test` and `expect` from `src/fixtures`, never from `@mobilewright/test` directly.

| Fixture | Gives the test |
|---|---|
| `device`, `screen`, `app` | Built into Mobilewright; not rebuilt |
| `ids` | `byId()` for the current platform; the only fixture that reads `platform` |
| `loginScreen`, `products`, `cart` and others | One object per screen, created only when asked for |
| `loginFlow`, `shoppingFlow`, `checkoutFlow` | Multi-step journeys built from screens |
| `users` | Users for the current `APP_ENV`, typed by role |
| `loggedIn` | App on the Products screen as the standard user; not used by login tests |

Setup belongs in fixtures. Assertions belong in tests.

## 10. Test data

| Data | Location | Rule |
|---|---|---|
| Users | `src/data/users.ts` | By role, per environment |
| Products and prices | `src/data/products.ts` | Typed, read-only |
| Checkout customer | `src/data/customers.ts` | Builder with defaults, e.g. `customer({ postalCode: '' })` |
| Validation cases | Next to the test | Input and expected message together |

- Data is fixed by default. Random data is attached to the report.
- Real passwords come from `.env` and are typed with `fill(value, { mask: true })`. The public sample password may stay in code.
- Tests never contain loose usernames, passwords or prices.

## 11. Test coverage

About 25 to 30 shared tests:

- Login and authentication
- Product listing and details
- Cart: add and remove
- Checkout
- Form validation
- Negative scenarios
- End-to-end journeys

Tests for one platform only get a tag such as `@android-only`. Tests are labelled with `feature` and `severity` for Allure.

## 12. Reporting

- Allure is the main report. HTML is for quick local debugging. JUnit is for other tools later.
- The Allure environment shows the platform, `APP_ENV` and `EXECUTION`.
- `allure-results` is cleared before each run by a `pretest` npm script, so old results are not mixed in.
- On failure, attach a screenshot and the view tree. Keep local video on failure (§6).
- Flaky tests (passed only on the retry, D11) are reported separately from failures.
- `.gitignore` already covers `apps/`, `allure-results/`, `allure-report/`, `results/`, `test-results/`, `mobilewright-report/`, `.env*` (except `.env.example`), `.claude/settings.local.json` and `.DS_Store`.

## 13. Claude Code integration (phase 3)

- Agents: Explorer, Planner, Generator, Healer. Execution is a skill (D3).
- Mobilewright MCP is configured in a committed `.mcp.json`, with an exact version once it works. It runs on local devices only.
- Explorer and Healer may use MCP. Test runs never depend on live AI decisions.
- Never put MCP element references or coordinates in tests.
- The Healer proposes fixes and never weakens an assertion. A person reviews every AI change before merge.
- `CLAUDE.md` says this project's screens, flows and fixtures take priority over Mobilewright's inline-step style.

## 14. Project documents

| Document | When | Contents |
|---|---|---|
| `CLAUDE.md` | Right after this spec is approved, before any code | Commands, folder layout, layer rules, `byId()` rule, test data rules, "never do" rules |
| `README.md` | Phase 1 | Setup on a Mac, running Android and iOS, opening the Allure report, common problems, app download |
| `.claude/agents/`, `.claude/skills/` | Phase 3 | Based on the real code |

- `CLAUDE.md` stays under 100 lines and links to this spec instead of repeating it.
- `README.md` contains only commands that have been run and work.
- None of these files are created before their phase.

## 15. Phases

| Phase | Work | Done when |
|---|---|---|
| Approval | `CLAUDE.md`, `git init`, first commit | Spec approved and committed |
| 0 | Device checks | All phase 0 items below are done |
| 1 | Pinned versions, two-project config, `config/`, `byId()`, fixtures, test data, Allure, one login test, `README.md` | Login test passes on Android, then on iOS, and shows in Allure |
| 2 | Listing, details, cart, checkout, validation, negative and end-to-end tests | About 25 to 30 tests, stable over repeated runs |
| 3 | MCP, agents, Execution skill | A generated test passes review without a rewrite |
| Later | Sauce Labs execution (D1), more `APP_ENV`s, CI | Not scheduled |

### Phase 0 status (checked 2026-12-24)

| Item | Android | iOS | Evidence |
|---|---|---|---|
| `mobilewright doctor` passes | Done | Done | 17 of 17 checks OK. Android was checked while no device was connected |
| App installed | Done | Done | APK v2.7.1 on `emulator-5554`; Simulator build on iPhone 16 Pro |
| App opens on Login screen | Done | Done | Launched; screenshots taken |
| Mobilewright sees `test-Username` | Done | Done | Screen tree read with mobilecli, the driver Mobilewright uses. Android: `label: test-Username`. iOS: `identifier: test-Username` |
| Device language is English | Done | Done | Android `en-US`, iOS `en-IN` |
| iOS automation agent installed | n/a | Done | DeviceKit runner 1.0.29 |
| Installed iOS app can launch | n/a | Done | Installed bundle is the Simulator build (`iPhoneSimulator`, 2.7.1, ad-hoc signature, as for any simulator build). It launches normally; no signing workaround was used. The real-device IPA is not installed |
| Manual login works (`standard_user` / `secret_sauce`) | Done | Done | Products screen shown on both (`test-PRODUCTS` in the tree, screenshots). On iOS, the first try failed because of the tap offset in §16. The second try, with taps corrected by that offset, passed |

Notes:
- `test-Username` was confirmed in the raw screen tree, not yet through a Mobilewright locator. The first phase 1 test confirms the locator.
- The login was driven with mobilecli (tap at element centre, then type), not by hand on the device.

## 16. Risks

| Risk | Impact | Plan |
|---|---|---|
| **iOS element positions are offset.** On the iPhone 16 Pro simulator (402×874 pt), the tree reports the app's root view at (12, 30) with size 390×844. Every element's rect is about that much lower and to the right of where it is drawn, so tapping the reported centre misses the text fields. The app also draws under the status bar. Found in phase 0 | Mobilewright taps may miss on iOS, so every iOS test fails | First task in phase 1: one tap/fill on `test-Username` through Mobilewright. If it misses, try the iPhone 14 simulator with iOS 17.5, whose screen is exactly 390×844, before changing any code, and report it upstream to mobilecli |
| On Android, the Login screen elements (`test-Username`, `test-LOGIN`) stay in the tree after login, under the Products screen | "Wait for the Login screen" by element existence gives a false result | Screens wait for a visible element that belongs only to that screen, e.g. `test-PRODUCTS` |
| Allure's Playwright reporter may not work with the Mobilewright runner | No main report | Check first in phase 1. If it fails, keep HTML and JUnit and decide again |
| The Android emulator shut down twice during setup | Failed runs | Fail fast (short `allocationTimeout`); README explains how to start it |
| Two devices at once on a MacBook Air | Slow or unstable runs | Run the two platform commands one after the other instead; no test changes |
| `video` is not in Mobilewright's config type | Type error in the config | Small typed workaround with a comment (§6); remove it when Mobilewright adds the field |
| The app is deprecated | No fixes from Sauce Labs | Work around app bugs in flows, and record them |
| iOS locale is `en-IN`, not `en-US` | Dates or number formats may differ | Assert on IDs and fixed text, not formatted values |

## 17. Out of scope

- Sauce Labs execution (later phase)
- Real iPhones and signing
- CI/CD and GitHub Actions
- Self-healing locators during a run
- Cucumber

## 18. Working rules

- Check Mobilewright features in its docs or the installed package before using them. Do not assume Playwright APIs work the same way.
- Prefer simple, modular code. Build in small phases, and explain trade-offs before implementing.
