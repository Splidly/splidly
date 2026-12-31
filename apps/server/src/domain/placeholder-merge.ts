import { createHash, randomUUID } from "node:crypto";
import {
  and, type Database, eq, expenses, expensePayments, expenseSplits, financialRevisions,
  inArray, isNull, ledgerEntries, ledgerValuations, or, settlements, sql,
} from "@splidly/db";
import { splitInputSchema, splitSourceAmount } from "@splidly/shared";
import { loadGroupedLedgerAmounts } from "./ledger-summary";
import { reverseActiveEntries, type DbTransaction } from "./finance";

type MergeTarget = { groupId: string; sourceId: string; targetId: string };
type MergePreview = Awaited<ReturnType<typeof loadMergePreview>>;

export async function loadMergePreview(db: Database, merge: MergeTarget, names: string[], currency: string) {
  const { groupId, sourceId, targetId } = merge;
  const bookings = await db.select().from(expenses).where(and(eq(expenses.groupId, groupId), isNull(expenses.deletedAt), or(
    eq(expenses.payerId, sourceId),
    inArray(expenses.id, db.select({ id: expenseSplits.expenseId }).from(expenseSplits).where(eq(expenseSplits.userId, sourceId))),
    inArray(expenses.id, db.select({ id: expensePayments.expenseId }).from(expensePayments).where(eq(expensePayments.userId, sourceId))),
  ))).orderBy(expenses.id);
  const payments = await db.select().from(settlements).where(and(eq(settlements.groupId, groupId), isNull(settlements.deletedAt),
    or(eq(settlements.fromUserId, sourceId), eq(settlements.toUserId, sourceId)),
  )).orderBy(settlements.id);
  const ledger = await loadGroupedLedgerAmounts(db, "group", [groupId]);
  let balance = 0n;
  for (const entry of ledger) {
    if ([sourceId, targetId].includes(entry.creditorId)) balance += entry.canonicalAmountMinor;
    if ([sourceId, targetId].includes(entry.debtorId)) balance -= entry.canonicalAmountMinor;
  }
  const token = createHash("sha256").update(JSON.stringify([
    groupId, sourceId, targetId, names, currency, balance.toString(),
    bookings.map(row => [row.id, row.version]),
    payments.map(row => [row.id, row.version]),
  ])).digest("hex");
  return { bookings, payments, balance, token };
}

function remapAmounts(amounts: Iterable<[string, bigint]>, remap: (id: string) => string) {
  const totals = new Map<string, bigint>();
  for (const [id, amount] of amounts) {
    const target = remap(id);
    totals.set(target, (totals.get(target) ?? 0n) + amount);
  }
  return [...totals].map(([userId, amount]) => ({ userId, amountMinor: amount.toString() }));
}

async function rewriteLedger(
  tx: DbTransaction,
  sourceType: "expense" | "settlement",
  sourceId: string,
  remap: (id: string) => string,
) {
  const entries = await tx.select().from(ledgerEntries).where(and(
    eq(ledgerEntries.sourceType, sourceType), eq(ledgerEntries.sourceId, sourceId),
  ));
  const reversed = new Set(entries.map(entry => entry.reversalOfId));
  const replacements = entries.filter(entry => !entry.reversalOfId && !reversed.has(entry.id))
    .flatMap(entry => {
      const debtorId = remap(entry.debtorId);
      const creditorId = remap(entry.creditorId);
      return debtorId === creditorId ? [] : [{
        originalId: entry.id,
        row: { ...entry, id: randomUUID(), debtorId, creditorId },
      }];
    });
  await reverseActiveEntries(tx, sourceType, sourceId);
  if (!replacements.length) return;
  await tx.insert(ledgerEntries).values(replacements.map(({ row }) => row));
  const replacementIds = new Map(replacements.map(({ originalId, row }) => [originalId, row.id]));
  const values = await tx.select().from(ledgerValuations)
    .where(inArray(ledgerValuations.ledgerEntryId, [...replacementIds.keys()]));
  if (values.length) {
    await tx.insert(ledgerValuations).values(values.map(value => ({
      ...value,
      ledgerEntryId: replacementIds.get(value.ledgerEntryId)!,
      userId: remap(value.userId),
    })));
  }
}

export async function applyPlaceholderMerge(
  tx: DbTransaction,
  merge: MergeTarget & { id: string; actorId: string },
  preview: MergePreview,
) {
  const { sourceId, targetId, actorId } = merge;
  const remap = (id: string) => id === sourceId ? targetId : id;
  for (const booking of preview.bookings) {
    const [revision] = await tx.select({ snapshot: financialRevisions.snapshot }).from(financialRevisions)
      .where(and(eq(financialRevisions.recordType, "expense"), eq(financialRevisions.recordId, booking.id),
        eq(financialRevisions.version, booking.version)));
    let sourceWasInSplit = false;
    for (const allocation of [expenseSplits, expensePayments]) {
      const [source] = await tx.delete(allocation)
        .where(and(eq(allocation.expenseId, booking.id), eq(allocation.userId, sourceId))).returning();
      if (source) {
        if (allocation === expenseSplits) sourceWasInSplit = true;
        await tx.insert(allocation).values({ ...source, userId: targetId }).onConflictDoUpdate({
          target: [allocation.expenseId, allocation.userId],
          set: { sourceAmountMinor: sql`${allocation.sourceAmountMinor} + excluded.source_amount_minor` },
        });
      }
    }
    const originalSplit = splitInputSchema.safeParse(revision?.snapshot.split);
    const split = !sourceWasInSplit && originalSplit.success ? originalSplit.data
      : originalSplit.success && originalSplit.data.mode === "itemized" ? {
      mode: "itemized",
      items: originalSplit.data.items.map(item => {
        if (!item.participantIds.includes(sourceId)) return item;
        const shares = remapAmounts(splitSourceAmount(BigInt(item.amountMinor), {
          mode: "itemized", items: [item],
        }), remap);
        return { ...item, participantIds: shares.map(share => share.userId), allocation: { mode: "exact", shares } };
      }),
    } : undefined; // Other split modes fall back to the exact booked shares.
    const payerId = remap(booking.payerId);
    await rewriteLedger(tx, "expense", booking.id, remap);
    await tx.update(expenses).set({ payerId, version: booking.version + 1, updatedAt: new Date() })
      .where(eq(expenses.id, booking.id));
    await tx.insert(financialRevisions).values({
      recordType: "expense", recordId: booking.id, version: booking.version + 1,
      action: "merge_placeholder", actorId,
      snapshot: { mergeId: merge.id, payerId, ...(split ? { split } : {}) },
    });
  }
  for (const payment of preview.payments) {
    const from = remap(payment.fromUserId);
    const to = remap(payment.toUserId);
    const internalAfterMerge = from === to;
    const fromUserId = internalAfterMerge ? payment.fromUserId : from;
    const toUserId = internalAfterMerge ? payment.toUserId : to;
    await rewriteLedger(tx, "settlement", payment.id, remap);
    await tx.update(settlements).set({
      fromUserId, toUserId, internalAfterMerge, version: payment.version + 1, updatedAt: new Date(),
    }).where(eq(settlements.id, payment.id));
    await tx.insert(financialRevisions).values({
      recordType: "settlement", recordId: payment.id, version: payment.version + 1,
      action: "merge_placeholder", actorId,
      snapshot: { mergeId: merge.id, fromUserId, toUserId, internalAfterMerge },
    });
  }
}
