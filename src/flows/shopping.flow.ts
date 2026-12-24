// test.step comes from @playwright/test: @mobilewright/test is imported only in src/fixtures (SPEC D21).
import { test } from '@playwright/test';
import type { Header } from '../components/header';
import type { Product } from '../data/products';
import type { CartScreen } from '../screens/cart.screen';
import type { ProductsScreen } from '../screens/products.screen';

export class ShoppingFlow {
  constructor(
    private readonly productsScreen: ProductsScreen,
    private readonly header: Header,
    private readonly cartScreen: CartScreen,
  ) {}

  /** Adds the product to the cart from the Products screen. */
  async addToCart(product: Product): Promise<void> {
    await test.step(`Add ${product.name} to the cart`, async () => {
      const card = this.productsScreen.productCard(product.name);
      await card.root.scrollIntoViewIfNeeded();
      await card.addToCartButton.tap();
    });
  }

  /** Opens the cart from the header. */
  async openCart(): Promise<void> {
    await test.step('Open the cart', async () => {
      await this.header.cartButton.tap();
      await this.cartScreen.waitUntilShown();
    });
  }
}
