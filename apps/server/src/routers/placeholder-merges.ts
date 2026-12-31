import {
  and, type Database, eq, groupMembers, groups, inArray, isNotNull, isNull, participantProfiles, placeholderMerges,
} from "@splidly/db";
import { alias } from "drizzle-orm/pg-core";
import { money, type CurrencyCode } from "@splidly/shared";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { groupWriteProcedure } from "../domain/group-write";
import { requireActiveGroupMember } from "../domain/helpers";
import { applyPlaceholderMerge, loadMergePreview } from "../domain/placeholder-merge";
import { protectedProcedure, router } from "../trpc";

const groupInput = z.object({ groupId: z.uuid() });
const mergeInput = groupInput.extend({ sourceId: z.string().min(1), targetId: z.string().min(1) });

async function activeMembers(db: Database, groupId: string, sourceId: string, targetId: string) {
  const members = await db.select({
    id: participantProfiles.userId, name: participantProfiles.displayName, placeholder: participantProfiles.isPlaceholder,
  }).from(groupMembers)
    .innerJoin(participantProfiles, eq(participantProfiles.userId, groupMembers.userId))
    .where(and(eq(groupMembers.groupId, groupId), isNull(groupMembers.removedAt),
      inArray(groupMembers.userId, [sourceId, targetId])));
  const source = members.find(member => member.id === sourceId && member.placeholder);
  const target = members.find(member => member.id === targetId && !member.placeholder);
  if (!source || !target) {
    throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Both people must be active group members." });
  }
  return { source, target };
}

async function previewMerge(db: Database, input: z.infer<typeof mergeInput>) {
  const [group] = await db.select().from(groups).where(eq(groups.id, input.groupId));
  if (!group || group.archivedAt) throw new TRPCError({ code: "NOT_FOUND" });
  const merge = { ...input, groupId: group.id };
  const { source, target } = await activeMembers(db, group.id, input.sourceId, input.targetId);
  return {
    preview: await loadMergePreview(db, merge, [source.name, target.name], group.currency),
    source, target, currency: group.currency as CurrencyCode,
  };
}

export const placeholderMergesRouter = router({
  list: protectedProcedure.input(groupInput).query(async ({ ctx, input }) => {
    await requireActiveGroupMember(ctx.db, input.groupId, ctx.session.user.id);
    const source = alias(participantProfiles, "merge_source");
    const target = alias(participantProfiles, "merge_target");
    return ctx.db.select({
      id: placeholderMerges.id, sourceId: placeholderMerges.sourceId, targetId: placeholderMerges.targetId,
      mergedAt: placeholderMerges.acceptedAt,
      sourceName: source.displayName, targetName: target.displayName,
    }).from(placeholderMerges)
      .innerJoin(source, eq(source.userId, placeholderMerges.sourceId))
      .innerJoin(target, eq(target.userId, placeholderMerges.targetId))
      .where(and(eq(placeholderMerges.groupId, input.groupId), isNotNull(placeholderMerges.acceptedAt)))
      .orderBy(placeholderMerges.acceptedAt, placeholderMerges.id);
  }),

  preview: groupWriteProcedure.input(mergeInput).query(async ({ ctx, input }) => {
    await requireActiveGroupMember(ctx.db, input.groupId, ctx.session.user.id);
    const { preview, source, target, currency } = await previewMerge(ctx.db, input);
    return {
      token: preview.token, sourceName: source.name, targetName: target.name,
      expenseCount: preview.bookings.length, settlementCount: preview.payments.length,
      balance: money(currency, preview.balance),
      recentExpenses: [...preview.bookings].sort((a, b) => b.occurredAt.getTime() - a.occurredAt.getTime()).slice(0, 5)
        .map(row => ({ id: row.id, description: row.description, amount: money(row.sourceCurrency as CurrencyCode, row.sourceAmountMinor) })),
      recentPayments: [...preview.payments].sort((a, b) => b.occurredAt.getTime() - a.occurredAt.getTime()).slice(0, 5)
        .map(row => ({
          id: row.id, occurredAt: row.occurredAt,
          internal: [row.fromUserId, row.toUserId].includes(input.targetId),
          amount: money(row.sourceCurrency as CurrencyCode, row.sourceAmountMinor),
        })),
    };
  }),

  merge: groupWriteProcedure.input(mergeInput.extend({ token: z.string().length(64) }))
    .mutation(async ({ ctx, input }) => {
      const actorId = ctx.session.user.id;
      await requireActiveGroupMember(ctx.db, input.groupId, actorId);
      const [completed] = await ctx.db.select({ targetId: placeholderMerges.targetId }).from(placeholderMerges)
        .where(and(eq(placeholderMerges.groupId, input.groupId), eq(placeholderMerges.sourceId, input.sourceId),
          isNotNull(placeholderMerges.acceptedAt)));
      if (completed) {
        if (completed.targetId === input.targetId) return { merged: true };
        throw new TRPCError({ code: "CONFLICT", message: "This placeholder has already been merged." });
      }
      const { preview } = await previewMerge(ctx.db, input);
      if (input.token !== preview.token) {
        throw new TRPCError({ code: "CONFLICT", message: "The bookings changed. Review the updated preview and confirm again." });
      }
      await ctx.db.transaction(async tx => {
        // Discard any pending request from an older app version for this placeholder.
        await tx.delete(placeholderMerges).where(and(eq(placeholderMerges.groupId, input.groupId),
          eq(placeholderMerges.sourceId, input.sourceId), isNull(placeholderMerges.acceptedAt)));
        const mergedAt = new Date();
        const [record] = await tx.insert(placeholderMerges).values({
          groupId: input.groupId, sourceId: input.sourceId, targetId: input.targetId,
          proposedBy: actorId, acceptedAt: mergedAt,
        }).returning();
        if (!record) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
        await applyPlaceholderMerge(tx, { ...record, actorId }, preview);
        await tx.update(groupMembers).set({ removedAt: mergedAt }).where(and(
          eq(groupMembers.groupId, input.groupId), eq(groupMembers.userId, input.sourceId)));
      });
      return { merged: true };
    }),
});
