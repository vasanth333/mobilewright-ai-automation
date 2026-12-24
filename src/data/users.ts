// Sample app users by role, qa environment (SPEC §10, D28).
// `secret_sauce` is the app's public demo password, not a real secret, so it stays in code.
// Only qa exists today; when a second APP_ENV arrives, key these users on `appEnv` from config/env.ts.

export type UserRole = 'standard' | 'lockedOut' | 'problem';

export interface User {
  readonly username: string;
  readonly password: string;
}

const PUBLIC_DEMO_PASSWORD = 'secret_sauce';

export const users: Readonly<Record<UserRole, User>> = {
  standard: { username: 'standard_user', password: PUBLIC_DEMO_PASSWORD },
  lockedOut: { username: 'locked_out_user', password: PUBLIC_DEMO_PASSWORD },
  problem: { username: 'problem_user', password: PUBLIC_DEMO_PASSWORD },
};
