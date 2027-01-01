import { requireNativeView } from "expo";
import { useState, type ComponentType } from "react";
import { Pressable, StyleSheet, View, type NativeSyntheticEvent } from "react-native";

type IndicatorProps = {
  page: number;
  count: number;
  activeColor: string;
  inactiveColor: string;
  disabled: boolean;
};

type NativeIndicatorProps = IndicatorProps & {
  onPageChange: (event: NativeSyntheticEvent<{ page: number }>) => void;
  style: typeof styles.control;
};

let NativeIndicator: ComponentType<NativeIndicatorProps> | undefined;

export function GuidePageControl({ onChange, ...props }: IndicatorProps & { onChange: (page: number) => void }) {
  if (
    process.env.EXPO_OS === "ios" &&
    globalThis.expo?.getViewConfig("SplidlySwipe", "GuidePageControlView")
  ) {
    NativeIndicator ??= requireNativeView<NativeIndicatorProps>("SplidlySwipe", "GuidePageControlView");
    return <NativeIndicator {...props} style={styles.control} onPageChange={(event) => onChange(event.nativeEvent.page)} />;
  }
  return <GuidePageDots {...props} onChange={onChange} />;
}

function GuidePageDots({ page, count, activeColor, inactiveColor, disabled, onChange }: IndicatorProps & { onChange: (page: number) => void }) {
  const [width, setWidth] = useState(0);
  function move(direction: number) {
    onChange(Math.max(0, Math.min(count - 1, page + direction)));
  }

  return (
    <Pressable
      accessibilityRole="adjustable"
      accessibilityLabel="Guide page"
      accessibilityValue={{ min: 1, max: count, now: page + 1 }}
      accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
      onAccessibilityAction={({ nativeEvent }) => move(nativeEvent.actionName === "increment" ? 1 : -1)}
      disabled={disabled}
      onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}
      onPress={({ nativeEvent }) => move(nativeEvent.locationX < width / 2 ? -1 : 1)}
      style={styles.fallbackControl}
    >
      <View pointerEvents="none" style={styles.dots} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {Array.from({ length: count }, (_, index) => (
          <View key={index} testID={`guide-dot-${index}`}
            style={[styles.dot, { width: index === page ? 23 : 7, backgroundColor: index === page ? activeColor : inactiveColor }]} />
        ))}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  control: { flex: 1, height: 48, justifyContent: "center" },
  fallbackControl: { flexShrink: 1, height: 48, justifyContent: "center" },
  dots: { flexDirection: "row", gap: 7, alignItems: "center" },
  dot: { height: 7, borderRadius: 10 },
});
