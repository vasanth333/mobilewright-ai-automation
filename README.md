# Mobilewright AI Automation

One cross-platform mobile test suite, written once in TypeScript with [Mobilewright](https://mobilewright.dev), that runs unchanged on **Android** and **iOS** against the [Sauce Labs sample app](https://github.com/saucelabs/sample-app-mobile) 2.7.1. Built with Claude Code.

![The checkout test placing an order on Android and iOS at the same time](docs/media/checkout-side-by-side.gif)

*The checkout test placing an order on an Android emulator (left) and an iOS Simulator (right) at the same time, each with its own random customer. [Watch the full-resolution MP4](docs/media/checkout-side-by-side.mp4).*

## What it shows

- **One test, two platforms.** Tests contain no locators and no platform checks; one small function is the only code that knows Android and iOS differ.
- **A layered design:** tests → flows → screens and components → `byId()` → Mobilewright.
- **Readable tests:** each test reads as Given / When / Then, with its requirement ID, feature, severity and tags in one `details()` call.
- **Realistic test data:** customers come from [Faker](https://fakerjs.dev); users and products are typed data.
- **Reports:** Allure (main), HTML and JUnit, with screenshot, view tree and video on failure.
- **Quality gates:** strict TypeScript, ESLint (catches missing `await`, `test.only` and wrong imports) and Prettier.

## Architecture

```mermaid
flowchart TD
    T["tests/<br/>auth, checkout<br/><i>Given / When / Then, assertions</i>"]
    F["src/flows/<br/>LoginFlow, ShoppingFlow, CheckoutFlow<br/><i>multi-step journeys in test.step</i>"]
    S["src/screens/ + src/components/<br/>LoginScreen, CartScreen, ProductCard, ...<br/><i>locators and screen waits</i>"]
    B["src/platform/by-id.ts<br/><b>byId()</b><br/><i>Android: getByLabel · iOS: getByTestId</i>"]
    M["Mobilewright<br/><i>mobilecli → Android emulator / iOS Simulator</i>"]
    X["src/fixtures/<br/><i>builds screens, flows, users, loggedIn, newCustomer</i>"]
    D["src/data/ + config/<br/><i>users, products, Faker customers, devices, env</i>"]

    T --> F --> S --> B --> M
    X -. provides .-> T
    D -. used by .-> X
```

Each layer only calls the layer below it. A test looks like this:

```ts
test('standard user places an order for one product', details({ id: 'CHK-01', feature: 'Checkout', severity: 'critical', tags: ['@smoke'], description: '...' }),
  async ({ loggedIn, shoppingFlow, checkoutFlow, checkoutOverviewScreen, checkoutCompleteScreen, products, newCustomer }) => {
    // Given the Backpack is in the cart
    await shoppingFlow.addToCart(products.backpack);
    await shoppingFlow.openCart();

    // When a new customer enters valid details
    await checkoutFlow.enterCustomerDetails(newCustomer);

    // Then the overview shows the Backpack's price as the item total
    await expect(checkoutOverviewScreen.itemTotal).toHaveText(`Item total: ${products.backpack.price}`);
    ...
});
```

| Folder | Contents |
|---|---|
| `config/` | `APP_ENV` / `EXECUTION` checks, app files, one device file per platform |
| `src/platform/` | `byId()`: the only platform switch |
| `src/screens/`, `src/components/` | One class per screen for both platforms; header and product card |
| `src/flows/` | Login, shopping and checkout journeys |
| `src/fixtures/` | `test`, `expect` and `details()` for tests |
| `src/data/` | Users, products, customers |
| `tests/` | `auth/`, `checkout/` |
| `scripts/` | Run both platforms, make recordings |

The full design, decisions and their reasons are in [`SPEC.md`](SPEC.md).

## Requirements

- A Mac with Apple silicon
- Node.js 22.18 or newer, with npm
- Xcode with an **iPhone 14** simulator on **iOS 18.2**
- Android SDK with an emulator (AVD) named **`Pixel_9_Pro`** on Android 16
- [GitHub CLI](https://cli.github.com) (`gh`) to download the app
- For recordings only: [ffmpeg](https://ffmpeg.org)

## Setup

```bash
npm install

# Download the app files into apps/ (git-ignored)
gh release download 2.7.1 --repo saucelabs/sample-app-mobile --dir apps \
  --pattern 'Android.SauceLabs.Mobile.Sample.app.2.7.1.apk' \
  --pattern 'iOS.Simulator.SauceLabs.Mobile.Sample.app.2.7.1.zip'

# Check that Mobilewright can see both platforms
npx mobilewright doctor
```

Start the devices before a test run; the suite uses devices that are already running and stops with a clear error if none matches.

```bash
emulator -avd Pixel_9_Pro          # Android emulator
xcrun simctl boot "iPhone 14"      # iOS Simulator (runs without a window)
```

**One-time emulator setting.** Gboard's "Try out your stylus" sheet swallows taps on the emulator; turn stylus handwriting off once:

```bash
adb shell settings put secure stylus_handwriting_enabled 0
```

## Running tests

| Command | What it does |
|---|---|
| `npm run test:android` | All tests on Android |
| `npm run test:ios` | All tests on iOS |
| `npm run test:all` (or `npm test`) | Android, then iOS; keeps going if one fails, fails at the end if either did |
| `npm run test:smoke` | `@smoke` tests, Android then iOS |
| `npm run test:android -- tests/checkout` | One folder or file on one platform |
| `npm run record -- tests/checkout` | Both platforms **at the same time** with video, then saves the videos (see below) |
| `npm run lint` · `npm run format` · `npm run typecheck` | Quality checks |

The scripts set `APP_ENV=qa` and `EXECUTION=local`; a plain `npx mobilewright test` stops with an error asking for them. Each platform writes its own results, so both can run at once.

## Reports

```bash
npm run report                 # build and open the Allure report for both platforms
npx mobilewright show-report   # open the HTML report of the latest run
```

![Allure report with tests from both platforms and the run's environment](docs/media/allure-report.png)

The report shows each test's requirement ID, feature, severity, tags and steps, and the environment (`APP_ENV`, `EXECUTION`, app version and both devices). A failing test gets a screenshot, the view tree and a video. JUnit XML is written to `results/<platform>/junit.xml`.

## Recording a run

```bash
npm run record -- tests/checkout
```

Runs the tests on Android and iOS at the same time with video on, then replaces `recordings/` with only that run: `recordings/<spec>/android.mp4`, `ios.mp4`, a labeled `side-by-side.mp4` and a `preview.png`. `npm run recordings` rebuilds them from the last run without running tests. Needs ffmpeg and Xcode's `swift` (for the labels).

## Common problems

| Problem | Fix |
|---|---|
| `no device matches criteria {...}` | Start the emulator or the simulator first (see Setup); the name and OS version must match `config/devices/` |
| `APP_ENV is not set` | Run tests through an npm script, not plain `npx mobilewright test` |
| On Android, text lands in the wrong field or a stylus sheet appears | Turn off stylus handwriting (see Setup) |
| The emulator disappears from `adb devices` | It crashed, usually from low memory; close heavy apps and start it again |
| `no space left on device` | Free a few GB; the iOS automation agent and app installs need space |
| Taps miss on an iPhone 16 Pro simulator | Known issue: element positions are reported offset on that screen size. Use the iPhone 14 (see `SPEC.md` §16) |

## Status

| Phase | Status |
|---|---|
| 0 · Device checks | Done |
| 1 · Framework, login test on both platforms, reports, lint, README | Done |
| 2 · About 30 tests (catalog, cart, checkout, validation, end-to-end, ...) | Started: checkout test done |
| 3 · Claude Code agents and skills | Planned |
| Later · Sauce Labs cloud devices, CI | Not scheduled |

## License

[MIT](LICENSE)
