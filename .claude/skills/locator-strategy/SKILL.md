---
name: locator-strategy
description: Choose, check and score locators for Android and iOS. Use when adding or changing a locator, creating a screen, or when a test finds no element or the wrong one. For timing problems, use wait-strategy.
---

# Locator strategy

**Goal:** each locator finds exactly one element, the right one, on both platforms. Mobilewright uses the first match without warning, and old screens stay in the tree with the same IDs. On Android the tree order is not the stack order: after checkout, the Info screen comes before the Complete screen.

Locators live only in `src/screens/` and `src/components/`, built on `byId()` (`src/platform/by-id.ts`). APIs: installed Mobilewright 1.3.0 (`node_modules/@mobilewright/core/dist/locator.d.ts`).

## Steps

1. **Reuse.** Search `src/screens/` and `src/components/` first. Add nothing that already exists.
2. **Read the live screen on both devices.** `mobile_list_available_devices`, launch the app on each, drive to the screen, `mobile_list_elements_on_screen`. The ID is the **label** on Android and the **identifier** on iOS. Never guess an ID or copy it across platforms. MCP refs and coordinates never go into code.
3. **Choose**, first that works:
   1. `byId(id, container)`: the container is the screen's own element (`test-Cart Content`, `test-Login`).
   2. `byId(itemId, container).filter({ hasText })`, then `byId(childId, item)`. Content comes from `src/data/`.
   3. `container.getByRole(role, { name })`
   4. `container.getByText('exact text')`; for text with a changing part, an anchored regex on the fixed part (`/^Item total:/`).

   No coordinates. `nth()`, `first()`, `last()` only with a disable comment giving the reason.
4. **Prove**, on both platforms:
   - `await expect(locator).toHaveCount(1)` inside its container.
   - It belongs to the current screen: its container is the top screen's.
   - It still works after leaving the screen and coming back.
   - It does not depend on order, price or random data.
   - On Android, off-screen elements are not in the tree (count 0): scroll the screen first, through a flow.
5. **Score and report** (below). WEAK needs a reason, the user's approval, and the ID developers should add, recorded in SPEC.md.

**If a locator breaks, check for an app bug first.** Read the tree on both devices: a missing or renamed ID, or a screen that did not open, is a bug to report, not a locator to loosen.

## Score

| Score | Means |
|---|---|
| **STRONG** | A unique ID: `byId()` inside the container, one match on both platforms |
| **OK** | ID plus content (`filter({ hasText })`), or role plus name, one match on both |
| **WEAK** | Text only, or position (`nth`/`first`/`last`, or relying on the first of several matches) |

## Good (our code)

```ts
// checkout-info.screen.ts: STRONG. Scoped, so the Login/Products/Cart screens underneath cannot match.
this.content = byId('test-Checkout: Your Info');
this.firstNameInput = byId('test-First Name', this.content);
```

```ts
// product-card.ts: OK, then STRONG. Card found by name from src/data, button by ID inside it. No nth().
this.root = byId('test-Item', list).filter({ hasText: productName });
this.addToCartButton = byId('test-ADD TO CART', this.root);
```

## Bad (our code)

```ts
// header.ts: WEAK. Unscoped; Android has 2 to 5 test-Cart matches as screens stack (audit 2026-12-25).
// The comment's "first match is the one on top" is false on Android: tree order is not stack order.
this.cartButton = byId('test-Cart');
```

```ts
// login.screen.ts before 2026-12-25: not scoped, though test-Login exists on both platforms. On Android
// these fields stay in the tree after login. Fixed: byId('test-Username', this.content).
this.usernameInput = byId('test-Username');
```

```ts
// checkout-overview.screen.ts: WEAK. Text only: no ID exists. Ask for test-Item total.
this.itemTotal = this.content.getByText(/^Item total:/);
```

## Report

| Element | Android matches | iOS matches | Score | Notes |
|---|---|---|---|---|
| `CartScreen.checkoutButton` | 1 | 1 | STRONG | in `test-Cart Content` |
| `Header.cartButton` | 2–5 | 1 | WEAK | needs scoping or an ID; see SPEC.md |

Write "not checked" for a platform you did not read. It cannot score above WEAK.

**Stop for review:** show the report and any WEAK locator to the user before changing code. Do not commit.
