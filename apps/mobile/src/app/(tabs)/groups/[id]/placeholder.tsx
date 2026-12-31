import { maxPlaceholderNameLength } from "@splidly/shared";
import { randomUUID } from "expo-crypto";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Avatar, ErrorState, Field, FormSection, HeaderButton, ListRow, LoadingState, PrimaryButton, Screen } from "../../../../components/ui";
import { api } from "../../../../lib/trpc";
import { useListAction } from "../../../../lib/use-list-action";
import { useNavigationPressGuard } from "../../../../lib/use-navigation-press-guard";

export default function PlaceholderScreen() {
  const { id, userId } = useLocalSearchParams<{ id: string; userId?: string }>();
  const detail = api.groups.detail.useQuery({ groupId: id });
  const utils = api.useUtils();
  const confirm = useListAction();
  const canSubmit = useNavigationPressGuard();
  const [draft, setDraft] = useState<string>();
  const [clientMutationId] = useState(randomUUID);

  const invalidateGroup = () => Promise.all([
    utils.groups.detail.invalidate({ groupId: id }),
    utils.groups.balances.invalidate({ groupId: id }),
    utils.groups.statistics.invalidate(),
    utils.groups.list.invalidate(),
    utils.expenses.detail.invalidate(),
    utils.settlements.detail.invalidate(),
  ]);
  const create = api.groups.createPlaceholder.useMutation({ onSuccess: invalidateGroup });
  const rename = api.groups.renamePlaceholder.useMutation({ onSuccess: invalidateGroup });
  const remove = api.groups.removeMember.useMutation({ onSuccess: invalidateGroup });
  const member = detail.data?.balanceMembers.find((item) => item.userId === userId && item.isPlaceholder);
  const title = userId ? "Edit Placeholder" : "Add Placeholder";
  const name = draft ?? member?.displayName ?? "";
  const displayName = name.trim();
  const pending = create.isPending || rename.isPending || remove.isPending;
  const canSave = !pending && displayName.length > 0 && displayName !== member?.displayName && (!userId || Boolean(member));
  const hasOpenBalance = member ? BigInt(member.owes.minor) !== 0n || BigInt(member.lent.minor) !== 0n : false;
  const error = create.error ?? rename.error;

  function save() {
    if (!canSave || !canSubmit()) return;
    const onSuccess = () => router.back();
    if (member) {
      rename.mutate({ groupId: id, userId: member.userId, displayName }, { onSuccess });
    } else {
      create.mutate({ groupId: id, clientMutationId, displayName }, { onSuccess });
    }
  }

  function openMerge() {
    if (!member || pending || !canSubmit()) return;
    router.push({
      pathname: "/groups/[id]/placeholder-merge",
      params: { id, sourceId: member.userId },
    });
  }

  function confirmRemoval() {
    if (!member || pending || hasOpenBalance) return;
    void confirm({
      title: `Remove ${member.displayName}?`,
      message: "Their previous expenses and payments will stay in the group.",
      label: "Remove",
      perform: () => remove.mutateAsync(
        { groupId: id, userId: member.userId },
        { onSuccess: () => router.back() },
      ),
    });
  }

  return (
    <>
      <Screen>
        {detail.isPending ? <LoadingState /> : detail.error || !detail.data || (userId && !member && !remove.isPending) ? (
          <ErrorState
            message={detail.error?.message ?? "This placeholder is no longer in the group."}
            {...(detail.error ? { onRetry: () => void detail.refetch() } : {})}
          />
        ) : (
          <>
            <FormSection {...(member
              ? { title: "Display name", footer: "Anyone in the group can edit this name." }
              : { footer: "Any group member can edit a placeholder. Placeholders can pay for and share expenses." })}>
              <Field
                {...(member
                  ? {
                      leading: <Avatar name={member.displayName} colorKey={member.userId} size={36} />,
                      style: { textAlign: "left" as const },
                    }
                  : { label: "Display name" })}
                accessibilityLabel="Display name"
                placeholder="e.g. Alex"
                value={name}
                onChangeText={setDraft}
                editable={!pending}
                maxLength={maxPlaceholderNameLength}
                autoFocus={!userId}
                autoCapitalize="words"
                returnKeyType="done"
                onSubmitEditing={save}
              />
            </FormSection>
            {!userId ? <PrimaryButton
              label={create.isPending ? "Saving…" : "Add placeholder"}
              disabled={!canSave}
              onPress={save}
            /> : null}
            {error ? <ErrorState message={error.message} /> : null}
            {member ? (
              <FormSection title="Membership">
                <ListRow
                  title="Merge with a member"
                  subtitle="Transfer expenses and payments"
                  {...(!pending ? { onPress: openMerge } : {})}
                />
                <ListRow
                  title={remove.isPending ? "Removing…" : "Remove from group"}
                  subtitle={hasOpenBalance ? "Settle the balance before removing" : "Previous expenses and payments stay in the group"}
                  destructive={!hasOpenBalance}
                  showsDisclosureIndicator={false}
                  {...(!pending && !hasOpenBalance ? { onPress: confirmRemoval } : {})}
                />
              </FormSection>
            ) : null}
          </>
        )}
      </Screen>
      <Stack.Screen options={{
        title,
        ...(userId ? {
          headerRight: () => (
            <HeaderButton
              label={rename.isPending ? "Saving name" : "Save name"}
              glyph={rename.isPending ? "Saving…" : "Save"}
              disabled={!canSave}
              onPress={save}
            />
          ),
        } : {}),
      }} />
    </>
  );
}
