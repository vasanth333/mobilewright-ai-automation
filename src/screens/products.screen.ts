import type { Locator } from 'mobilewright';
import { ProductCard } from '../components/product-card';
import type { ById } from '../platform/by-id';

/**
 * Products screen: the catalog shown after login.
 * Use `title` to tell this screen is showing; on Android the Login elements stay in the tree after login (SPEC §16).
 * `title` also stays in the tree under later screens, so only rely on it right after login.
 */
export class ProductsScreen {
  readonly title: Locator;

  constructor(private readonly byId: ById) {
    this.title = byId('test-PRODUCTS');
  }

  /** Waits until the Products screen is showing after login. */
  async waitUntilShown(): Promise<void> {
    await this.title.waitFor({ state: 'visible' });
  }

  /** Returns the card for the named product. */
  productCard(productName: string): ProductCard {
    return new ProductCard(this.byId, this.title, productName);
  }
}
