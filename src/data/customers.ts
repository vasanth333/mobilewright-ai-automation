// Checkout customer builder (SPEC §10): fixed defaults, override only what a test is about.
import { randomUUID } from 'node:crypto';

export interface Customer {
  readonly firstName: string;
  readonly lastName: string;
  readonly postalCode: string;
}

const defaults: Customer = { firstName: 'Ada', lastName: 'Lovelace', postalCode: '10001' };

/** Builds a customer, e.g. customer({ postalCode: '' }) for a validation test. */
export function customer(overrides: Partial<Customer> = {}): Customer {
  return { ...defaults, ...overrides };
}

/** A customer with a random last name, so each order can be told apart. Attach it to the report (SPEC §10). */
export function uniqueCustomer(): Customer {
  return customer({ lastName: `Lovelace-${randomUUID().slice(0, 8)}` });
}
