import type { Database } from "@splidly/db";
import { betterAuth, type BetterAuthOptions, type User, type Session } from "better-auth";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createAuth } from "../src/auth";
import { createExampleGroup, ensureDemoData } from "../src/demo-data";
import type { Env } from "../src/env";
import { Logger } from "../src/logger";

vi.mock("better-auth", () => ({
  betterAuth: vi.fn(() => ({ handler: vi.fn(), api: {} })),
}));
vi.mock("better-auth/adapters/drizzle", () => ({ drizzleAdapter: vi.fn() }));
vi.mock("@better-auth/expo", () => ({ expo: vi.fn() }));
vi.mock("../src/demo-data", () => ({
  createExampleGroup: vi.fn(),
  ensureDemoData: vi.fn(),
}));

const logger = new Logger({ destination: { write() {} }, level: "fatal" });

async function hooks(environment: Env["NODE_ENV"]) {
  const db = {} as Database;
  await createAuth(db, {
    NODE_ENV: environment,
    API_PUBLIC_URL: "https://api.splidly.test",
    APP_PUBLIC_URL: "https://splidly.test",
    APP_SCHEME: "splidly",
    BETTER_AUTH_SECRET: "a-test-secret-with-at-least-32-characters",
    LOG_LEVEL: "fatal",
  } as Env, logger);
  const options = vi.mocked(betterAuth).mock.calls.at(-1)![0] as BetterAuthOptions;
  return { db, hooks: options.databaseHooks! };
}

describe("example groups at account creation", () => {
  beforeEach(() => vi.clearAllMocks());

  it.each(["development", "test", "production"] as const)(
    "creates an example group for a new account in %s",
    async (environment) => {
      const setup = await hooks(environment);
      await setup.hooks.user!.create!.after!({
        id: "new-user", email: "person@test.invalid", name: "Person",
      } as User, null);
      expect(createExampleGroup).toHaveBeenCalledExactlyOnceWith(setup.db, "new-user");
      expect(ensureDemoData).not.toHaveBeenCalled();
    },
  );

  it.each(["development", "production"] as const)(
    "does not recreate sample data on later sign-ins in %s",
    async (environment) => {
      const setup = await hooks(environment);
      const limit = vi.fn(async () => [{ email: "person@test.invalid" }]);
      Object.assign(setup.db, {
        select: () => ({ from: () => ({ where: () => ({ limit }) }) }),
      });
      for (let count = 0; count < 2; count++) {
        await setup.hooks.session!.create!.after!({ userId: "existing-user" } as Session, null);
      }
      expect(createExampleGroup).not.toHaveBeenCalled();
      expect(ensureDemoData).not.toHaveBeenCalled();
    },
  );

  it("preserves the development demo profile and its session fixture", async () => {
    const setup = await hooks("development");
    const values = vi.fn(() => ({ onConflictDoNothing: async () => {} }));
    Object.assign(setup.db, {
      insert: () => ({ values }),
      select: () => ({ from: () => ({ where: () => ({
        limit: async () => [{ email: "demo@local.splidly.invalid" }],
      }) }) }),
    });
    await setup.hooks.user!.create!.after!({
      id: "demo-user", email: "demo@local.splidly.invalid",
    } as User, null);
    expect(values).toHaveBeenCalledWith(expect.objectContaining({
      userId: "demo-user", displayName: "Demo User", onboardedAt: expect.any(Date),
    }));
    expect(createExampleGroup).not.toHaveBeenCalled();
    await setup.hooks.session!.create!.after!({ userId: "demo-user" } as Session, null);
    expect(ensureDemoData).toHaveBeenCalledExactlyOnceWith(setup.db, "demo-user");
  });
});
