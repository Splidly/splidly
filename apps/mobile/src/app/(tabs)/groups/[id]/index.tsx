import { useNavigationPressGuard } from "../../../../lib/use-navigation-press-guard";
import { Stack, router, useLocalSearchParams, type Href } from "expo-router";
import { useState } from "react";
import { View, useColorScheme } from "react-native";
import { useDeleteActivityExpense } from "../../../../lib/use-delete-activity-expense";
import { normalizeGroupIconKey } from "../../../../components/group-icon";
import {
  GroupBalanceSummary,
  GroupSummaryHeader,
} from "../../../../components/group-summary-header";
import { ActivityExpenseRow } from "../../../../components/activity-expense-row";
import { SettlementActivityRow } from "../../../../components/settlement-activity-row";
import {
  EmptyState,
  ErrorState,
  HeaderButton,
  LoadingState,
  PrimaryButton,
  Screen,
  Section,
} from "../../../../components/ui";
import { api } from "../../../../lib/trpc";
import { groupActivityByDate } from "../../../../lib/activity-dates";
import { expensePaymentSummary } from "../../../../lib/expense-activity";
import { expensePreview, settlementPreview } from "../../../../lib/activity-preview";
import { expensePreviewActions, settlementPreviewActions } from "../../../../lib/activity-preview-actions";
import { useDeleteActivitySettlement } from "../../../../lib/use-delete-activity-settlement";
import { groupBalanceLines } from "../../../../lib/group-balance-summary";
import { groupActionColorsFor } from "../../../../lib/group-colors";
import { toolbarIcons } from "../../../../lib/toolbar-icons";
import { spacing } from "../../../../theme";
import type { CurrencyCode } from "@splidly/shared";

const actionGap = 10;

export default function GroupDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [actionRowWidth, setActionRowWidth] = useState<number>();
  const colorScheme = useColorScheme() === "dark" ? "dark" : "light";
  const acceptActivityNavigation = useNavigationPressGuard();
  const deletion = useDeleteActivityExpense();
  const settlementDeletion = useDeleteActivitySettlement();
  const detail = api.groups.detail.useQuery({ groupId: id });
  const groupId = detail.data?.group.id ?? id;
  const groupName = detail.data?.group.name ?? "Group";

  function openActivity(destination: Href) {
    if (acceptActivityNavigation()) router.push(destination);
  }

  function openAction(destination: Href) {
    if (process.env.EXPO_OS === "android") openActivity(destination);
    else router.push(destination);
  }

  const header = (
    <>
      <Stack.Screen
        options={{
          title: process.env.EXPO_OS === "ios" ? "" : "Group",
          ...(process.env.EXPO_OS !== "ios" && {
            headerRight: () => (
              <View style={{ flexDirection: "row", alignItems: "center" }}>
                <HeaderButton
                  label={`${groupName} statistics`}
                  glyph="▥"
                  onPress={() =>
                    openAction(`/groups/${groupId}/statistics` as Href)
                  }
                />
                <HeaderButton
                  label={`${groupName} settings`}
                  glyph="⚙"
                  onPress={() => openAction(`/groups/${groupId}/settings`)}
                />
              </View>
            ),
          }),
        }}
      />
      <Stack.Toolbar placement="right">
        <Stack.Toolbar.Button
          icon={toolbarIcons.statistics}
          accessibilityLabel={`${groupName} statistics`}
          onPress={() => openAction(`/groups/${groupId}/statistics` as Href)}
        />
        <Stack.Toolbar.Button
          icon={toolbarIcons.settings}
          accessibilityLabel={`${groupName} settings`}
          onPress={() => openAction(`/groups/${groupId}/settings`)}
        />
      </Stack.Toolbar>
    </>
  );

  if (detail.isPending || detail.error || !detail.data) {
    return (
      <>
        <Screen>
          {detail.isPending ? <LoadingState /> : (
            <ErrorState
              message={detail.error?.message}
              onRetry={() => void detail.refetch()}
            />
          )}
        </Screen>
        {header}
      </>
    );
  }
  const { group, members, memberBalances, expenses, settlements } = detail.data;
  const activity = [
    ...expenses.map((expense) => ({
      type: "expense" as const,
      occurredAt: expense.occurredAt,
      sortAt: expense.createdAt,
      record: expense,
    })),
    ...settlements.map((settlement) => ({
      type: "settlement" as const,
      occurredAt: settlement.occurredAt,
      sortAt: settlement.createdAt,
      record: settlement,
    })),
  ];
  const activityGroups = groupActivityByDate(activity);
  const balanceLines = groupBalanceLines(
    memberBalances,
    members.length,
    group.currency,
  );
  const actionColors = groupActionColorsFor(group.color, group.id, colorScheme);
  const actionButtonStyle =
    process.env.EXPO_OS === "ios" && actionRowWidth !== undefined
      ? { width: Math.max(0, (actionRowWidth - actionGap) / 2) }
      : { flex: 1 };
  const outstandingMinor = memberBalances.reduce((total, member) => {
    const minor = BigInt(member.balance.minor);
    return total + (minor < 0n ? -minor : minor);
  }, 0n);
  function renderActivityItem(item: (typeof activity)[number]) {
    if (item.type === "settlement") {
      return (
        <SettlementActivityRow
          settlement={item.record}
          onPress={() =>
            openActivity({
              pathname: "/settlement/[id]",
              params: { id: item.record.id },
            })
          }
        />
      );
    }
    const expense = item.record;
    return (
      <ActivityExpenseRow
        title={expense.description}
        subtitle={expensePaymentSummary(expense.payers, expense.paymentTotal)}
        involvement={expense.viewerInvolvement}
        iconKey={expense.iconKey}
        useNameFallback={!expense.iconManuallySet}
        onPress={() => openActivity(`/expense/${expense.id}` as Href)}
      />
    );
  }
  const activitySections = activityGroups.map((dateGroup) => ({
    key: dateGroup.key,
    label: dateGroup.label,
    data: dateGroup.items.map((item) => ({
      key: `${item.type}:${item.record.id}`,
      content: renderActivityItem(item),
      nativeContent: process.env.EXPO_OS === "ios",
      ...(item.type === "expense"
        ? {
            onDelete: () => deletion.confirmDelete(item.record),
            ...(process.env.EXPO_OS === "ios" && {
              preview: expensePreview(item.record, group.name),
              onPreviewOpen: () => openActivity(`/expense/${item.record.id}` as Href),
              previewActions: expensePreviewActions(item.record.id, openActivity,
                () => deletion.confirmDelete(item.record), deletion.isPending),
            }),
            deleteLabel: `Delete ${item.record.description}`,
            deletionDisabled: deletion.isPending,
          }
        : {
            ...(!item.record.internalAfterMerge ? { onDelete: () => settlementDeletion.confirmDelete(item.record) } : {}),
            deleteLabel: "Delete payment",
            deletionDisabled: settlementDeletion.isPending,
            ...(process.env.EXPO_OS === "ios" && {
              preview: settlementPreview(item.record, group.name),
              onPress: () => openActivity({ pathname: "/settlement/[id]", params: { id: item.record.id } }),
              onPreviewOpen: () => openActivity({ pathname: "/settlement/[id]", params: { id: item.record.id } }),
              previewActions: item.record.internalAfterMerge ? [] : settlementPreviewActions(item.record,
                { type: "group", groupId: group.id }, group.currency as CurrencyCode, openActivity,
                () => settlementDeletion.confirmDelete(item.record), settlementDeletion.isPending),
            }),
          }),
    })),
  }));
  const emptyActivity =
    activity.length === 0 ? (
      <Section>
        <EmptyState
          title="No activity yet"
          message="Add the first shared cost."
        />
      </Section>
    ) : null;
  return (
    <>
      <Screen
        activityList={{
          sections: activitySections,
          ...(process.env.EXPO_OS === "ios" && {
            footer: emptyActivity ? (
              <View style={{ paddingTop: spacing.lg }}>{emptyActivity}</View>
            ) : null,
          }),
        }}
        refreshing={detail.isRefetching}
        onRefresh={() => detail.refetch()}
      >
        <View testID="group-identity-header">
          <GroupSummaryHeader
            iconKey={normalizeGroupIconKey(group.iconKey)}
            name={group.name}
            colorKey={group.id}
            color={group.color}
            imageUrl={group.imageUrl}
          />
        </View>
        <View
          style={{
            flexDirection: "row",
            gap: actionGap,
            ...(process.env.EXPO_OS === "ios" && { width: "100%" }),
          }}
          onLayout={
            process.env.EXPO_OS === "ios"
              ? (event) => {
                  const { width } = event.nativeEvent.layout;
                  if (width > 0) setActionRowWidth(width);
                }
              : undefined
          }
        >
          <View style={actionButtonStyle}>
            <PrimaryButton
              label="Add expense"
              backgroundColor={actionColors.primaryBackground}
              foregroundColor={actionColors.primaryForeground}
              onPress={() =>
                openAction({
                  pathname: "/expense/new",
                  params: { type: "group", id: group.id },
                })
              }
            />
          </View>
          <View style={actionButtonStyle}>
            <PrimaryButton
              label="Settle up"
              tone="secondary"
              backgroundColor={actionColors.secondaryBackground}
              foregroundColor={actionColors.secondaryForeground}
              onPress={() =>
                openAction({
                  pathname: "/settlement/group",
                  params: { id: group.id },
                })
              }
            />
          </View>
        </View>
        <GroupBalanceSummary
          lines={balanceLines}
          currency={group.currency as CurrencyCode}
          totalMinor={outstandingMinor}
          accessibilityLabel={`${group.name} members and balances`}
          onPress={() => openAction(`/groups/${group.id}/settings`)}
        />
        {process.env.EXPO_OS !== "ios" ? emptyActivity : null}
      </Screen>
      {header}
    </>
  );
}
