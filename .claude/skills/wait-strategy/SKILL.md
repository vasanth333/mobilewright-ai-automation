---
name: wait-strategy
description: Choose the right wait for launch, screen changes, typing, lists, text and background state. Use when a step depends on timing, or a test is flaky, slow or times out. For wrong or duplicate elements, use locator-strategy.
---

# Wait strategy

**Goal:** wait for what the user sees, never for time to pass.

APIs: installed Mobilewright 1.3.0 (`locator.d.ts`, `expect.d.ts` in `node_modules/@mobilewright/core/dist/`). Default timeouts live in `mobilewright.config.ts` (D19: actions and `expect` 10 s, launch 30 s).

## Who waits

- **Screens** know when they are ready: a `waitUntilShown()` that waits for their own container.
- **Flows** wait between screens: after the tap that opens a screen, call its `waitUntilShown()`.
- **Tests** only assert (`await expect(...)`).

## Pick the wait

| Situation | Wait |
|---|---|
| Tap or fill | None extra: they wait for visible, enabled and stable |
| App launch or new screen | Its own container is visible: `waitUntilShown()` |
| Typing | `tap()`, `await expect(field).toBeFocused()`, `fill()` (`{ mask: true }` for passwords) |
| Text or badge | `toHaveText()` |
| List | `toHaveCount()` |
| Something disappears | `toBeHidden()` on that element |
| Off screen | `scrollIntoViewIfNeeded()`; on Android it is not in the tree until then |
| Outside the screen (orientation, a device value) | `expect.poll(() => value, 'what we wait for').toBe(...)` |

## Never

- `setTimeout`, `sleep` (Mobilewright core exports one), `waitForTimeout`.
- `isVisible()`, `exists()` or `count()` to make a decision: they read once and never wait.
- A retry, or a higher global timeout, to fix one test. A longer timeout on one step needs a measured reason in a comment.

## Traps

- **Check that the new screen is visible, not that the old one is hidden.** On Android old screens stay in the tree, so "old is hidden" proves nothing.
- **An earlier screen never left the tree on Android.** `test-PRODUCTS` is there under every later screen, so waiting for it after coming back passes at once. Wait for something that changes on return.
- **Press Return instead of `keyboard.hide()` on iOS.** `hide()` takes about 18 s there (SPEC §16).

## Flaky step

1. **Find the cause with evidence:** trace, video, the device tree at failure. Name the signal that was missing.
2. **Smallest fix:** add the one missing wait from the table. No sleeps, no global changes.
3. **Prove it:** `npm run run:android -- <spec> --repeat-each=10 --retries=0`, the same with `run:ios`. `--retries=0`, or the local retry (D11) hides the flake.

## Good (our code)

```ts
// checkout.flow.ts: the flow waits between screens on the new screen's container.
await this.cartScreen.checkoutButton.tap();
await this.infoScreen.waitUntilShown();
```

```ts
// login.flow.ts: tap, wait for focus, then fill; under load the text landed in the previous field (SPEC §16).
await this.loginScreen.passwordInput.tap();
await expect(this.loginScreen.passwordInput).toBeFocused();
await this.loginScreen.passwordInput.fill(user.password, { mask: true });
```

## Bad (our code)

```ts
// checkout.flow.ts finish() before 2026-12-25: left the overview without waiting for the next screen.
await this.overviewScreen.finishButton.tap(); // fixed: then await this.completeScreen.waitUntilShown();
```

```ts
// checkout-complete.screen.ts before 2026-12-25: no waitUntilShown(), so no flow could wait for it. Fixed.
export class CheckoutCompleteScreen { readonly content: Locator; readonly thankYouMessage: Locator; ... }
```

```ts
// products.screen.ts: waits on test-PRODUCTS, which on Android stays in the tree under later
// screens. Fine right after login; it cannot prove a return to Products.
await this.title.waitFor({ state: 'visible' });
```

## Report

| Step | Signal | Wait used | Time before | Time after | Passes |
|---|---|---|---|---|---|
| `CheckoutFlow.finish` (example) | Complete screen shown | `completeScreen.waitUntilShown()` | 2.1 s | 2.3 s | 10/10 Android, 10/10 iOS |

Times come from the report's step durations. **Stop for review:** show the report before changing code. Do not commit.
