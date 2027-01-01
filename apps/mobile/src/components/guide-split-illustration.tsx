import { splitSourceAmount } from "@splidly/shared";
import { StyleSheet, View } from "react-native";
import type { SplitIllustration } from "../lib/expense-guide";
import { GuideNativeText as GuideText } from "./guide-native-text";

type Palette = {
  caption: string;
  text: string;
  muted: string;
  accent: string;
  splitAccent: string;
  splitSurfaces: readonly [string, string];
};

const examples = {
  equal: { amounts: ["5 €", "5 €"], labels: ["Alex", "Sam"], weights: [1, 1] },
  exact: { amounts: ["8 €", "2 €"], labels: ["Alex", "Sam"] },
  percentage: { amounts: ["7 €", "3 €"], labels: ["Alex · 70%", "Sam · 30%"], weights: [70, 30] },
  shares: { amounts: ["6 €", "4 €"], labels: ["Alex · 3 shares", "Sam · 2 shares"] },
} as const;

const itemizedExample = [
  { id: "pizza", description: "Pizza", amountMinor: "600", participantIds: ["Alex", "Sam"] },
  { id: "drink", description: "Drink", amountMinor: "400", participantIds: ["Sam"] },
];
const itemizedTotal = 1000n;
const itemizedShares = splitSourceAmount(itemizedTotal, { mode: "itemized", items: itemizedExample });
const itemizedRows = itemizedExample.map((item) => ({
  ...item,
  shares: splitSourceAmount(BigInt(item.amountMinor), { mode: "itemized", items: [item] }),
}));

function exampleEuros(minor: bigint | string) {
  return `${Number(minor) / 100} €`;
}

function ItemizedExample({ palette }: { palette: Palette }) {
  function renderShares(shares: Map<string, bigint>) {
    return (
      <View style={styles.shareList}>
        {[...shares].map(([person, amount]) => (
          <View key={person} style={[styles.shareChip, { backgroundColor: palette.splitSurfaces[person === "Alex" ? 0 : 1] }]}>
            <View style={[styles.dot, { backgroundColor: person === "Alex" ? palette.accent : palette.splitAccent }]} />
            <GuideText compact style={[styles.name, { color: palette.text }]}>{`${person} ${exampleEuros(amount)}`}</GuideText>
          </View>
        ))}
      </View>
    );
  }

  return (
    <View style={[styles.card, { backgroundColor: palette.caption }]} testID="guide-split-example-itemized">
      <View style={styles.row}>
        <GuideText compact style={[styles.label, { color: palette.muted }]}>Bill</GuideText>
        <GuideText compact style={[styles.total, { color: palette.text }]}>{exampleEuros(itemizedTotal)}</GuideText>
      </View>
      {itemizedRows.map((item) => (
        <View key={item.id} style={styles.item}>
          <View style={styles.row}>
            <GuideText compact style={[styles.name, { color: palette.text }]}>{item.description}</GuideText>
            <GuideText compact style={[styles.amount, { color: palette.text }]}>{exampleEuros(item.amountMinor)}</GuideText>
          </View>
          {renderShares(item.shares)}
        </View>
      ))}
      <View style={[styles.item, styles.result, { borderColor: palette.splitSurfaces[0] }]}>
        <GuideText compact style={[styles.label, { color: palette.muted }]}>Total per person</GuideText>
        {renderShares(itemizedShares)}
      </View>
    </View>
  );
}

export function GuideSplitIllustration({ mode, palette }: { mode: SplitIllustration; palette: Palette }) {
  if (mode === "itemized") return <ItemizedExample palette={palette} />;
  const example = examples[mode];
  const colors = [palette.accent, palette.splitAccent];
  return (
    <View style={[styles.card, { backgroundColor: palette.caption }]} testID={`guide-split-example-${mode}`}>
      <View style={styles.row}>
        <GuideText compact style={[styles.label, { color: palette.muted }]}>Total</GuideText>
        <GuideText compact style={[styles.total, { color: palette.text }]}>10 €</GuideText>
      </View>
      {"weights" in example ? (
        <View style={styles.track} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {example.weights.map((weight, index) => (
            <View key={index} style={{ flex: weight, backgroundColor: colors[index] }} />
          ))}
        </View>
      ) : mode === "shares" ? (
        <View style={styles.tiles} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {[0, 0, 0, 1, 1].map((person, index) => (
            <View key={index} style={[styles.tile, { backgroundColor: colors[person] }]} />
          ))}
        </View>
      ) : null}
      {example.labels.map((label, index) => (
        <View key={label} style={[
          styles.row, styles.entry,
          { backgroundColor: palette.splitSurfaces[index] },
        ]}>
          <View style={styles.person}>
            <View style={[styles.dot, { backgroundColor: colors[index] }]} />
            <GuideText compact style={[styles.name, { color: palette.text }]}>{label}</GuideText>
          </View>
          <GuideText compact style={[styles.amount, { color: palette.text }]}>{example.amounts[index]}</GuideText>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { width: "100%", borderRadius: 18, padding: 14, gap: 8, boxShadow: "0px 14px 28px rgba(52, 49, 75, 0.09)" },
  row: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", columnGap: 8, rowGap: 4 },
  entry: { borderRadius: 10, paddingHorizontal: 10, paddingVertical: 7 },
  person: { flexDirection: "row", alignItems: "center", gap: 7, flexShrink: 1 },
  dot: { width: 7, height: 7, borderRadius: 4 },
  label: { fontSize: 13, fontWeight: "600" },
  total: { fontSize: 24, fontWeight: "700" },
  name: { fontSize: 14, fontWeight: "600" },
  amount: { fontSize: 16, fontWeight: "700" },
  track: { height: 12, flexDirection: "row", gap: 2, borderRadius: 6, overflow: "hidden" },
  tiles: { flexDirection: "row", gap: 5 },
  tile: { flex: 1, height: 18, borderRadius: 5 },
  item: { gap: 5 },
  result: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 8 },
  shareList: { flexDirection: "row", flexWrap: "wrap", gap: 5 },
  shareChip: { flexDirection: "row", alignItems: "center", flexShrink: 1, gap: 5, paddingHorizontal: 7, paddingVertical: 4, borderRadius: 9 },
});
