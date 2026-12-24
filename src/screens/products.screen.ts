import type { Locator } from 'mobilewright';
import type { ById } from '../platform/by-id';

/**
 * Products screen: the catalog shown after login.
 * Use `title` to tell this screen is showing; on Android the Login elements stay in the tree after login (SPEC §16).
 */
export class ProductsScreen {
  readonly title: Locator;

  constructor(byId: ById) {
    this.title = byId('test-PRODUCTS');
  }
}
