// Checkout customer builder (SPEC §10): fixed defaults, override only what a test is about.
import { fakerEN_US as faker } from '@faker-js/faker';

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

/**
 * A random, realistic US customer from Faker: first and last name and a 5-digit ZIP code.
 * Each call (and so each platform's run) gets its own customer. Attach it to the report (SPEC §10).
 */
export function randomCustomer(): Customer {
  return {
    firstName: faker.person.firstName(),
    lastName: faker.person.lastName(),
    postalCode: faker.location.zipCode('#####'),
  };
}
