import { fileURLToPath } from "node:url";
import { randomUUID } from "node:crypto";
import { createDatabase, eq, groupMembers, groups, expenses, profiles, users, invites, sql, placeholderMerges, financialRevisions } from "@splidly/db";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { placeholderMergesRouter } from "../src/routers/placeholder-merges";
import { groupsRouter } from "../src/routers/groups";
import { expensesRouter } from "../src/routers/expenses";
import { settlementsRouter } from "../src/routers/settlements";
import { hashInviteToken, invitesRouter } from "../src/routers/invites";
import { groupWriteProcedure } from "../src/domain/group-write";
import { router, type TrpcContext } from "../src/trpc";

// Use a dedicated database, never DATABASE_URL or a developer's application data.
const url = process.env.TEST_DATABASE_URL;
describe.skipIf(!url)("serialized group mutations in PostgreSQL", () => {
  const { db, pool } = createDatabase(url ?? "postgresql://unused");
  const logger = { child: () => logger, debug() {}, info() {}, warn() {}, error() {} };
  const context = (userId: string) => ({ db, logger, session: { user: { id: userId } } }) as unknown as TrpcContext;

  beforeAll(async () => {
    await migrate(db, { migrationsFolder: fileURLToPath(new URL("../../../packages/db/drizzle", import.meta.url)) });
  }, 60_000);
  afterAll(() => pool.end());

  async function seed() {
    const alice = randomUUID();
    const bob = randomUUID();
    const groupId = randomUUID();
    await db.insert(users).values([alice, bob].map(id => ({ id, name: id, email: `${id}@test.invalid` })));
    await db.insert(profiles).values([alice, bob].map(userId => ({ userId, displayName: userId, homeCurrency: "EUR", notificationsEnabled: false })));
    await db.insert(groups).values({ id: groupId, name: "Concurrency test", createdBy: alice, currency: "EUR" });
    await db.insert(groupMembers).values([alice, bob].map(userId => ({ groupId, userId })));
    return { alice, bob, groupId };
  }

  async function queuedRace(groupId: string, first: () => Promise<unknown>, second: () => Promise<unknown>) {
    const blocker = await pool.connect();
    const jobs: Promise<unknown>[] = [];
    async function waitForWaiters(count: number) {
      const deadline = Date.now() + 5_000;
      while (Date.now() < deadline) {
        const result = await pool.query("select count(*)::int as count from pg_locks where locktype = 'advisory' and not granted and database = (select oid from pg_database where datname = current_database())");
        if (result.rows[0].count >= count) return;
        await new Promise(resolve => setTimeout(resolve, 10));
      }
      throw new Error(`Expected ${count} group operations waiting for the lock`);
    }
    try {
      await blocker.query("begin");
      await blocker.query("select pg_advisory_xact_lock(hashtextextended($1, 0))", [`splidly:group:${groupId}`]);
      jobs.push(first());
      void jobs[0]!.catch(() => {});
      await waitForWaiters(1);
      jobs.push(second());
      void jobs[1]!.catch(() => {});
      await waitForWaiters(2);
    } finally {
      await blocker.query("rollback");
      blocker.release();
    }
    return Promise.allSettled(jobs);
  }

  const expense = (groupId: string, alice: string, bob: string) => ({
    context: { type: "group" as const, groupId }, clientMutationId: randomUUID(),
    description: "Shared dinner", payerId: alice, amount: { currency: "EUR" as const, minor: "10000" },
    occurredAt: new Date().toISOString(), split: { mode: "equal" as const, participantIds: [alice, bob] },
  });

  it("supports group placeholders through expenses, settlement, removal, and correction", async () => {
    const { alice, bob, groupId } = await seed();
    const aliceGroups = groupsRouter.createCaller(context(alice));
    const bobGroups = groupsRouter.createCaller(context(bob));
    const expensesCaller = expensesRouter.createCaller(context(alice));
    const settlementsCaller = settlementsRouter.createCaller(context(alice));

    const createInput = { groupId, clientMutationId: randomUUID(), displayName: "  Charlie  " };
    const placeholder = await aliceGroups.createPlaceholder(createInput);
    await expect(aliceGroups.createPlaceholder(createInput)).resolves.toEqual(placeholder);
    const { userId } = placeholder;
    expect(await db.select().from(users).where(eq(users.id, userId))).toEqual([]);
    await expect(aliceGroups.detail({ groupId })).resolves.toMatchObject({
      members: expect.arrayContaining([expect.objectContaining({
        userId, displayName: "Charlie", homeCurrency: "EUR", isPlaceholder: true,
      })]),
    });
    await expect(bobGroups.renamePlaceholder({ groupId, userId: alice, displayName: "Wrong account" }))
      .rejects.toMatchObject({ code: "NOT_FOUND" });
    await bobGroups.renamePlaceholder({ groupId, userId, displayName: "Charles" });

    const record = await expensesCaller.create(expense(groupId, userId, bob));
    expect(record.createdBy).toBe(alice);
    await expect(expensesCaller.detail({ expenseId: record.id })).resolves.toMatchObject({
      payer: { displayName: "Charles" },
      splits: expect.arrayContaining([expect.objectContaining({ userId, displayName: "Charles" })]),
    });
    await expect(aliceGroups.balances({ groupId })).resolves.toMatchObject({
      members: expect.arrayContaining([expect.objectContaining({ userId, lent: { currency: "EUR", minor: "5000" } })]),
    });
    await expect(aliceGroups.removeMember({ groupId, userId }))
      .rejects.toMatchObject({ code: "PRECONDITION_FAILED" });

    await expect(aliceGroups.statistics({ groupId })).resolves.toMatchObject({
      members: expect.arrayContaining([expect.objectContaining({
        userId, displayName: "Charles", paid: { currency: "EUR", minor: "10000" },
      })]),
    });

    const payment = await settlementsCaller.create({
      context: { type: "group", groupId }, clientMutationId: randomUUID(),
      fromUserId: bob, toUserId: userId, amount: { currency: "EUR", minor: "5000" },
      canonicalCurrency: "EUR", occurredAt: new Date().toISOString(),
    });
    await aliceGroups.removeMember({ groupId, userId });
    const removed = await aliceGroups.detail({ groupId });
    expect(removed.members.some((member) => member.userId === userId)).toBe(false);
    await expect(settlementsCaller.detail({ settlementId: payment.id })).resolves.toMatchObject({
      to: { displayName: "Charles" },
    });
    await expect(aliceGroups.renamePlaceholder({ groupId, userId, displayName: "Removed" }))
      .rejects.toMatchObject({ code: "NOT_FOUND" });

    await settlementsCaller.remove({ settlementId: payment.id, expectedVersion: 1 });
    await expect(aliceGroups.balances({ groupId })).resolves.toMatchObject({
      members: expect.arrayContaining([expect.objectContaining({ userId, lent: { currency: "EUR", minor: "5000" } })]),
    });
    await expensesCaller.remove({ expenseId: record.id, expectedVersion: 1 });
    await expect(aliceGroups.delete({ groupId, expectedVersion: 1 })).resolves.toEqual({ deleted: true });
  });

  it("keeps a placeholder scoped to its group and requires a real member to remain", async () => {
    const { alice, bob, groupId } = await seed();
    const other = await seed();
    const caller = groupsRouter.createCaller(context(alice));
    const otherCaller = groupsRouter.createCaller(context(other.alice));
    const input = { groupId, clientMutationId: randomUUID(), displayName: "Guest" };
    await expect(otherCaller.createPlaceholder(input)).rejects.toMatchObject({ code: "FORBIDDEN" });
    const { userId } = await caller.createPlaceholder(input);
    await expect(otherCaller.renamePlaceholder({ groupId: other.groupId, userId, displayName: "Wrong group" }))
      .rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(expensesRouter.createCaller(context(other.alice)).create(expense(other.groupId, other.alice, userId)))
      .rejects.toMatchObject({ code: "BAD_REQUEST" });
    await caller.removeMember({ groupId, userId: bob });
    await expect(caller.leave({ groupId })).rejects.toMatchObject({ code: "PRECONDITION_FAILED" });
  });

  it("lets an active group member merge directly with a current preview and preserves the ledger", async () => {
    const { alice, bob, groupId } = await seed();
    const group = groupsRouter.createCaller(context(alice));
    const merger = placeholderMergesRouter.createCaller(context(alice));
    const outsider = placeholderMergesRouter.createCaller(context(randomUUID()));
    const bookings = expensesRouter.createCaller(context(alice));
    const payments = settlementsRouter.createCaller(context(alice));
    const { userId: sourceId } = await group.createPlaceholder({
      groupId, clientMutationId: randomUUID(), displayName: "Guest",
    });
    const payment = (fromUserId: string, minor: string) => payments.create({
      context: { type: "group", groupId }, clientMutationId: randomUUID(), fromUserId, toUserId: sourceId,
      amount: { currency: "EUR", minor }, canonicalCurrency: "EUR", occurredAt: new Date().toISOString(),
    });
    const booking = await bookings.create({
      ...expense(groupId, sourceId, bob),
      payments: [{ userId: sourceId, amountMinor: "6000" }, { userId: bob, amountMinor: "4000" }],
      split: {
        mode: "itemized", items: [
          { id: "shared", description: "Shared", amountMinor: "6000", participantIds: [sourceId, bob] },
          { id: "solo", description: "Solo", amountMinor: "4000", participantIds: [alice] },
        ],
      },
    });
    const internal = await payment(bob, "200");
    const external = await payment(alice, "500");
    await db.update(profiles).set({ homeCurrency: "USD" }).where(eq(profiles.userId, bob));
    await db.insert(placeholderMerges).values({ groupId, sourceId, targetId: alice, proposedBy: bob });
    expect(await merger.list({ groupId })).toEqual([]);
    expect((await group.detail({ groupId })).hasMergeHistory).toBe(false);
    const input = { groupId, sourceId, targetId: bob };
    const first = await merger.preview(input);
    expect(first).toMatchObject({ expenseCount: 1, settlementCount: 2, balance: { currency: "EUR", minor: "3500" } });
    await expect(outsider.merge({ ...input, token: first.token })).rejects.toMatchObject({ code: "FORBIDDEN" });
    await payment(alice, "100");
    await expect(merger.merge({ ...input, token: first.token })).rejects.toMatchObject({ code: "CONFLICT" });
    const latest = await merger.preview(input);
    await expect(merger.merge({ ...input, token: latest.token })).resolves.toEqual({ merged: true });
    await expect(merger.merge({ ...input, token: latest.token })).resolves.toEqual({ merged: true });
    await expect(merger.merge({ ...input, targetId: alice, token: latest.token })).rejects.toMatchObject({ code: "CONFLICT" });
    expect(await merger.list({ groupId })).toMatchObject([{ sourceId, targetId: bob, mergedAt: expect.any(Date) }]);
    const revisions = await db.select().from(financialRevisions).where(eq(financialRevisions.recordId, booking.id));
    expect(revisions).toContainEqual(expect.objectContaining({ action: "merge_placeholder", actorId: alice }));
    await expect(bookings.detail({ expenseId: booking.id })).resolves.toMatchObject({
      expense: { createdBy: alice, payerId: bob, version: 2 },
      payers: [{ userId: bob, sourceAmountMinor: 10000n }],
      splits: expect.arrayContaining([expect.objectContaining({ userId: bob, sourceAmountMinor: 6000n })]),
      split: { mode: "itemized", items: expect.arrayContaining([
        expect.objectContaining({ id: "shared", participantIds: [bob], allocation: { mode: "exact", shares: [{ userId: bob, amountMinor: "6000" }] } }),
      ]) },
    });
    await expect(payments.detail({ settlementId: internal.id })).resolves.toMatchObject({
      settlement: { fromUserId: bob, toUserId: sourceId, internalAfterMerge: true, sourceAmountMinor: 200n },
    });
    await expect(payments.remove({ settlementId: internal.id, expectedVersion: 2 }))
      .rejects.toMatchObject({ code: "PRECONDITION_FAILED" });
    await expect(payments.detail({ settlementId: external.id })).resolves.toMatchObject({
      settlement: { fromUserId: alice, toUserId: bob, internalAfterMerge: false },
    });
    const detail = await group.detail({ groupId });
    expect(detail.hasMergeHistory).toBe(true);
    expect(detail.members.some(member => member.userId === sourceId)).toBe(false);
    expect(detail.balanceMembers.find(member => member.userId === bob)?.lent.minor).toBe("3400");
    await payments.remove({ settlementId: external.id, expectedVersion: 2 });
    const corrected = await group.detail({ groupId });
    expect(corrected.members.some(member => member.userId === sourceId)).toBe(false);
    expect(corrected.balanceMembers.find(member => member.userId === bob)?.lent.minor).toBe("3900");
  });

  it("does not allow both remaining members to leave concurrently", async () => {
    const { alice, bob, groupId } = await seed();
    const results = await queuedRace(groupId,
      () => groupsRouter.createCaller(context(alice)).leave({ groupId }),
      () => groupsRouter.createCaller(context(bob)).leave({ groupId: groupId.toUpperCase() }));
    expect(results[0]!.status).toBe("fulfilled");
    expect(results[1]).toMatchObject({ status: "rejected", reason: { code: "PRECONDITION_FAILED" } });
    const members = await db.select().from(groupMembers).where(eq(groupMembers.groupId, groupId));
    expect(members.filter(member => !member.removedAt)).toHaveLength(1);
  });

  it("checks balances after a concurrent expense commits and preserves its data", async () => {
    const { alice, bob, groupId } = await seed();
    const results = await queuedRace(groupId,
      () => expensesRouter.createCaller(context(alice)).create(expense(groupId, alice, bob)),
      () => groupsRouter.createCaller(context(alice)).delete({ groupId, expectedVersion: 1 }));
    expect(results[0]!.status).toBe("fulfilled");
    expect(results[1]).toMatchObject({ status: "rejected", reason: { code: "PRECONDITION_FAILED" } });
    const [record] = await db.select().from(expenses).where(eq(expenses.groupId, groupId));
    expect(record).toBeDefined();
    await expensesRouter.createCaller(context(alice)).update({ ...expense(groupId, alice, bob),
      expenseId: record!.id, expectedVersion: 1, amount: { currency: "EUR", minor: "12000" } });
    await expensesRouter.createCaller(context(alice)).remove({ expenseId: record!.id, expectedVersion: 2 });
    await expect(groupsRouter.createCaller(context(alice)).delete({ groupId, expectedVersion: 1 })).resolves.toEqual({ deleted: true });
  });

  it("rejects an expense when a queued group deletion wins", async () => {
    const { alice, bob, groupId } = await seed();
    const results = await queuedRace(groupId,
      () => groupsRouter.createCaller(context(alice)).delete({ groupId, expectedVersion: 1 }),
      () => expensesRouter.createCaller(context(alice)).create(expense(groupId, alice, bob)));
    expect(results[0]!.status).toBe("fulfilled");
    expect(results[1]).toMatchObject({ status: "rejected", reason: { code: "FORBIDDEN" } });
    expect(await db.select().from(expenses).where(eq(expenses.groupId, groupId))).toHaveLength(0);
  });

  it("revalidates participants after a member leaves", async () => {
    const { alice, bob, groupId } = await seed();
    const results = await queuedRace(groupId,
      () => groupsRouter.createCaller(context(bob)).leave({ groupId }),
      () => expensesRouter.createCaller(context(alice)).create(expense(groupId, alice, bob)));
    expect(results[0]!.status).toBe("fulfilled");
    expect(results[1]).toMatchObject({ status: "rejected", reason: { code: "BAD_REQUEST" } });
  });

  it("serializes payments with group deletion and still allows reversing a payment", async () => {
    const { alice, bob, groupId } = await seed();
    const results = await queuedRace(groupId,
      () => settlementsRouter.createCaller(context(alice)).create({
        context: { type: "group", groupId }, clientMutationId: randomUUID(), fromUserId: alice, toUserId: bob,
        amount: { currency: "EUR", minor: "1000" }, canonicalCurrency: "EUR", occurredAt: new Date().toISOString(),
      }),
      () => groupsRouter.createCaller(context(alice)).delete({ groupId, expectedVersion: 1 }));
    expect(results[0]!.status).toBe("fulfilled");
    expect(results[1]).toMatchObject({ status: "rejected", reason: { code: "PRECONDITION_FAILED" } });
    if (results[0]!.status !== "fulfilled") throw new Error("Payment failed");
    const payment = results[0]!.value as { id: string };
    await settlementsRouter.createCaller(context(alice)).update({
      context: { type: "group", groupId }, clientMutationId: randomUUID(), settlementId: payment.id,
      expectedVersion: 1, fromUserId: alice, toUserId: bob, amount: { currency: "EUR", minor: "2000" },
      canonicalCurrency: "EUR", occurredAt: new Date().toISOString(),
    });
    await settlementsRouter.createCaller(context(alice)).remove({ settlementId: payment.id, expectedVersion: 2 });
    await expect(groupsRouter.createCaller(context(alice)).delete({ groupId, expectedVersion: 1 })).resolves.toEqual({ deleted: true });
  });

  it("does not change group currency after a queued expense is created", async () => {
    const { alice, bob, groupId } = await seed();
    const results = await queuedRace(groupId,
      () => expensesRouter.createCaller(context(alice)).create(expense(groupId, alice, bob)),
      () => groupsRouter.createCaller(context(alice)).update({ groupId, expectedVersion: 1, name: "Updated", currency: "USD", simplifyDebts: true }));
    expect(results[0]!.status).toBe("fulfilled");
    expect(results[1]).toMatchObject({ status: "rejected", reason: { code: "PRECONDITION_FAILED" } });
  });

  it("rolls back writes when tRPC returns a handler error", async () => {
    const { alice, groupId } = await seed();
    const failing = router({ write: groupWriteProcedure.input(z.object({ groupId: z.uuid() })).mutation(async ({ ctx, input }) => {
      await ctx.db.update(groups).set({ name: "Must roll back" }).where(eq(groups.id, input.groupId));
      throw new TRPCError({ code: "BAD_REQUEST" });
    }) });
    await expect(failing.createCaller(context(alice)).write({ groupId })).rejects.toMatchObject({ code: "BAD_REQUEST" });
    const [group] = await db.select().from(groups).where(eq(groups.id, groupId));
    expect(group!.name).toBe("Concurrency test");
    await db.execute(sql`select 1`);
  });

  it("does not accept an invitation into a group that is being deleted", async () => {
    const { alice, groupId } = await seed();
    const newcomer = randomUUID();
    await db.insert(users).values({ id: newcomer, name: "New member", email: `${newcomer}@test.invalid` });
    await db.insert(profiles).values({ userId: newcomer, displayName: "New member" });
    const token = randomUUID();
    const request = { token, inviteId: randomUUID() };
    await db.insert(invites).values({ kind: "group", groupId, inviterId: alice,
      tokenHash: hashInviteToken(token), expiresAt: new Date(Date.now() + 60_000) });
    const results = await queuedRace(groupId,
      () => groupsRouter.createCaller(context(alice)).delete({ groupId, expectedVersion: 1 }),
      () => invitesRouter.createCaller(context(newcomer)).accept(request));
    expect(results[0]!.status).toBe("fulfilled");
    expect(results[1]).toMatchObject({ status: "rejected", reason: { code: "NOT_FOUND" } });
  });

  it("ignores unexpected reference ids when choosing the lock for a new expense", async () => {
    const { alice, bob, groupId } = await seed();
    const other = await seed();
    const foreign = await expensesRouter.createCaller(context(other.alice)).create(expense(other.groupId, other.alice, other.bob));
    const request = { ...expense(groupId, alice, bob), expenseId: foreign.id };
    const results = await queuedRace(groupId,
      () => expensesRouter.createCaller(context(alice)).create(request),
      () => groupsRouter.createCaller(context(alice)).delete({ groupId, expectedVersion: 1 }));
    expect(results[0]!.status).toBe("fulfilled");
    expect(results[1]).toMatchObject({ status: "rejected", reason: { code: "PRECONDITION_FAILED" } });
  });
});
