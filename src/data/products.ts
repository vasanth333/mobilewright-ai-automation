// Products and their prices as the app shows them (SPEC §10).

export interface Product {
  readonly name: string;
  /** Price as displayed, e.g. "$29.99". */
  readonly price: string;
}

export const products = {
  backpack: { name: 'Sauce Labs Backpack', price: '$29.99' },
} as const satisfies Record<string, Product>;
