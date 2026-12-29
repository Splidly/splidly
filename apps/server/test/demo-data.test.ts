import {
  type Database, users, profiles, groups, groupMembers, expenses,
  expenseSplits, expensePayments, ledgerEntries, ledgerValuations, financialRevisions,
} from "@splidly/db";
import { describe, expect, it } from "vitest";
import { createExampleGroup, demoWorkspaceFixture, exampleWorkspaceFixture } from "../src/demo-data";

describe("demo workspace fixture", () => {
  it("contains balanced expenses and useful member balance states", () => {
    const demoUserId = "demo-user";
    const fixture = demoWorkspaceFixture(demoUserId);
    const totals = new Map<string, bigint>();

    expect(fixture.members.map((member) => member.name)).toEqual([
      "Alex Morgan",
      "Sam Rivera",
      "Bea Chen",
      "Chris Taylor",
    ]);
    expect(fixture.friendships).toHaveLength(2);
    expect(
      fixture.friendships.map((friendship) =>
        [friendship.userLowId, friendship.userHighId].find(
          (userId) => userId !== demoUserId,
        ),
      ),
    ).toEqual(["demo-member-alex", "demo-member-sam"]);
    expect(fixture.expenses).toHaveLength(15);

    for (const expense of fixture.expenses) {
      expect(
        expense.shares.reduce((sum, share) => sum + share.amountMinor, 0n),
      ).toBe(expense.amountMinor);
      for (const transfer of expense.transfers) {
        totals.set(
          transfer.debtorId,
          (totals.get(transfer.debtorId) ?? 0n) - transfer.amountMinor,
        );
        totals.set(
          transfer.creditorId,
          (totals.get(transfer.creditorId) ?? 0n) + transfer.amountMinor,
        );
      }
    }

    expect([...totals.values()].reduce((sum, amount) => sum + amount, 0n)).toBe(
      0n,
    );
    expect(totals.get(demoUserId)).toBe(-1_000n);
    expect(totals.get("demo-member-alex")).toBe(11_000n);
    expect(totals.get("demo-member-sam")).toBe(-3_000n);
    expect(totals.get("demo-member-bea")).toBe(-7_000n);
    expect(totals.get("demo-member-chris")).toBe(0n);

    expect(
      fixture.expenses.filter((expense) => expense.daysAgo <= 30),
    ).toHaveLength(8);
    expect(Math.max(...fixture.expenses.map((expense) => expense.daysAgo))).toBe(
      330,
    );
    expect(new Set(fixture.expenses.map((expense) => expense.iconKey)).size).toBe(
      8,
    );
    expect(new Set(fixture.expenses.map((expense) => expense.id)).size).toBe(
      fixture.expenses.length,
    );
    const transferIds = fixture.expenses.flatMap((expense) =>
      expense.transfers.map((transfer) => transfer.id),
    );
    expect(new Set(transferIds).size).toBe(transferIds.length);
    for (const memberId of [
      demoUserId,
      ...fixture.members.map((member) => member.id),
    ]) {
      expect(
        fixture.expenses.some((expense) => expense.payerId === memberId),
      ).toBe(true);
      expect(
        fixture.expenses.some((expense) =>
          expense.shares.some((share) => share.userId === memberId),
        ),
      ).toBe(true);
    }

    const demoTransfers = fixture.expenses.flatMap((expense) =>
      expense.transfers.filter(
        (transfer) =>
          transfer.debtorId === demoUserId ||
          transfer.creditorId === demoUserId,
      ),
    );
    expect(
      demoTransfers.some((transfer) => transfer.debtorId === demoUserId),
    ).toBe(true);
    expect(
      demoTransfers.some((transfer) => transfer.creditorId === demoUserId),
    ).toBe(true);
  });
});


describe("new account example group", () => {
  it("isolates all sample identities and financial records between accounts", () => {
    const first = exampleWorkspaceFixture("first-user");
    const second = exampleWorkspaceFixture("second-user");
    const demo = demoWorkspaceFixture("demo-user");
    const ids = (fixture: ReturnType<typeof exampleWorkspaceFixture>) => [
      ...fixture.members.flatMap((member) => [member.id, member.email]),
      ...fixture.friendships.map((friendship) => friendship.id),
      ...fixture.expenses.flatMap((expense) => [
        expense.id, expense.clientMutationId,
        ...expense.transfers.map((transfer) => transfer.id),
      ]),
    ];
    const otherIds = new Set([...ids(second), ...ids(demo)]);
    expect(ids(first).every((id) => !otherIds.has(id))).toBe(true);
    expect(first.members.map((member) => member.name)).toEqual(demo.members.map((member) => member.name));
    expect(first.expenses.map((expense) => expense.amountMinor)).toEqual(demo.expenses.map((expense) => expense.amountMinor));

    const members = new Set(["first-user", ...first.members.map((member) => member.id)]);
    for (const expense of first.expenses) {
      expect(members.has(expense.payerId)).toBe(true);
      expect(expense.shares.reduce((sum, share) => sum + share.amountMinor, 0n)).toBe(expense.amountMinor);
      for (const share of expense.shares) expect(members.has(share.userId)).toBe(true);
      for (const transfer of expense.transfers) {
        expect(members.has(transfer.debtorId)).toBe(true);
        expect(transfer.creditorId).toBe(expense.payerId);
      }
    }
    for (const friendship of first.friendships) {
      expect([friendship.userLowId, friendship.userHighId]).toContain("first-user");
      expect(friendship.userLowId < friendship.userHighId).toBe(true);
      expect(members.has(friendship.userLowId)).toBe(true);
      expect(members.has(friendship.userHighId)).toBe(true);
    }
  });

  it("writes a complete workspace in one transaction without completing owner onboarding", async () => {
    const rows = new Map<unknown, Record<string, unknown>[]>();
    let transactions = 0;
    const tx = {
      insert(table: unknown) {
        return {
          values(value: Record<string, unknown> | Record<string, unknown>[]) {
            rows.set(table, [...(rows.get(table) ?? []), ...(Array.isArray(value) ? value : [value])]);
            return { onConflictDoNothing: async () => {} };
          },
        };
      },
    };
    const db = {
      async transaction(callback: (value: typeof tx) => Promise<void>) {
        transactions++;
        await callback(tx);
      },
    } as unknown as Database;
    await createExampleGroup(db, "new-user", new Date("2026-12-28T12:00:00Z"));
    expect(transactions).toBe(1);
    expect(rows.get(users)).toHaveLength(4);
    expect(rows.get(profiles)).toHaveLength(4);
    expect(rows.get(profiles)?.some((profile) => profile.userId === "new-user")).toBe(false);
    expect(rows.get(groups)).toHaveLength(1);
    const group = rows.get(groups)![0]!;
    expect(group).toMatchObject({ name: "Lisbon Weekend (Example)", createdBy: "new-user" });
    expect(rows.get(groupMembers)).toHaveLength(5);
    expect(rows.get(groupMembers)?.every((member) => member.groupId === group.id)).toBe(true);
    expect(rows.get(expenses)).toHaveLength(15);
    expect(rows.get(expenses)?.every((expense) => expense.groupId === group.id && expense.createdBy === "new-user")).toBe(true);
    const expenseIds = new Set(rows.get(expenses)!.map((expense) => expense.id));
    for (const table of [expenseSplits, expensePayments]) {
      expect(rows.get(table)?.every((row) => expenseIds.has(row.expenseId))).toBe(true);
    }
    const ledgerIds = new Set(rows.get(ledgerEntries)!.map((entry) => entry.id));
    expect(rows.get(ledgerEntries)?.every((entry) => expenseIds.has(entry.sourceId) && entry.contextId === group.id)).toBe(true);
    expect(rows.get(ledgerValuations)?.every((valuation) => ledgerIds.has(valuation.ledgerEntryId))).toBe(true);
    expect(rows.get(financialRevisions)).toHaveLength(15);
    expect(rows.get(financialRevisions)?.every((revision) => expenseIds.has(revision.recordId) && revision.actorId === "new-user")).toBe(true);
  });
});
