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

<img src="docs/media/checkout-side-by-side.gif" alt="The checkout test placing an order on Android and iOS at the same time" width="640">

<sub>The same checkout test placing a real order on an Android emulator (left) and an iOS Simulator (right) <b>at the same time</b>, each with its own random customer. <a href="docs/media/checkout-side-by-side.mp4">Watch in full resolution</a>.</sub>

</div>

---

## ✨ Highlights

| | |
|---|---|
| 🔁 **Write once, run on both** | Every test runs unchanged on Android and iOS. One small function is the only code that knows the platforms differ. |
| 🧱 **Layered design** | Tests → flows → screens and components → `byId()` → Mobilewright. Each layer only calls the one below it. |
| 📖 **Tests that read like specs** | Given / When / Then, with requirement ID, feature, severity and tags in one `details()` call. |
| ⚡ **Parallel platforms** | Android and iOS run side by side, each with its own device server and results. |
| 🎲 **Realistic data** | Every order gets a fresh customer from [Faker](https://fakerjs.dev), attached to the report. |
| 📊 **Evidence on every run** | Allure report with steps and environment; screenshot, view tree and video on failure; one-command side-by-side recordings. |
| 🛡️ **Guard rails** | Strict TypeScript, ESLint rules that catch a missing `await`, `test.only` and wrong imports, Prettier, exact versions. |

## 🚀 Quick start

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

<details>
<summary><b>iOS taps landed in the wrong place</b> → measured it, changed the device, drafted an upstream bug</summary>

On the iPhone 16 Pro simulator (402×874 pt), the screen tree reported every element about 12 pt right and 26–30 pt lower than where it was drawn, so taps missed the text fields. The app lays itself out for 390×844, so the suite runs on the iPhone 14, whose screen is exactly that size; positions then match the screen. No offset hack in code. A bug report for mobilecli was drafted with the measurements.
</details>

<details>
<summary><b>Old screens never leave the tree</b> → every screen searches inside its own container</summary>

The app keeps earlier screens in the view tree (Login under Products under Cart under Checkout) with the same IDs, and Mobilewright uses the first match. `byId(id, within)` scopes each lookup to the current screen's container, and each screen waits for its own container before use. Product cards are found by name, then their button.
</details>

<details>
<summary><b>On a busy machine, text went into the wrong field</b> → wait for focus before typing</summary>

`fill()` taps and types at once. Under heavy load, focus moved after typing started, so the password landed in the username field. Flows now tap, wait for `toBeFocused()`, then fill: no sleeps, as Mobilewright's own docs advise.
</details>

<details>
<summary><b>Running both platforms at once killed one of them</b> → one device server per platform</summary>

Both runs shared one mobilecli server; whichever finished first shut it down, and the other failed with `WebSocket connection closed`. Each platform now gets its own port and its own results and output folders.
</details>

<details>
<summary><b>Smaller ones</b></summary>

- Gboard's "Try out your stylus" sheet swallowed taps on the emulator → turned off with one `adb` setting, not with code.
- `keyboard.hide()` took ~18 s on iOS → the last field's Return key closes the keyboard on both platforms (checkout went from 38 s to 19 s on iOS).
- typescript-eslint did not support TypeScript 7 → pinned TypeScript 6.0 so the missing-`await` rule works.
</details>

## 📊 Reports

```bash
npm run report                 # Allure report for both platforms
npx mobilewright show-report   # HTML report of the latest run
```

<img src="docs/media/allure-report.png" alt="Allure report with tests from both platforms and the run's environment" width="820">

Each test shows its requirement ID, feature, severity, tags and steps (passwords masked). The environment lists `APP_ENV`, `EXECUTION`, the app version and both devices. A failing test also gets a screenshot, the view tree and a video. JUnit XML goes to `results/<platform>/junit.xml`.

## 🎬 Recording a run

```bash
npm run record -- tests/checkout
```

Runs the tests on both platforms at the same time with video, then keeps only that run in `recordings/<spec>/`: `android.mp4`, `ios.mp4`, a labeled `side-by-side.mp4` (the video at the top of this page) and a `preview.png`. Needs ffmpeg and Xcode's `swift`.

## 🛠️ Setup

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

- [x] **Phase 0** · Device checks on Android and iOS
- [x] **Phase 1** · Framework, login test on both platforms, Allure, lint, docs
- [ ] **Phase 2** · ~30 tests: catalog, cart, checkout, validation, end-to-end *(checkout done)*
- [ ] **Phase 3** · Claude Code agents (Explorer, Planner, Generator, Healer) and a test-run skill
- [ ] **Later** · Sauce Labs cloud devices, CI

## 🤖 Built with Claude Code

Designed and built in pair with [Claude Code](https://claude.com/claude-code): it drove the devices through Mobilewright's MCP server to discover element IDs, wrote and ran the tests, and recorded every decision in [`SPEC.md`](SPEC.md). Test runs themselves never depend on AI; every change was reviewed before it reached `main`.

## 📄 License

[MIT](LICENSE) · Sample app by [Sauce Labs](https://github.com/saucelabs/sample-app-mobile)
