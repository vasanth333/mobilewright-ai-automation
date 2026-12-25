---
name: locators-and-waits
description: How to pick a locator and how to wait in this project's Mobilewright screens, components and flows. Use when writing or fixing a screen, component or flow, adding an element ID, finding IDs with MCP, fixing a flaky or "element not found" test, or when tempted to add a sleep or a wait helper.
---

# Locators and waits

Rules for finding elements and waiting for them, for both Android and iOS. They apply to `src/screens/`, `src/components/` and `src/flows/`. Tests never hold locators (CLAUDE.md, layer rules).

Checked against Mobilewright 1.3.0 (`node_modules/@mobilewright/core/dist/locator.d.ts`, `expect.d.ts`). Re-check there before using any other API; never assume a Playwright API works the same.

## 1. Pick a locator, in this order

1. **`byId('test-...')`** from `src/platform/by-id.ts`. It hides the platform difference (Android label, iOS identifier). Never call `getByLabel` / `getByTestId` for an ID yourself.
2. **Role and name**: `getByRole(role, { name })`, when the element has no ID.
3. **Text**: `getByText('...')` or a regex, scoped to the screen container. Use it for content with no ID, e.g. `this.content.getByText(/^Item total:/)`. Prefer a regex anchored at the start over a full string with prices or names in it.

Never:
- Coordinates, MCP refs (`mobile_list_elements_on_screen` refs), or screen positions in code.
- `nth()`, `first()`, `last()` to pick between repeated items. Filter by content instead (section 3). The one allowed exception is documented in `src/components/header.ts`: the stacked headers, where the first match is the one on top.

## 2. Always search inside the screen's own container

The app keeps earlier screens in the tree with the same IDs (Login under Products under Cart under Checkout, SPEC §16). Mobilewright is not strict: with several matches it uses the **first**, which may be on a hidden screen.

So every screen has a container and searches inside it:

```ts
constructor(byId: ById) {
  this.content = byId('test-Checkout: Your Info');
  this.firstNameInput = byId('test-First Name', this.content);
  this.continueButton = byId('test-CONTINUE', this.content);
}
```

To tell a screen is showing, wait for an element that **belongs only to that screen** and is visible. On Android the Login fields stay in the tree after login, so "Login is showing" must not rely on `test-Username` existing (see `login.screen.ts`).

## 3. Repeated items: find the item first, then the element inside it

All product cards share `test-Item` and `test-ADD TO CART`. Find the card by its content, then the button inside it:

```ts
this.root = byId('test-Item', list).filter({ hasText: productName });
this.addToCartButton = byId('test-ADD TO CART', this.root);
```

`filter()` takes `hasText`, `hasNotText`, `has` and `hasNot`. Product names come from `src/data/products.ts`, never typed into the screen.

## 4. Finding an ID with MCP

1. `mobile_list_available_devices`, then `mobile_launch_app` and drive to the screen.
2. `mobile_list_elements_on_screen` and look for `test-...`: Android shows it as the **label**, iOS as the **identifier**. Check **both** platforms; an ID on one only cannot go in `byId()`.
3. Note which container the element sits in, for section 2.
4. Write the ID into the screen class. The MCP ref and coordinates stay out of the code.

If an element has no `test-` ID on one platform, fall back to role or text and write a one-line comment saying so (like `thankYouMessage` in `checkout-complete.screen.ts`).

## 5. How to wait

Mobilewright already waits. Know what each call does before adding anything:

| Call | Waits? |
|---|---|
| `tap()`, `fill()`, `doubleTap()`, `longPress()` | Yes: until the element is visible, enabled and its position is stable (`actionTimeout` 10 s, D19) |
| `expect(locator).toBeVisible()`, `toBeHidden()`, `toBeFocused()`, `toHaveText()`, ... | Yes: retries until it passes (`expect` 10 s) |
| `locator.waitFor({ state })` | Yes: `visible`, `hidden`, `enabled`, `disabled` |
| `expect.poll(() => value).toBe(...)` | Yes: retries a value that is not a locator |
| `isVisible()`, `exists()`, `isFocused()`, `isEnabled()` | **No.** They read the state once. Never use them to wait or to branch on a screen that is still changing |

### The patterns this project uses

**Screen changes**: the screen class waits for its own container; the flow calls it after the tap that opens the screen.

```ts
async waitUntilShown(): Promise<void> {
  await this.content.waitFor({ state: 'visible' });
}
// in the flow
await this.cartScreen.checkoutButton.tap();
await this.infoScreen.waitUntilShown();
```

**Text fields**: tap, wait for focus, then fill. `fill()` types right after its tap; under load focus moves later and text lands in the previous field (SPEC §16).

```ts
await this.infoScreen.firstNameInput.tap();
await expect(this.infoScreen.firstNameInput).toBeFocused();
await this.infoScreen.firstNameInput.fill(customer.firstName);
```

Passwords: `fill(value, { mask: true })`.

**Keyboard covering a button**: press Return on the last field (`screen.pressButton('ENTER')`). Not `keyboard.hide()`: it takes about 18 s on iOS (SPEC §16).

**Item in a long list**: `await card.root.scrollIntoViewIfNeeded()` before tapping. It swipes up to 10 times (`maxSwipes`).

**Something disappears** (spinner, sheet): `await locator.waitFor({ state: 'hidden' })` in the flow, or `await expect(locator).toBeHidden()` in the test.

**Waiting vs asserting**: in flows, waiting is fine (`waitFor`, or `expect(...).toBeFocused()` used as a wait, with a comment saying so). Checks of the result belong in tests (`await expect(...).toBeVisible()`).

### Never

- `setTimeout`, `sleep`, `waitForTimeout` or any fixed pause.
- A `smartWait()`, `safeTap()` or retry wrapper around tap, fill or expect. Mobilewright already waits; a wrapper hides the real failure.
- Raising a timeout to make a test pass. Find what it is really waiting for.
- `try { ... } catch {}` around a tap or assertion, or weakening an assertion.

## 6. Fixing a flaky or failing locator

Work through these in order and stop at the first that explains it:

1. **Wrong screen matched?** The ID also exists on an earlier screen. Scope it with `byId(id, this.content)` (section 2).
2. **Screen not shown yet?** The flow taps before the new screen is up. Add the screen's `waitUntilShown()` after the tap that opens it.
3. **Text in the wrong field?** Add tap, `toBeFocused()`, fill (section 5).
4. **Element off screen or under the keyboard?** `scrollIntoViewIfNeeded()`, or press Return on the last field.
5. **ID different on one platform?** Re-read the tree on both platforms with MCP (section 4).
6. **Device problem, not code?** Stylus sheet on Android, keyboard tip on iOS, heavy load: see SPEC §16. Fix the device setup, not the code.

If none of these explains it, mark the test `@quarantine` with a reason. Never hide it.

## Checklist before you finish

- [ ] Every element uses `byId()`, then role, then text; no coordinates, refs or `nth()`.
- [ ] Every element on a screen is scoped to that screen's container.
- [ ] Repeated items are filtered by content from `src/data/`.
- [ ] Each screen change is followed by `waitUntilShown()`; each `fill()` follows tap and `toBeFocused()`.
- [ ] No sleeps, wrappers, raised timeouts or `isVisible()` used as a wait.
- [ ] `npm run lint` and `npm run typecheck` pass.
