import type { Locator } from 'mobilewright';
import type { ById } from '../platform/by-id';

/** One product in the Products list. All cards share the same IDs, so the card is found by product name. */
export class ProductCard {
  readonly root: Locator;
  readonly addToCartButton: Locator;

  constructor(byId: ById, list: Locator, productName: string) {
    this.root = byId('test-Item', list).filter({ hasText: productName });
    this.addToCartButton = byId('test-ADD TO CART', this.root);
  }
}
