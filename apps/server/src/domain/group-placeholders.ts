import {
  and,
  eq,
  financialParticipants,
  groupMembers,
  groups,
  inArray,
  isNotNull,
  type Database,
} from "@splidly/db";
import { repaymentPlan } from "./debt-simplification";
import { loadGroupedLedgerAmounts } from "./ledger-summary";

// A correction to an old payment can bring back a removed placeholder's balance.
export async function reopenPlaceholdersWithBalances(db: Database, groupId: string) {
  const removed = await db.select({
    userId: groupMembers.userId,
    simplifyDebts: groups.simplifyDebts,
  })
    .from(groupMembers)
    .innerJoin(financialParticipants, eq(financialParticipants.id, groupMembers.userId))
    .innerJoin(groups, eq(groups.id, groupMembers.groupId))
    .where(and(
      eq(groupMembers.groupId, groupId),
      eq(financialParticipants.groupId, groupId),
      isNotNull(groupMembers.removedAt),
    ));
  if (removed.length === 0) return;

  const entries = await loadGroupedLedgerAmounts(db, "group", [groupId]);
  const transfers = repaymentPlan(entries, removed[0]!.simplifyDebts);
  const unsettled = new Set(transfers.flatMap(({ fromUserId, toUserId }) => [fromUserId, toUserId]));
  const reopen = removed.filter(({ userId }) => unsettled.has(userId)).map(({ userId }) => userId);
  if (reopen.length > 0) {
    await db.update(groupMembers)
      .set({ removedAt: null })
      .where(and(eq(groupMembers.groupId, groupId), inArray(groupMembers.userId, reopen)));
  }
}
