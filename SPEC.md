# SPEC: Mobile Automation Framework

Status: **approved 2026-12-24**, amended the same day after a review (D7 changed, D11 added, §6 and §12 made precise). A second interview on gaps added D12–D18, **approved 2026-12-24**. A final checklist review added D19–D29, **approved 2026-12-24**.

**Current phase: 3.** Phase 2 was cut short on 2026-12-25 (D30). Phase 0 was completed on 2026-12-24 (§15). The iOS tap-offset check ran on 2026-12-24 (§16). iOS was parked, then **resumed on 2026-12-24** on the iPhone 14, iOS 18.2 (D12). **Phase 1 was completed on 2026-12-24**: AUTH-01 passes on both platforms and shows in Allure; `README.md` and `LICENSE` exist, and every README command was run and works. Phase 2 stopped after the checkout test CHK-01 (§11); the rest of its scope is deferred (D30).

Source: `requirements.md`, plus the decisions from the interview on 2026-12-24. Where this spec and `requirements.md` differ, this spec wins.

## 1. Goal

One cross-platform mobile test framework, built with Mobilewright and TypeScript and developed with Claude Code. The same tests run on Android and iOS against the Sauce Labs sample app 2.7.1.

Purpose: **portfolio**. The code, README and Allure report must be clean enough to show publicly, in a public GitHub repository with an MIT license (D17).

## 2. Decisions

| # | Topic | Decision | Why |
|---|---|---|---|
| D1 | Sauce Labs | Later phase. Only local runs are built now | No confirmed Real Device Access API; avoids the Sauce driver version lock for now |
| D2 | Purpose | Portfolio | Public, deprecated demo app with no real backend |
| D3 | Claude Code | 4 agents (Explorer, Planner, Reviewer, Healer) and Execution as a skill. The Reviewer replaced the Generator (D34) | Running tests is a fixed set of commands; a skill does that reliably |
| D4 | Architecture | `requirements.md` section 6, confirmed as written | Checked against Mobilewright 1.3.0; nothing conflicts |
| D5 | Devices | Tests use devices that are already running. A missing device stops the run with a clear error | Faster runs, simpler debugging |
| D6 | App files | `apps/` is git-ignored. The README has the download command | Public files; keeps about 40 MB of binaries out of Git |
| D7 | Parallel runs | Android and iOS run at the same time as two commands, one per `--project`, each with 1 worker. Without `--project`, both platforms run one after the other in one command | Halves the run time. A worker is not tied to a platform, so 2 workers in one command could both wait for the same device and hit `allocationTimeout` |
| D8 | Git | `git init` right after approval. The first commit holds `requirements.md`, `SPEC.md` and `CLAUDE.md` | Every code change after that can be reviewed |
| D9 | Android device | Local emulator first | From `requirements.md` |
| D10 | iOS device | Local Simulator, no signing. Was iPhone 16 Pro, iOS 18.2; **replaced by the D12 fallback, iPhone 14, iOS 18.2**, after taps missed (§16) | No real iPhone and no paid Apple account |
| D11 | Retries | 1 retry locally. A test that passes only on the retry is reported as flaky. Replaces "no retries locally" in `requirements.md`. Confirmed in the second interview | A test only counts as flaky if it passes on a retry, so flaky reporting needs at least 1 |
| D12 | iOS tap offset | Taps miss on the iPhone 16 Pro (§16, confirmed twice on 2026-12-24), so the `ios` project uses the **iPhone 14 simulator with iOS 18.2**. First planned with iOS 17.5; that runtime was deleted to free disk space, and the iPhone 14 is 390×844 on any iOS version. Only `config/devices/ios.ts` changed. No offset workaround in code. The iPhone 16 Pro offset is a known issue, to be reported to mobilecli | The iPhone 14 screen is exactly 390×844, the size the app lays itself out for, so the offset should disappear without tricky code |
| D13 | Setting `APP_ENV` and `EXECUTION` | npm scripts set them openly, e.g. `APP_ENV=qa EXECUTION=local mobilewright test --project android`. Running without them stops with a clear error. `.env` is only for future secrets | Every run shows its settings, and nothing hides in a local file a reviewer cannot see |
| D14 | Report fallback | If Allure does not work with the Mobilewright runner, Mobilewright's HTML report becomes the main report (with JUnit), and Allure is revisited later. No custom adapter | HTML already shows steps, screenshots and retries; nothing custom to maintain |
| D15 | Phase 2 scope | The 7 core areas, plus product sorting, a `@smoke` tag on about 5 key tests, and `problem_user` as 1–2 tests marked as known bugs. About 30 tests | Sorting is stable on both platforms; known-bug tests show defect thinking without making the suite red |
| D16 | Agent limits | Fixed per agent in §13. No agent changes config, fixtures, `byId()`, dependencies or `CLAUDE.md`, and no agent commits or pushes | Small, clear limits make AI changes easy to review |
| D17 | Portfolio | Public GitHub repo, MIT license. README with an architecture diagram and a screenshot of a real report | Readers look at the README first; the license makes reuse clear |
| D18 | MCP now | `.mcp.json` with `@mobilewright/mcp` 1.1.0 is added now, not in phase 3. Claude drives devices through MCP (launch, tap, type, screenshots, screen tree) until you say "cli". Test runs still never use MCP. Agents and skills stay in phase 3 | Your instruction |
| D19 | Timeouts | Test 60 s, `expect` 10 s, `actionTimeout` 10 s, `appLaunchTimeout` 30 s. `allocationTimeout` stays about 60 s (§6) | The defaults (5 s for actions and assertions, 20 s for launch) are tight for a simulator on a MacBook Air. Option names checked in `mobilewright/dist/config.d.ts` |
| D20 | Modules | `package.json` has `"type": "module"`. Exact versions, lockfile committed | One module system for config, source and tests |
| D21 | Lint and format | `strict` TypeScript, ESLint (with typescript-eslint) and Prettier. Lint must catch a missing `await` (floating promises), `test.only`, and `test`/`expect` imported from `@mobilewright/test` outside `src/fixtures`. `@playwright/test` is allowed only in `src/flows` (for `test.step`) and as `import type`; in `tests/` it would silently drop the Mobilewright fixtures. TypeScript is pinned to 6.0.x for this (D27) | These mistakes break mobile tests silently |
| D22 | Telemetry | Every npm script sets `DO_NOT_TRACK=1`. `.mcp.json` sets `MOBILEMCP_DISABLE_TELEMETRY=1` | Both names checked in the installed packages (`mobilewright/dist/telemetry.js`, `@mobilenext/mobile-mcp`) |
| D23 | Git workflow | From phase 1: one short branch per change, a pull request, and a human review before it reaches `main`. Until the GitHub repo exists, a branch you review locally and merge | Every change is reviewed, not only AI changes |
| D24 | Definition of done | A test is done when it passes 3 runs in a row on both platforms, lint and typecheck pass, it has a requirement ID, tags and a description, and it has been reviewed | "Stable" becomes a check you can repeat |
| D25 | Extra phase 2 areas | Keyboard (`screen.keyboard`), back button (`screen.goBack()` / `pressButton('BACK')`; `@android-only` unless it also works on iOS), and sending the app to the background and back. Mobilewright 1.3.0 has no background API; the plan is `pressButton('HOME')` then `device.launchApp()`, checked in phase 2. These are added to D15, not a replacement | From the final checklist |
| D26 | Device config | One file per platform: `config/devices/android.ts` and `config/devices/ios.ts`, each with `platform`, `deviceType`, `deviceName` and `osVersion`. No hard-coded device IDs | The D12 fallback touches one small file |
| D27 | TypeScript version | TypeScript 6.0.x (6.0.3 today), not 7.1.2. Move to 7 when typescript-eslint supports it | typescript-eslint 8.77 supports TypeScript below 6.1 only, and the missing-`await` rule needs it |
| D28 | Test data format | Typed TypeScript files (`users.ts`, `products.ts`, `customers.ts`), not JSON. The public password `secret_sauce` stays in `users.ts`; it is not a real secret | The compiler checks the data, so no runtime check and no extra dependency are needed |
| D29 | Device logs | On failure, a fixture attaches device logs using `adb logcat` (Android) or `xcrun simctl spawn <id> log show` (iOS). The platform-specific code lives in `src/platform/`, next to `byId()` | Mobilewright 1.3.0 has no device-log API; `src/platform/` stays the only code that knows the platform difference |
| D30 | Phase 2 cut short | Phase 2 ends with AUTH-01 and CHK-01. The rest of D15 and D25 (about 28 tests) moves to "Later". Phase 3 starts now. CHK-01 must still meet D24 (3 runs in a row on both platforms) | Your instruction (2026-12-25): the checkout flow is enough coverage for now, and the agents can generate the remaining tests in phase 3 |
| D31 | Locator and wait skill (superseded by D32; `locators-and-waits` removed 2026-12-25) | `.claude/skills/locators-and-waits/SKILL.md`: locator order, container scoping, repeated items, finding IDs with MCP, the wait patterns, and a checklist for fixing flaky locators. It changes no files; Claude and the Generator, Healer and Explorer agents load it. It teaches Mobilewright's own waits and adds no wait helper | Your instruction (2026-12-25). One shared skill instead of the same rules copied into each agent |
| D32 | Locator and wait skills, enforced | Two skills replace D31: `.claude/skills/locator-strategy/` (choose, prove with `toHaveCount(1)` on both platforms, score STRONG/OK/WEAK) and `.claude/skills/wait-strategy/` (wait for what the user sees; flaky steps proven with `--repeat-each=10 --retries=0` on both platforms). ESLint enforces them in `src/` and `tests/`: no sleeps (including Mobilewright's `sleep`), no `getBy*` outside `src/platform`, `src/screens` and `src/components`, no `nth`/`first`/`last` without a disable comment with a reason, no read-once state calls (`isVisible`, `count`, `exists`, `is*`). `tests/health/locators.spec.ts` (`@health`, `npm run test:health`) checks every key locator matches exactly one element on both platforms. WEAK locators are listed in §13 with reason, owner and review date, and need your approval | Your instruction (2026-12-25). Audit on both devices found `test-Cart` matching 2–5 elements on Android |
| D33 | Healer agent | `.claude/agents/healer.md` preloads `locator-strategy` and `wait-strategy`, reproduces a failure with `--retries=0`, classifies it (Locator, Timing, App bug, Device, Test or data) with evidence from the live tree on both devices, fixes only Locator and Timing causes, then verifies with lint, typecheck, `--repeat-each=10 --retries=0` on both platforms and `test:health`. The Healer may edit `src/screens`, `src/components` and `src/flows`, but never commits: a person reviews the diff before any commit (D16, D23). A `PreToolUse` hook (`.claude/hooks/healer-guard.mjs`) enforces D16 with allowlists, blocking everything else: edits only in those three folders; Bash only tests (spec paths, `--retries`, `--repeat-each`), lint, typecheck and read-only git, one command per call, piped only to `grep`, `head`, `tail`, `wc`; MCP: the `tools` list names 19 screen tools (no saving screenshots, logs or recordings, no batches, no app installs, no remote devices), and the hook allows the same 19. **Known gap (2026-12-25):** the Bash and edit limits are proven live (every write probe blocked), but the MCP limits are not: in the proof, MCP file writes got through, and after the fix the Healer still reported seeing the withheld tools. Prove it in a fresh session by asking the Healer to call `mobile_save_screenshot`. "IDs and waits only" is checked in review, not by the hook | Your instruction (2026-12-25). Limits enforced by a hook rather than only stated in the prompt |
| D34 | Reviewer agent, replaces the Generator | `.claude/agents/reviewer.md` reviews new or changed tests, screens and flows against their requirement, after writing and before committing. Input: changed paths, the diff and the requirement ID, without the author's reasons. It checks, in order: can the test pass with the feature broken; does it cover the whole requirement; wrong, duplicate or weak locators; wrong or missing waits; test dependencies or exposed passwords. It skips style and what ESLint catches. Report: APPROVE or CHANGES NEEDED, findings with severity, file and line, requirement ID, problem, evidence and smallest fix, and what it could not check. Tools `Read, Grep, Glob` only; preloads `locator-strategy` and `wait-strategy`. The Generator is dropped: the `add-test` skill (D35) writes tests instead | Your instruction (2026-12-25). An independent check before commit catches tests that cannot fail or miss part of their requirement |
| D35 | `add-test` skill | `.claude/skills/add-test/SKILL.md` writes one test for a requirement ID: a Given/When/Then plan you approve first; reuse of existing fixtures, flows, screens and data; IDs read from the live screens on both devices (`locator-strategy`, `wait-strategy`); `details()` and naming rules; proof that each assertion can fail (break the expected value, see it fail, restore); lint, typecheck and `--repeat-each=3 --retries=0` on Android and iOS (D24); then a Reviewer report (D34), real findings fixed, and a stop before any commit. A new fixture or a change to `src/platform/`, `config/` or `byId()` stops for you (D16) | Your instruction (2026-12-25). Replaces the Generator agent with a skill that runs in the main session, where you approve the plan |
| D36 | Explorer agent | `.claude/agents/explorer.md` explores one feature on both devices as a manual tester and reports screens, element IDs (Android label, iOS identifier, matches, score), platform differences, possible bugs, untested ideas and what it could not check. Its `tools` list allows only Read, Grep, Glob and the MCP tools to list devices, read the screen, take screenshots, tap, double tap, type, swipe, press buttons and launch or stop our app: no Bash, edits, installs, saved files or device settings. `maxTurns: 80`. After you approve a report, the main session saves it to `docs/exploration/<feature>.md` | Your instruction (2026-12-25). Real IDs and behaviour before a test is planned |
| D37 | Planner agent | `.claude/agents/planner.md` takes one case in plain words (optionally a requirement ID and an Explorer report), checks coverage against every `details()` ID in `tests/` and SPEC §11 and D30, and reports covered, partly covered or not covered. If covered, it suggests up to 3 uncovered small cases in the same feature and plans none. If not, it plans exactly one test in the `add-test` plan format (D35), reusing fixtures, flows, screens and data, with the next free ID. It never guesses IDs or messages: anything not in the code or an Explorer report is marked for the Explorer to confirm. A new fixture or a change to `src/platform/`, `config/` or `byId()` becomes an open question (D16). Tools `Read, Grep, Glob` only; preloads `locator-strategy` and `wait-strategy`. `add-test` checks and shows a Planner plan instead of writing its own. Order: Planner, Explorer, `add-test`, Reviewer; Healer when a test fails | Your instruction (2026-12-25). Decide whether a test is needed, and plan one, before spending device time |
| D38 | Lint-on-edit hook | `.claude/settings.json` registers a `PostToolUse` hook on `Edit`, `Write` and `MultiEdit`: `.claude/hooks/lint-on-edit.mjs` runs ESLint (`--max-warnings=0`) on the edited file if it is a `.ts` file in `src/` or `tests/`, and exits 2 with the ESLint output so Claude fixes it at once. The edit itself is kept. It applies to the main session, the `add-test` skill and the Healer; the Planner, Explorer and Reviewer cannot edit. Other files are skipped. About 1 s per file. Proven 2026-12-25: a planted `sleep` written with `Write` came back with `No sleeps` | Your instruction (2026-12-25). The D32 rules were checked only when lint ran at the end; now each break shows up at the edit that made it |
| D39 | Privacy guard hook | `.claude/hooks/privacy-guard.mjs`, registered in `.claude/settings.json` with `"onFailure": "block"`, runs in every session and subagent. **PreToolUse** (`Read`, `Grep`, `Bash`, Mobilewright MCP): blocks reading or printing `.env` and `.env.*` (`.env.example` is allowed), and blocks Mobilewright screenshots unless `APP_ENV` is `qa` (unset counts as not `qa`). **PostToolUse** (`Bash`, Mobilewright MCP): `updatedToolOutput` replaces `.env` values (6+ characters) with `[SECRET]`, emails with `[EMAIL]`, Luhn-valid card numbers with `[CARD]` and phone numbers with `[PHONE]`, keeping element IDs, prices and positions. It never prints a real value. Settings also set `env.APP_ENV` to `qa` and deny `Read(.env)`, `Read(.env.*)`, then `Read(!.env.example)`. **Limits:** it masks only what Claude sees (terminal, reports and videos keep the real text); scripts that load `.env` themselves, `printenv` and shell globs are not blocked; short secrets, other formats and other personal data are not masked; screenshot pixels are not masked; other MCP servers are not covered. The Bash check is by name, so any command that mentions `.env` (even in a commit message) is blocked; put such text in a file. Setting `APP_ENV` for the session means a plain `npx mobilewright test` started by Claude no longer stops on a missing `APP_ENV` (`EXECUTION` still stops it). Proven 2026-12-25 with fake values only: 18 scripted checks and live checks (`.env` read and `cat` blocked, `.env.example` opened, fake values masked in Bash output, Android screen IDs unchanged, AUTH-02 passes on Android) | Your instruction (2026-12-25). Keep credentials and customer data out of what Claude reads and passes on |
| D40 | Protected-files guard hook | `.claude/hooks/protected-files-guard.mjs`, a `PreToolUse` hook on `Edit`, `Write`, `MultiEdit`, `NotebookEdit` and `Bash`, registered in `.claude/settings.json` with `"onFailure": "block"`. Protected: `config/`, `src/fixtures/`, `src/platform/`, `mobilewright.config.ts`, `package.json`, `package-lock.json`, `tsconfig.json`, `eslint.config.js`, `CLAUDE.md`, `SPEC.md`, `.claude/settings.json` and `.claude/hooks/` (so a guard cannot be switched off unseen). In the main session it **asks** you before each change, so changes you want still go through; in a subagent it **denies**, because no agent changes these files (§13). Bash counts as a change when it names a protected path and writes (redirect, `sed -i`, `perl -i`, `tee`, `mv`, `cp`, `rm`, `git restore`/`checkout`, `--write`), or runs `npm install`/`uninstall`/`update`. **Limits:** the Bash check is by name, so a script that writes a protected file without naming it in the command (`python3 x.py`, `node x.mjs`) is not caught, and an odd command that names a protected path next to `>` (such as `2>&1`) asks needlessly; it guards only this project's tools, not your editor or terminal. Proven 2026-12-25: 23 scripted checks, and these two doc edits asked you live | Your instruction (2026-12-25). D16 said no agent changes these files, but only the Healer was held to it |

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
| Device | Emulator `Pixel_9_Pro` (Android 16) | Simulator iPhone 14, iOS 18.2 (D12) |
| Start | `emulator -avd Pixel_9_Pro` | `xcrun simctl boot "iPhone 14"` (iOS 18.2 runtime; with several iPhone 14 simulators, boot by device ID) |
| Window | Emulator window | Optional. Xcode 27.3 uses `DeviceHub.app`, not `Simulator.app` |
| Agent | Not needed | mobilecli DeviceKit runner `com.mobilenext.devicekit-iosUITests.xctrunner` 1.0.29 (installed). No WebDriverAgent |

- Machine: MacBook Air, Apple chip, macOS 26.6.2, Node 26.11.1, Xcode 27.3, adb 1.0.41.
- Known issue: `java` is JDK 17 but `JAVA_HOME` points to JDK 21. This does not block anything, but the README tells people to make them match.
- Running an emulator and a simulator together uses a lot of memory on the MacBook Air (see D7).

## 5. Versions

Exact versions in `package.json`, pinned in phase 1 step 1 (2026-12-24):

| Package | Version |
|---|---|
| `mobilewright`, `@mobilewright/test` | 1.3.0 |
| `@playwright/test` | 1.66.1 (peer of `@mobilewright/test` and `allure-playwright`, pinned so it cannot drift) |
| `typescript` | 6.0.3 (D27) |
| `@types/node` | 26.6.12 |
| `allure-playwright`, `allure` | 3.16.0, 3.34.1. Work with the Mobilewright runner (checked in step 4, §12) |
| `eslint`, `@eslint/js` | 10.17.0, 10.0.1 |
| `typescript-eslint` | 8.77.0 |
| `eslint-plugin-playwright` | 2.12.3 |
| `prettier`, `eslint-config-prettier` | 3.10.3, 10.2.0 |

- The ESLint config is plain `eslint.config.js`; a `.ts` config would also need `jiti`.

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
| `deviceName`, `osVersion` | from `config/devices/android.ts` (`/^Pixel 9 Pro$/`, matched against the device name, not the AVD id `Pixel_9_Pro`) | from `config/devices/ios.ts` (`/^iPhone 14$/`, `"18.2"`, the D12 fallback) |

**Shared, in the top-level `use`:**

- `animations: 'off'` for stable taps.
- `screenshot: 'only-on-failure'`.
- `video: 'retain-on-failure'`, local only. The runtime supports it, but `MobilewrightUseOptions` has no `video` field, so a plain `defineConfig` gives a type error; a typed cast with a comment works around it. `RECORD_VIDEO=1` switches to `'on'`, keeping videos of passing tests too (for sharing a run).

**Running both platforms at the same time (added 2026-12-24):**

- `driver`: one mobilecli server per platform run: Android on port 12001, iOS on 12002 (12000 when no script sets `RESULTS_NAME`). The run that starts a server also stops it when it ends, so two runs on the shared default port cut each other off (seen on 2026-12-24: iOS failed with `WebSocket connection closed` when Android finished first). Needs `@mobilewright/driver-mobilecli` 1.3.0 as a direct dependency.
- `outputDir`: `test-results/<platform>`, because each run empties its output folder when it starts.
- `allocationTimeout`: about 60 s, not the 15-minute default, so a device that is not running fails fast (D5). This is safe because each command has 1 worker (D7), so no test waits behind another for the device.
- `actionTimeout: 10_000`, `appLaunchTimeout: 30_000` (D19).

**Top level only:**

- `workers: 1` (D7), `retries: 1` (D11).
- `timeout: 60_000`, `expect: { timeout: 10_000 }` (D19).
- `autoAppLaunch: true`: Mobilewright quits and relaunches the app before each test.
- `viewTree: 'on-failure'`.
- `reporter`: Allure, HTML, and JUnit, all written by the same run. Allure writes to `allure-results/<platform>` and JUnit to `results/<platform>/junit.xml`, where `<platform>` comes from `RESULTS_NAME`, set by each platform's npm script. HTML keeps only the latest run.

All app, device and environment values come from `config/`, not from the config file itself.

**npm scripts (phase 1):** `test:android`, `test:ios`, one that starts both commands at the same time (D7), `test:smoke`, `lint`, `typecheck` and `report` (opens the main report). Each test script sets `APP_ENV=qa EXECUTION=local DO_NOT_TRACK=1` itself (D13, D22).

Added in phase 1 steps 3–5: `test`, `test:android`, `test:ios`, `test:smoke` (`--grep @smoke`; add `-- --project=android` for one platform), `typecheck`, `lint`, `format`, `format:check`, `report`, and `clean:results` (run first by each test script).

Updated when iOS resumed (2026-12-24):
- `run:android` / `run:ios` run one platform and write its own results folder, without clearing anything.
- `test:android` / `test:ios` clear all results, then run one platform.
- `test:all` (and `test`) clears all results, then runs `scripts/test-all.sh`: Android, then iOS, continuing if one fails and exiting non-zero if either failed. `test:smoke` does the same with `--grep @smoke`. Extra arguments go to both platforms.
- `report` builds one Allure report from every folder under `allure-results/`.
- Both platforms at the same time (D7) works by hand, with `npm run run:android` and `npm run run:ios` in two terminals (separate results folders, output folders and mobilecli ports). CHK-01 passed this way once on 2026-12-24, in 42 s instead of about 50 s one after the other. No script for it yet: it has only been run on a quiet machine, and the MacBook Air struggles with both devices busy (§16).

Checked in phase 1 step 2 (2026-12-24):
- Mobilewright does not start an offline device (D5 holds). With no matching device the test fails in about 2 s with `no device matches criteria {...}`, listing platform, name pattern, type and OS version.
- On failure the Android run attached the screenshot, view tree, video and error context.
- The `ios` project uses the D12 fallback (iPhone 14, iOS 18.2), because the iPhone 16 Pro check failed (§16). Verified when iOS resumed: reported positions match the screen, and AUTH-01 passes.
- `mobilewright screenshot` also loads the config, so it needs `APP_ENV` and `EXECUTION` set as well. `show-report` does not.

## 7. Environments

| Setting | Values now | Later |
|---|---|---|
| `APP_ENV` | `qa` | dev, staging, prod, once real builds exist |
| `EXECUTION` | `local` | `saucelabs` (D1) |

- The npm scripts set both values (D13). A missing or unknown value stops the run with a clear error. There is no silent fallback.
- `EXECUTION=saucelabs` stops with "not implemented yet".
- `.env` is not needed in phases 1 and 2. It is only for future secrets, with `.env.example` listing the names.
- Production runs only `@prod-safe` tests, and only when authorised.
- Commit `.env.example` only. Never commit credentials.

## 8. Architecture

Layers: tests > flows > screens and components > `byId()` > Mobilewright

```text
mobilewright.config.ts
config/            env.ts, apps.ts, devices/android.ts, devices/ios.ts
src/platform/      by-id.ts, device-logs.ts — the only code that knows Android and iOS differ
src/screens/       one class per screen
src/components/    header, menu, product card
src/flows/         login, shopping, checkout
src/fixtures/      gives tests ready-made screens and flows
src/data/          users, products, customers
tests/             auth, catalog, cart, checkout, e2e
apps/              git-ignored APK and simulator zip
.claude/           agents and skills (phase 3)
.mcp.json          Mobilewright MCP (added early, D18)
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
- `byId(id)` returns `screen.getByLabel(id)` on Android and `screen.getByTestId(id)` on iOS. Device-log capture (D29) is the only other platform-specific code. Nothing outside `src/platform/` checks the platform.
- The scaffolder's `tests/example.spec.ts` (it expects "Welcome", which the app never shows) is deleted in phase 1.

## 9. App launch, isolation and fixtures

App-state approach (chosen 2026-12-24): **install once, relaunch before every test, reset state through the app.**

1. Install the app once per run (`installApps`). Mobilewright remembers installs in memory only, so it reinstalls the app on the first test of every run, even if it is already on the device; later tests in the run skip the install.
2. Relaunch before every test (`autoAppLaunch: true`): Mobilewright's `device` fixture stops the app if it is running, then launches it, and waits up to `appLaunchTimeout` for the foreground.
3. Wait for the Login screen explicitly: the `loginScreen` fixture calls `LoginScreen.waitUntilShown()` before handing the screen to a test or flow, so a failed launch reads as "Login screen not shown", not as a failed fill. Never use fixed sleeps. This wait is only valid right after launch: on Android the Login elements stay in the tree after login (§16).
4. Reach the starting state through the app: a relaunch always opens Login, and logging in empties the cart. Tests that start logged in use the `loggedIn` fixture (phase 2), which logs in through the screens. The app has no backend, so there are no API shortcuts.
5. The Allure report shows the app version and device (§12), so a stale build is visible.
6. Never clear app data or reinstall per test. `clearData()` is unreliable on real iPhones and reinstalls on Sauce Labs iOS, and this app keeps no state that needs it. If a future test needs it, it becomes a fixture for that test only, on Android and simulators only.

- Clean up at the start of a test, not the end.
- Each test creates its own state. One device per worker.
- Revisit this if the app gets a backend (add API or deep-link shortcuts) or starts saving state between launches (add data clearing on Android and simulators).

Tests import `test` and `expect` from `src/fixtures`, never from `@mobilewright/test` directly.

| Fixture | Gives the test |
|---|---|
| `device`, `screen`, `app` | Built into Mobilewright; not rebuilt |
| `ids` | `byId()` for the current platform. With the device-log fixture (D29), the only fixtures that read `platform` |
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
| Checkout customer | `src/data/customers.ts` | Builder with defaults, e.g. `customer({ postalCode: '' })`. `randomCustomer()` makes a realistic US customer with Faker (`@faker-js/faker` 10.6.0, `en_US`: first name, last name, 5-digit ZIP, e.g. "Christine Shanahan, 20620"); the `newCustomer` fixture uses it and attaches the customer to the report. Each platform's run draws its own customer; two runs matching exactly is about a 1 in 10¹¹ chance |
| Validation cases | Next to the test | Input and expected message together |

- Data is fixed by default. Random data is attached to the report.
- Users cannot be varied per order: the app has three fixed users, `locked_out_user` cannot log in and `problem_user` has known bugs, so orders use `standard_user`. Orders are told apart by their customer instead. The app has no backend, so nothing is stored and there are no duplicate orders.
- Real passwords come from `.env` and are typed with `fill(value, { mask: true })`. The public sample password may stay in code.
- Tests never contain loose usernames, passwords or prices.

## 11. Test coverage

**Cut short (D30):** only AUTH-01 and CHK-01 were built. The list below is the original D15 scope, now deferred to "Later".

About 30 shared tests (D15):

- Login and authentication
- Product listing and details, including product sorting
- Cart: add and remove
- Checkout
- Form validation
- Negative scenarios
- End-to-end journeys
- `problem_user`: 1–2 tests marked as known bugs (for example wrong product images), so they are reported but do not fail the suite
- Keyboard, back button, and app in background and back (D25)

Tags and annotations:

- `@regression` on every test. `@smoke` also on about 5 key tests (for example login, add to cart, checkout) for a fast check, with its own npm script.
- `@android-only` / `@ios-only` for a feature on one platform only.
- One `test.describe` per feature. Every test has a title, a requirement ID such as `AUTH-01`, a description, and an Allure `feature` and `severity`.

Not in phase 2: drag-and-drop to cart and the menu extras (web view, about, reset app state). They are the flakiest areas.

## 12. Reporting

- Allure is the main report. HTML is for quick local debugging. JUnit is for other tools later.
- If Allure does not work with the Mobilewright runner, HTML becomes the main report with JUnit, and Allure is revisited later (D14). **Checked in phase 1 step 4 (2026-12-24): Allure works, so the fallback is not needed.** Results:
  - Labels: `details()` writes `allure.label.requirement`, `allure.label.feature` and `allure.label.severity` annotations, which allure-playwright turns into labels; `description` is read as is. Plain annotation types would only appear as steps.
  - Tests are grouped by project, so `parentSuite` is the platform (`android` / `ios`).
  - `reportAnnotations: false` hides other annotations, such as Mobilewright's `device.*`, instead of showing them as steps.
  - On failure Allure gets the screenshot, view tree, video and error context.
  - The environment section comes from the reporter's `environmentInfo`: `APP_ENV`, `EXECUTION`, app version, and both device summaries from `config/devices/`.
  - `npm run report` runs `allure generate allure-results/* --clean --open`: one report for both platforms, each grouped under its own `parentSuite`. The test scripts clear `allure-results`, `allure-report` and `results` first, so old results are never mixed in (§6).
  - Checked on iOS too (2026-12-24): a failing test attaches the screenshot, view tree, video and error context. Device logs are not attached yet; that needs the D29 fixture.
- The test scripts use `--project=android` (with `=`): `--project` takes several values, so with a space, a file path passed after it is read as a project name.
- The Allure environment shows the platform, device, app version, `APP_ENV` and `EXECUTION`.
- `allure-results` is cleared at the start of each test script, so old results are not mixed in.
- On failure, attach a screenshot, the view tree and the device logs (§16). Keep local video on failure (§6).
- Videos for sharing: `npm run record -- <tests>` (e.g. `tests/checkout`) runs the tests on Android and iOS at the same time with `RECORD_VIDEO=1` (§6), then `scripts/make-recordings.sh` **replaces** the git-ignored `recordings/` folder with only the latest run: `recordings/<spec>/android.mp4`, `ios.mp4`, `side-by-side.mp4` and `preview.png`. `npm run recordings` rebuilds them from the last run's `test-results/` without running tests.
  - The side-by-side video has a green "ANDROID · <device>" and a blue "iOS · <device>" banner, taken from `config/devices/`. The installed ffmpeg has no text filter, so `scripts/make-label.swift` renders the banners (needs Xcode's `swift`). The shorter video holds its last frame, so both end on screen.
- Flaky tests (passed only on the retry, D11) are reported separately from failures. A flaky test is then fixed, or quarantined: tagged `@quarantine` with the reason in an annotation, and left out of normal runs with `grepInvert`.
- `.gitignore` already covers `apps/`, `allure-results/`, `allure-report/`, `results/`, `test-results/`, `mobilewright-report/`, `.env*` (except `.env.example`), `.claude/settings.local.json` and `.DS_Store`.

## 13. Claude Code integration (phase 3)

- Agents: Explorer, Planner, Reviewer, Healer. Execution is a skill (D3). The Reviewer replaced the Generator (D34). Locator and wait rules are two shared skills (D32) that the agents load.
- Built so far (checked 2026-12-25): agents `reviewer`, `healer`, `explorer` and `planner` in `.claude/agents/`; skills `locator-strategy`, `wait-strategy` and `add-test` in `.claude/skills/`. Not built yet: the Execution skill.

What each may change (D16):

| Agent / skill | May change | Never changes |
|---|---|---|
| Explorer (D36) | Nothing (read-only; MCP limited by its `tools` list to reading and driving our app) | Any file |
| Planner (D37) | Nothing (read-only: `Read`, `Grep`, `Glob`; outputs a test plan) | Any file |
| Reviewer (D34) | Nothing (read-only: `Read`, `Grep`, `Glob`; no Bash, edits or MCP) | Any file |
| Healer (D33, hook-enforced) | `src/screens/`, `src/components/`, `src/flows/` (IDs and waits only) | Tests and assertions |
| Execution skill (not built yet) | Nothing (runs tests, opens reports) | Any file |
| `locator-strategy` and `wait-strategy` skills (D32) | Nothing (guidance only) | Any file |
| `add-test` skill (D35) | `tests/`, `src/screens/`, `src/components/`, `src/flows/`, `src/data/`, after you approve its plan | Fixtures, config, `byId()`, `src/platform/` |

- No agent changes `config/`, `src/fixtures/`, `src/platform/by-id.ts`, `mobilewright.config.ts`, `package.json`, the lockfile or `CLAUDE.md`.
- No agent commits, pushes or installs packages.
- Mobilewright MCP is configured in a committed `.mcp.json`, pinned to `@mobilewright/mcp` 1.1.0. It was added early (D18) and runs on local devices only.
- Explorer and Healer may use MCP. Test runs never depend on live AI decisions.
- Never put MCP element references or coordinates in tests.
- The Healer proposes fixes and never weakens an assertion. A person reviews every AI change before merge.
- `CLAUDE.md` says this project's screens, flows and fixtures take priority over Mobilewright's inline-step style.

### Weak locators (D32)

Approved exceptions. Each one is checked by `npm run test:health` where it can be. Owner: vasanth333. Review date: 2027-01-25.

| Locator | Why WEAK | Android / iOS matches | Planned fix | ID to ask developers for |
|---|---|---|---|---|
| `Header.cartButton` (`byId('test-Cart')`, unscoped) | Every stacked screen has its own header with the same ID. Relies on the first match; on Android the tree order is not the stack order (after checkout the Info screen's header comes first). Taps work only because all headers sit at the same place | 1 on Products, 2–5 on later screens / 1 | Scope to the current screen once an ID exists; until then the health test checks it on Products only | A unique ID per screen header, or `test-Cart` only on the top screen |
| `CheckoutOverviewScreen.itemTotal` (`getByText(/^Item total:/)`) | No ID; text only, anchored on the fixed part because the price changes | 1 / 1 | Switch to `byId()` when the ID exists | `test-Item total` |
| `CheckoutCompleteScreen.thankYouMessage` (`getByText(/^THANK YOU FOR YOU/)`) | No ID; text only, and the app misspells it ("THANK YOU FOR YOU ORDER"), so a copy fix breaks it | 1 / 1 | Switch to `byId()` when the ID exists | `test-Thank you` |
| `LoginScreen.errorText` (`byId('test-Error message', content).getByText(/\S/)`) | The message has no ID of its own. On Android it sits on an unlabelled child of `test-Error message`, and Mobilewright's `toHaveText` reads only the matched element, so the container gives its ID label. The child is found by "has any text". The health test cannot reach it (it appears only after a locked-out login); one match proven by hand on 2026-12-25 with a temporary `toHaveCount(1)` | 1 / 1 | Switch to `byId()` when the ID exists | `test-Error message text` on the text element |

## 14. Project documents

| Document | When | Contents |
|---|---|---|
| `CLAUDE.md` | Right after this spec is approved, before any code | Commands, folder layout, layer rules, `byId()` rule, test data rules, "never do" rules |
| `README.md` | Phase 1 (done) | Setup on a Mac, running Android and iOS, opening the Allure report, common problems, app download, an architecture diagram, and a screenshot of a real report (D17) |
| `LICENSE` | Phase 1 (done) | MIT (D17) |
| `.claude/agents/`, `.claude/skills/` | Phase 3 | Based on the real code |

- `CLAUDE.md` stays under 100 lines and links to this spec instead of repeating it.
- `README.md` contains only commands that have been run and work.
- None of these files are created before their phase.
- You create the public GitHub repository and decide when to push. Claude does not create or push to remotes.

## 15. Phases

| Phase | Work | Done when |
|---|---|---|
| Approval | `CLAUDE.md`, `git init`, first commit | Spec approved and committed |
| 0 | Device checks | All phase 0 items below are done |
| 1 | Pinned versions, `"type": "module"`, two-project config, `config/`, `byId()`, fixtures, test data, Allure, ESLint and Prettier, npm scripts, one login test, `README.md`, `LICENSE` | Login test passes on Android, then on iOS, shows in Allure (or in HTML, per D14), and meets D24. **Done 2026-12-24** |
| 2 | Listing, details, sorting, cart, checkout, validation, negative, `problem_user` known-bug, keyboard, back button, background and end-to-end tests; `@smoke` tag | **Cut short 2026-12-25 (D30)** with AUTH-01 and CHK-01. CHK-01 passes once on each platform and once on both at the same time; not yet 3 runs in a row (D24) |
| 3 | Agents, Execution skill (MCP was added early, D18) | A generated test passes review without a rewrite |
| Later | Sauce Labs execution (D1), more `APP_ENV`s, CI, the rest of the phase 2 tests (D30) | Not scheduled |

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
| **iOS element positions are offset.** On the iPhone 16 Pro simulator (402×874 pt), the tree reports the app's root view at (12, 30) with size 390×844. Every element's rect is about that much lower and to the right of where it is drawn, so tapping the reported centre misses the text fields. The app also draws under the status bar. Found in phase 0 | Mobilewright taps may miss on iOS, so every iOS test fails | First task in phase 1: one tap/fill on `test-Username` through Mobilewright. If it misses, switch to the iPhone 14 simulator with iOS 17.5 (D12), and report it upstream to mobilecli. **Result 2026-12-24:** confirmed. A Mobilewright `fill()` on `test-Username` left the field empty on the iPhone 16 Pro. The iPhone 14 / iOS 17.5 run did not start: mobilecli could not install its DeviceKit agent because the disk was full. **Resumed 2026-12-24:** confirmed again on the iPhone 16 Pro (reported 12 pt right and about 26–30 pt lower than drawn). On the iPhone 14, iOS 18.2 (390×844), reported positions match the screen and AUTH-01 passes 3 of 3. **Known issue:** the iPhone 16 Pro offset stays open; a mobilecli bug report is drafted |
| iOS shows a "Type English and Hindi" keyboard tip the first time a field is focused (simulator region en-IN) | It could cover the bottom half of the screen and swallow taps | Seen on 2026-12-24; it did not block AUTH-01 (3 of 3). If it ever does, dismiss it once on the simulator (device setup), not in code |
| **Android `fill()` races under heavy load.** `fill()` taps the field and types at once, without waiting for focus. With the emulator and the simulator both busy (load average about 13 on the MacBook Air), the password was typed into the Username field | AUTH-01 failed 3 runs on Android right after the iOS runs, then passed as the load fell | **Mitigated 2026-12-24:** the flows tap each field, wait for `toBeFocused()` (used as a wait, as Mobilewright's docs advise), then fill. Passed on both platforms, but only on a quiet machine so far; not yet proven under heavy load. Worth reporting to Mobilewright |
| The app keeps earlier screens in the tree (Login under Products under Cart under Checkout), with the same IDs (`test-Cart`, `test-Item`, `test-CANCEL`). Mobilewright is not strict: with several matches it uses the first | A locator can find an element on a hidden screen | `byId(id, within)` searches inside a screen's own container (`test-Cart Content`, `test-CHECKOUT: OVERVIEW`, ...), and each screen waits for its own container. Product cards are found by name inside `test-PRODUCTS` |
| `keyboard.hide()` takes about 18 s on iOS (mobilecli allows up to 60 s) | Slow checkout on iOS (38 s instead of 19 s) | CheckoutFlow presses Return on the last field instead, which closes the keyboard on both platforms |
| The Android emulator crashed during the session on 2026-12-24 (memory nearly exhausted, load average 20–28) | Runs fail until it is restarted | Restart with `emulator -avd Pixel_9_Pro`; keep heavy apps closed while testing |
| Gboard's "Try out your stylus" sheet opens on the Android emulator when a field is tapped, and swallows the next tap | The second `fill()` types into the wrong field; login fails every time | Device setup, not code: `adb shell settings put secure stylus_handwriting_enabled 0`. Verified 2026-12-24: login passed 3 of 3 after it. README lists it as an emulator setup step |
| Low disk space (about 2 GB free on 2026-12-24) | Agent installs and app installs fail with `no space left on device` | Resolved: 16–17 GB free when iOS resumed. Keep several GB free |
| On Android, the Login screen elements (`test-Username`, `test-LOGIN`) stay in the tree after login, under the Products screen | "Wait for the Login screen" by element existence gives a false result | Screens wait for a visible element that belongs only to that screen, e.g. `test-PRODUCTS` |
| Allure's Playwright reporter may not work with the Mobilewright runner | No main report | Resolved in phase 1 step 4: it works (§12) |
| The Android emulator shut down twice during setup | Failed runs | Fail fast (short `allocationTimeout`); README explains how to start it |
| Two devices at once on a MacBook Air | Slow or unstable runs | Run the two platform commands one after the other instead; no test changes |
| `video` is not in Mobilewright's config type | Type error in the config | Small typed workaround with a comment (§6); remove it when Mobilewright adds the field |
| The app is deprecated | No fixes from Sauce Labs | Work around app bugs in flows, and record them |
| iOS locale is `en-IN`, not `en-US` | Dates or number formats may differ | Assert on IDs and fixed text, not formatted values |
| typescript-eslint 8.77 supports TypeScript below 6.1 only | The missing-`await` rule could not run on TypeScript 7 (D21) | Resolved: pin TypeScript 6.0.x (D27) |
| Mobilewright 1.3.0 has no device-log API | No device logs on failure (§12) | Shell out to `adb` / `simctl` from `src/platform/` (D29). Check in phase 1 how a fixture gets the simulator or emulator ID |

## 17. Out of scope

- Sauce Labs execution (later phase)
- Real iPhones and signing
- Drag-and-drop to cart and the menu extras (web view, about, reset app state) (D15)
- CI/CD and GitHub Actions
- Self-healing locators during a run
- Cucumber
- Visual, performance and accessibility testing

## 18. Working rules

- Check Mobilewright features in its docs or the installed package before using them. Do not assume Playwright APIs work the same way.
- Prefer simple, modular code. Build in small phases, and explain trade-offs before implementing.
