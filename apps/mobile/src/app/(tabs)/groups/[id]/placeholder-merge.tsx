import { router, Stack, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { ErrorState, FormSection, ListRow, LoadingState, PrimaryButton, Screen } from "../../../../components/ui";
import { formatMoney } from "../../../../lib/money-display";
import { api } from "../../../../lib/trpc";
import { useListAction } from "../../../../lib/use-list-action";

export default function PlaceholderMergeScreen() {
  const { id, sourceId } = useLocalSearchParams<{ id: string; sourceId?: string }>();
  const utils = api.useUtils();
  const confirm = useListAction();
  const [targetId, selectTarget] = useState<string>();
  const group = api.groups.detail.useQuery({ groupId: id }, { enabled: Boolean(sourceId) });
  const history = api.placeholderMerges.list.useQuery({ groupId: id }, { enabled: !sourceId });
  const previewInput = { groupId: id, sourceId: sourceId ?? "", targetId: targetId ?? "" };
  const preview = api.placeholderMerges.preview.useQuery(previewInput, { enabled: Boolean(sourceId && targetId) });
  const merge = api.placeholderMerges.merge.useMutation({
    onSuccess: async () => {
      await Promise.all([
        utils.placeholderMerges.list.invalidate({ groupId: id }),
        utils.groups.detail.invalidate({ groupId: id }), utils.groups.balances.invalidate({ groupId: id }),
        utils.groups.list.invalidate(), utils.groups.statistics.invalidate(), utils.expenses.detail.invalidate(),
        utils.settlements.detail.invalidate(), utils.friends.detail.invalidate(),
      ]);
    },
    onError: () => { void preview.refetch(); },
  });
  const source = group.data?.members.find(member => member.userId === sourceId && member.isPlaceholder);
  const review = preview.data;

  function confirmMerge() {
    if (!review || preview.isFetching || merge.isPending) return;
    void confirm({
      title: "Merge placeholder permanently?",
      message: `Expenses and payments for ${review.sourceName} will be transferred to ${review.targetName}. This merge is final.`,
      label: "Merge",
      perform: () => merge.mutateAsync(
        { ...previewInput, token: review.token },
        { onSuccess: () => router.dismissTo({ pathname: "/groups/[id]/settings", params: { id } }) },
      ),
    });
  }

  return (
    <>
      <Screen>
        {!sourceId ? (
          history.isPending ? <LoadingState /> : history.error ? (
            <ErrorState message={history.error.message} onRetry={() => void history.refetch()} />
          ) : (
            <FormSection title="Completed merges">
              {history.data?.length ? history.data.map(item => (
                <ListRow key={item.id} title={item.sourceName}
                  subtitle={`Merged into ${item.targetName} on ${item.mergedAt?.toLocaleDateString()}`} />
              )) : <ListRow title="No completed merges" />}
            </FormSection>
          )
        ) : group.isPending ? <LoadingState /> : !source && !merge.isPending ? (
          <ErrorState message={group.error?.message ?? "This placeholder is no longer active."} />
        ) : (
          <>
            <FormSection title={source ? `Choose a member for ${source.displayName}` : "Choose a member"}>
              {group.data?.members.filter(member => !member.isPlaceholder).map(member => (
                <ListRow key={member.userId} title={member.displayName}
                  {...(targetId === member.userId ? { value: "Selected" } : {})}
                  accessibilityState={{ selected: targetId === member.userId, disabled: merge.isPending }}
                  showsDisclosureIndicator={false}
                  {...(!merge.isPending ? { onPress: () => selectTarget(member.userId) } : {})} />
              ))}
            </FormSection>
            {targetId && (preview.isPending ? <LoadingState /> : preview.error || !review ? (
              <ErrorState message={preview.error?.message ?? "The preview is unavailable."} onRetry={() => void preview.refetch()} />
            ) : (
              <>
                <FormSection title="Review merge">
                  <ListRow title={review.sourceName} subtitle={`Merge into ${review.targetName}`} />
                  <ListRow title="Expenses" value={String(review.expenseCount)} />
                  <ListRow title="Payments" value={String(review.settlementCount)} />
                  <ListRow title="Resulting net balance" value={formatMoney(review.balance.minor, review.balance.currency)} />
                </FormSection>
                {review.recentExpenses.length ? <FormSection title="Recent affected expenses">
                  {review.recentExpenses.map(item => (
                    <ListRow key={item.id} title={item.description} value={formatMoney(item.amount.minor, item.amount.currency)} />
                  ))}
                </FormSection> : null}
                {review.recentPayments.length ? <FormSection title="Recent affected payments">
                  {review.recentPayments.map(item => (
                    <ListRow key={item.id} title={item.occurredAt.toLocaleDateString()}
                      value={formatMoney(item.amount.minor, item.amount.currency)}
                      {...(item.internal ? { subtitle: "No balance effect after merge" } : {})} />
                  ))}
                </FormSection> : null}
                <PrimaryButton label={merge.isPending ? "Merging…" : "Merge placeholder"} tone="danger"
                  disabled={merge.isPending || preview.isFetching} onPress={confirmMerge} />
              </>
            ))}
          </>
        )}
      </Screen>
      <Stack.Screen options={{ title: sourceId ? "Merge Placeholder" : "Merge history" }} />
    </>
  );
}
