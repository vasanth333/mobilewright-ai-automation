<div align="center">

# 📱 Mobilewright AI Automation

**One TypeScript test suite. Two platforms. Zero platform checks in the tests.**

Cross-platform mobile UI tests for Android and iOS, built with [Mobilewright](https://mobilewright.dev) and [Claude Code](https://claude.com/claude-code).

![TypeScript](https://img.shields.io/badge/TypeScript-6.0-3178C6?logo=typescript&logoColor=white)
![Mobilewright](https://img.shields.io/badge/Mobilewright-1.3.0-6E40C9)
![Android](https://img.shields.io/badge/Android-16-3DDC84?logo=android&logoColor=white)
![iOS](https://img.shields.io/badge/iOS-18.2-000000?logo=apple&logoColor=white)
![Allure](https://img.shields.io/badge/report-Allure%203-FF6B35)
![License](https://img.shields.io/badge/license-MIT-blue)

<img src="docs/media/hero.svg" alt="The same login test types the username and password, taps Log in and passes on an Android and an iOS phone" width="100%">

<img src="docs/media/checkout-side-by-side.gif" alt="The checkout test completing the same checkout on Android and iOS at the same time" width="640">

<sub>The same checkout test completing the same checkout on an Android emulator (left) and an iOS Simulator (right) <b>at the same time</b>, each with its own random customer. <a href="docs/media/checkout-side-by-side.mp4">Watch in full resolution</a>.</sub>

</div>

---

## ✨ Highlights

<img src="docs/media/highlights.svg" alt="A code change passes TypeScript, ESLint and Prettier in turn, then runs on an Android and an iOS phone, which both pass" width="100%">

| | |
|---|---|
| 🔁 **Write once, run on both** | Every test runs unchanged on Android and iOS. One small function is the only code that knows the platforms differ. |
| 🧱 **Layered design** | Tests → flows → screens and components → `byId()` → Mobilewright. Each layer only calls the one below it. |
| 📖 **Tests that read like specs** | Given / When / Then, with requirement ID, feature, severity and tags in one `details()` call. |
| ⚡ **Parallel platforms** | Android and iOS run side by side, each with its own device server and results. |
| 🎲 **Realistic data** | Every order gets a fresh customer from [Faker](https://fakerjs.dev), attached to the report. |
| 📊 **Evidence on every run** | Allure report with steps and environment; screenshot, view tree and video on failure; one-command side-by-side recordings. |
| 🛡️ **Guard rails** | Strict TypeScript, ESLint rules that catch a missing `await`, `test.only` and wrong imports, Prettier, exact versions. |

## 🤔 Why Mobilewright, not Appium?

<img src="docs/media/why-mobilewright.svg" alt="One tap travelling down Mobilewright (test, locator, mobilecli, on-device agent) and Appium (test, WebDriver client, Appium server, platform driver) side by side" width="100%">

[Appium](https://appium.io) is the industry standard for mobile automation, and still the right choice for many teams. This project uses [Mobilewright](https://mobilewright.dev) because it fits a TypeScript, Playwright-style test suite better. The honest comparison:

| | **Mobilewright** (used here) | **Appium** |
|---|---|---|
| **How it works** | A Node.js library drives devices through [mobilecli](https://github.com/mobile-next/mobilecli) and a small on-device agent (no WebDriverAgent on iOS) | An Appium server with a driver per platform (UiAutomator2, XCUITest with WebDriverAgent), spoken to over the WebDriver protocol |
| **Test runner** | Built on Playwright Test: fixtures, `test.step`, tags, retries, HTML report, screenshot and video, all included | Bring your own: TestNG, JUnit, pytest, Mocha, WebdriverIO, … plus a reporting library |
| **Waiting** | Every action and assertion waits and retries by itself; this suite has no sleeps | Implicit or explicit waits that you set up and tune |
| **Setup** | `npm install`, then `npx mobilewright doctor`; no server to start yourself (Mobilewright starts mobilecli on demand) | Install and start the Appium server, install drivers, write capabilities |
| **Locators** | Accessibility tree: label, test ID, role, text | ID, accessibility ID, XPath, iOS class chain / predicate, Android UiAutomator |
| **Languages** | TypeScript / JavaScript | Java, Python, JavaScript, C#, Ruby and more |
| **Execution speed** | Measured here: login **5–6 s** (Android) / **7–11 s** (iOS), checkout **~20 s** / **~24 s**, both platforms in parallel **42–48 s** (MacBook Air, local devices). Auto-wait polls every 100 ms, so it waits only as long as the app needs | **Not benchmarked in this project.** Depends on the driver, the waits you configure and server round trips; a fair comparison needs the same tests on the same machine |
| **Maturity** | Young (1.x), smaller community | Over a decade old, very large community, supported by almost every device cloud |

### ⚙️ How Mobilewright works

<img src="docs/media/how-it-works.svg" alt="Mobilewright reads the screen tree, ticks found, visible, enabled and stable for test-LOGIN, then taps it and the Products screen opens" width="100%">

One `tap()` makes a full round trip, every time:

1. **Your test** calls `loginButton.tap()`; **@mobilewright/test** (Playwright Test) has already connected the device and relaunched the app.
2. **The locator** asks for the current screen tree (`device.dump.ui`) through **driver-mobilecli**, which speaks JSON-RPC 2.0 over a WebSocket to a local **mobilecli server**.
3. On the device, **adb + UIAutomator** (Android) or the **DeviceKit XCUITest agent** (iOS) returns the tree.
4. The locator finds the element, checks it is **visible, enabled and has stopped moving** (same position in two polls), and repeats every 100 ms until it is, or the timeout hits.
5. Only then is the tap sent (`device.io.tap`) at the element's centre. Assertions use the same polling, which is why the tests need no sleeps.

### ⏱️ Where the time goes in a run

<img src="docs/media/where-the-time-goes.svg" alt="Bars for the measured times: setup about 26 s, one tap 0.6 to 0.8 s, one fill about 2 s, keyboard.hide about 18 s, checkout on both phones 42 to 48 s" width="100%">

Measured in this project's Allure step timings (iOS, iPhone 14 simulator, MacBook Air):

| Part of a run | Measured | Why |
|---|---|---|
| Setup before the first test's steps | ~26 s | The app is reinstalled once per run, launched, and the `loggedIn` fixture logs in |
| One `tap()` | 0.6–0.8 s | One or two screen-tree polls, a stability check, then the tap |
| One `fill()` | ~2 s | Polls, focus and typing (measured before the focus wait was added) |
| `keyboard.hide()` | ~18 s | Slow in mobilecli, so the suite presses Return on the last field instead |
| Checkout on Android and iOS at the same time | 42–48 s (two runs) | Both devices driven in parallel, each by its own mobilecli server |

**Why it was the right fit here**

- 🎭 **Playwright experience on mobile:** the same fixtures, `expect`, steps and reports a web team already knows.
- ⏱️ **Auto-waiting by default**, which removes a whole class of flaky tests.
- 🔀 **One API for both platforms**, so the platform split fits in one small function.
- 🧰 **No server to manage yourself:** fewer moving parts on a laptop and in CI.
- 🤖 **A first-party MCP server**, which let Claude Code read the live screen tree to find element IDs while building this suite.

**When Appium is the better choice:** your team writes tests in Java or Python, you need the widest device-cloud and tooling support, you automate more than phones and tablets, or you need a tool with a long track record.

**What being young costs:** this project hit real Mobilewright/mobilecli rough edges: offset element positions on the iPhone 16 Pro simulator, `fill()` typing before focus moved under load, and a slow `keyboard.hide()` on iOS. Each one, and its fix, is under **Problems solved along the way** below.

## 🚀 Quick start

<img src="docs/media/quick-start.svg" alt="A terminal types the quick start commands while an Android and an iOS phone switch on, run the tests and both show 2 passed" width="100%">

```bash
npm install
gh release download 2.7.1 --repo saucelabs/sample-app-mobile --dir apps \
  --pattern 'Android.SauceLabs.Mobile.Sample.app.2.7.1.apk' \
  --pattern 'iOS.Simulator.SauceLabs.Mobile.Sample.app.2.7.1.zip'

emulator -avd Pixel_9_Pro        # start Android
xcrun simctl boot "iPhone 14"    # start iOS

npm run test:all                 # Android, then iOS
npm run report                   # open the Allure report
```

New machine? See **Setup** below for requirements and a one-time emulator setting.

## 🧪 What a test looks like

No locators, no platform checks, no launch code. Just the behaviour:

<img src="docs/media/test-looks-like.svg" alt="The checkout test steps light up as Given, When and Then while a phone moves from the cart through customer details and the overview to the order confirmation" width="100%">

```ts
test('standard user places an order for one product',
  details({ id: 'CHK-01', feature: 'Checkout', severity: 'critical', tags: ['@smoke'], description: '…' }),
  async ({ loggedIn, shoppingFlow, checkoutFlow, checkoutOverviewScreen, checkoutCompleteScreen, products, newCustomer }) => {
    // Given the Backpack is in the cart
    await shoppingFlow.addToCart(products.backpack);
    await shoppingFlow.openCart();

    // When a new customer enters valid details
    await checkoutFlow.enterCustomerDetails(newCustomer);

    // Then the overview shows the Backpack's price as the item total
    await expect(checkoutOverviewScreen.itemTotal).toHaveText(`Item total: ${products.backpack.price}`);

    // When the order is finished
    await checkoutFlow.finish();

    // Then the order confirmation is shown
    await expect(checkoutCompleteScreen.thankYouMessage).toBeVisible();
  });
```

And the one place that knows Android from iOS:

```ts
export function byIdFor(screen: Screen, platform: Platform): ById {
  return (id, within) => {
    const scope = within ?? screen;
    return platform === 'android' ? scope.getByLabel(id) : scope.getByTestId(id);
  };
}
```

## 🏗️ Architecture

<img src="docs/media/architecture.svg" alt="Layers from tests to flows to screens to byId(), which splits into Android and iOS and joins again in one Allure report" width="100%">

One test travels down the layers once; only `byId()` splits it into Android and iOS, and both platforms report into the same Allure report.

<details>
<summary><b>Layer diagram with fixtures and data</b></summary>

```mermaid
flowchart TD
    T["<b>tests/</b><br/>Given / When / Then + assertions"]
    F["<b>src/flows/</b><br/>LoginFlow · ShoppingFlow · CheckoutFlow"]
    S["<b>src/screens/ + src/components/</b><br/>one class per screen, for both platforms"]
    B["<b>src/platform/by-id.ts</b><br/>Android → getByLabel · iOS → getByTestId"]
    M["<b>Mobilewright</b><br/>mobilecli → emulator / simulator"]
    X["<b>src/fixtures/</b><br/>screens · flows · users · loggedIn · newCustomer"]
    D["<b>src/data/ + config/</b><br/>users · products · Faker customers · devices · env"]

    T --> F --> S --> B --> M
    X -. injects .-> T
    D -. feeds .-> X

    style B fill:#6E40C9,color:#fff,stroke:#6E40C9
```

</details>

<details>
<summary><b>Folder layout</b></summary>

| Folder | Contents |
|---|---|
| `config/` | `APP_ENV` / `EXECUTION` checks that fail fast, app files, one device file per platform |
| `src/platform/` | `byId()`: the only platform switch |
| `src/screens/`, `src/components/` | Screen classes (locators and screen waits); header and product card |
| `src/flows/` | Login, shopping and checkout journeys, each step in `test.step` |
| `src/fixtures/` | `test`, `expect` and `details()` for tests |
| `src/data/` | Users, products, Faker customers |
| `tests/` | `auth/`, `checkout/` |
| `scripts/` | Run both platforms, build recordings |

Every decision and the reason for it is recorded in [`SPEC.md`](SPEC.md).

</details>

## 🔧 Problems solved along the way

Real issues found while building this, and how they were fixed without weakening a single assertion:

**iOS taps landed in the wrong place** → measured it, changed the device, drafted an upstream bug

<img src="docs/media/problem-tap-offset.svg" alt="Before: on an iPhone 16 Pro the reported field sits below the drawn one and the tap misses; after: on an iPhone 14 the positions match and the username is typed" width="100%">

On the iPhone 16 Pro simulator (402×874 pt), the screen tree reported every element about 12 pt right and 26–30 pt lower than where it was drawn, so taps missed the text fields. The app lays itself out for 390×844, so the suite runs on the iPhone 14, whose screen is exactly that size; positions then match the screen. No offset hack in code. A bug report for mobilecli was drafted with the measurements.

**Old screens never leave the tree** → every screen searches inside its own container

<img src="docs/media/problem-stacked-screens.svg" alt="Before: the first match for test-Cart is on a hidden screen; after: the search stays inside the front screen's container and finds CHECKOUT" width="100%">

The app keeps earlier screens in the view tree (Login under Products under Cart under Checkout) with the same IDs, and Mobilewright uses the first match. `byId(id, within)` scopes each lookup to the current screen's container, and each screen waits for its own container before use. Product cards are found by name, then their button.

**On a busy machine, text went into the wrong field** → wait for focus before typing

<img src="docs/media/problem-focus.svg" alt="Before: the password is typed into the Username field; after: the test waits for the Password field to be focused, then types into it" width="100%">

`fill()` taps and types at once. Under heavy load, focus moved after typing started, so the password landed in the username field. Flows now tap, wait for `toBeFocused()`, then fill: no sleeps, as Mobilewright's own docs advise.

**Running both platforms at once killed one of them** → one device server per platform

<img src="docs/media/problem-shared-server.svg" alt="Before: both runs share one mobilecli server, which stops when Android finishes and iOS fails; after: one server per platform and both runs finish" width="100%">

Both runs shared one mobilecli server; whichever finished first shut it down, and the other failed with `WebSocket connection closed`. Each platform now gets its own port and its own results and output folders.

<details>
<summary><b>Smaller ones</b></summary>

- Gboard's "Try out your stylus" sheet swallowed taps on the emulator → turned off with one `adb` setting, not with code.
- `keyboard.hide()` took ~18 s on iOS → the last field's Return key closes the keyboard on both platforms (checkout went from 38 s to 19 s on iOS).
- typescript-eslint did not support TypeScript 7 → pinned TypeScript 6.0 so the missing-`await` rule works.
</details>

## 📊 Reports

<img src="docs/media/reports.svg" alt="Steps, environment, screenshot, view tree and video move one by one into a single Allure report" width="100%">

```bash
npm run report                 # Allure report for both platforms
npx mobilewright show-report   # HTML report of the latest run
```

<img src="docs/media/allure-report.png" alt="Allure report with tests from both platforms and the run's environment" width="820">

Each test shows its requirement ID, feature, severity, tags and steps (passwords masked). The environment lists `APP_ENV`, `EXECUTION`, the app version and both devices. A failing test also gets a screenshot, the view tree and a video. JUnit XML goes to `results/<platform>/junit.xml`.

## 🎬 Recording a run

<img src="docs/media/recording.svg" alt="An Android video and an iOS video slide together into one labeled side-by-side video" width="100%">

```bash
npm run record -- tests/checkout
```

Runs the tests on both platforms at the same time with video, then keeps only that run in `recordings/<spec>/`: `android.mp4`, `ios.mp4`, a labeled `side-by-side.mp4` (the video at the top of this page) and a `preview.png`. Needs ffmpeg and Xcode's `swift`.

## 🛠️ Setup

<img src="docs/media/setup.svg" alt="A setup checklist ticks off Node.js, Xcode, the Android emulator, npm install, the app download, mobilewright doctor and the stylus setting in order" width="100%">

<details>
<summary><b>Requirements</b></summary>

- A Mac with Apple silicon
- Node.js 22.18 or newer
- Xcode with an **iPhone 14** simulator on **iOS 18.2**
- Android SDK with an emulator named **`Pixel_9_Pro`** on Android 16
- [GitHub CLI](https://cli.github.com) (`gh`) to download the app
- For recordings: [ffmpeg](https://ffmpeg.org)
</details>

<details>
<summary><b>First-time setup</b></summary>

```bash
npm install

# App files go into apps/ (git-ignored)
gh release download 2.7.1 --repo saucelabs/sample-app-mobile --dir apps \
  --pattern 'Android.SauceLabs.Mobile.Sample.app.2.7.1.apk' \
  --pattern 'iOS.Simulator.SauceLabs.Mobile.Sample.app.2.7.1.zip'

npx mobilewright doctor          # check both platforms

# Start the devices; the suite uses devices that are already running
emulator -avd Pixel_9_Pro
xcrun simctl boot "iPhone 14"

# One-time: stop Gboard's stylus sheet from swallowing taps on the emulator
adb shell settings put secure stylus_handwriting_enabled 0
```
</details>

<details>
<summary><b>All commands</b></summary>

| Command | What it does |
|---|---|
| `npm run test:android` / `npm run test:ios` | All tests on one platform |
| `npm run test:all` (or `npm test`) | Android, then iOS; keeps going if one fails, fails at the end if either did |
| `npm run test:smoke` | `@smoke` tests, Android then iOS |
| `npm run test:android -- tests/checkout` | One folder or file |
| `npm run record -- tests/checkout` | Both platforms at the same time, with video |
| `npm run report` | Build and open the Allure report |
| `npm run lint` · `npm run format` · `npm run typecheck` | Quality checks |

The scripts set `APP_ENV=qa` and `EXECUTION=local`; a plain `npx mobilewright test` stops and asks for them.
</details>

<details>
<summary><b>Common problems</b></summary>

| Problem | Fix |
|---|---|
| `no device matches criteria {...}` | Start the emulator or simulator first; name and OS version must match `config/devices/` |
| `APP_ENV is not set` | Run tests through an npm script |
| Android text lands in the wrong field, or a stylus sheet appears | Turn off stylus handwriting (see First-time setup) |
| The emulator vanishes from `adb devices` | It crashed, usually from low memory; close heavy apps and start it again |
| `no space left on device` | Free a few GB; the iOS automation agent and app installs need space |
| Taps miss on an iPhone 16 Pro simulator | Known issue (see **Problems solved** above); use the iPhone 14 |
</details>

## 🗺️ Roadmap

<img src="docs/media/roadmap.svg" alt="Roadmap: phases 0 and 1 done, phase 2 active with the checkout test done, phase 3 and later work waiting" width="100%">

- [x] **Phase 0** · Device checks on Android and iOS
- [x] **Phase 1** · Framework, login test on both platforms, Allure, lint, docs
- [x] **Phase 2** · Checkout test on both platforms *(cut short; the other tests move to Later)*
- [ ] **Phase 3** · Claude Code agents (Explorer, Planner, Generator, Healer) and a test-run skill
- [ ] **Later** · Sauce Labs cloud devices, CI, more tests (catalog, cart, validation, end-to-end)

## 🤖 Built with Claude Code

<img src="docs/media/built-with-claude-code.svg" alt="Explore, write, run, human review and merge; the work waits at review until a person approves it, then merges" width="100%">

Designed and built in pair with [Claude Code](https://claude.com/claude-code): it drove the devices through Mobilewright's MCP server to discover element IDs, wrote and ran the tests, and recorded every decision in [`SPEC.md`](SPEC.md). Test runs themselves never depend on AI; every change was reviewed before it reached `main`.

## 📄 License

[MIT](LICENSE) · Sample app by [Sauce Labs](https://github.com/saucelabs/sample-app-mobile)
