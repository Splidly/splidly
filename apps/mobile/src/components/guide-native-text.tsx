import { Host, Text } from "@expo/ui";
import { StyleSheet, useWindowDimensions, View, type TextProps } from "react-native";
import { profileTextModifiers } from "./profile-native";

export function GuideNativeText({ children, style, testID, accessibilityRole, accessibilityLabel, accessibilityLiveRegion, compact = false }: Omit<TextProps, "selectable"> & { compact?: boolean }) {
  const { fontScale } = useWindowDimensions();
  const text = StyleSheet.flatten(style) ?? {};
  const scale = process.env.EXPO_OS === "ios" ? fontScale : 1;
  return <View accessibilityRole={accessibilityRole} accessibilityLabel={accessibilityLabel} accessibilityLiveRegion={accessibilityLiveRegion} style={compact ? { flexShrink: 1 } : { alignSelf: "stretch" }}>
    <Host matchContents={compact ? true : { vertical: true }} ignoreSafeArea="all" style={compact ? undefined : { alignSelf: "stretch" }}>
      <Text {...(testID ? { testID } : {})} modifiers={profileTextModifiers} textStyle={{
        ...(text.color ? { color: text.color as string } : {}),
        fontSize: (text.fontSize ?? 17) * scale,
        ...(text.lineHeight ? { lineHeight: text.lineHeight * scale } : {}),
        fontWeight: (text.fontWeight ?? "400") as "400" | "500" | "600" | "700",
        ...(text.letterSpacing !== undefined ? { letterSpacing: text.letterSpacing } : {}),
        ...(text.textAlign === "left" || text.textAlign === "right" || text.textAlign === "center" ? { textAlign: text.textAlign } : {}),
      }}>{String(children ?? "")}</Text>
    </Host>
  </View>;
}
