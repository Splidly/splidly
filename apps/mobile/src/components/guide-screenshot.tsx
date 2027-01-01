import { Image } from "expo-image";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { guideImageSize, type GuideScreenshotSource } from "../lib/expense-guide";

// Render a viewport over the original asset, keeping annotations separate.
export function GuideScreenshot({ step, highlightColor = "#675AE5" }: { step: GuideScreenshotSource & { title: string }; highlightColor?: string }) {
  const [width, setWidth] = useState(0);
  const scale = width / step.crop.width;
  const imageSize = step.imageSize ?? guideImageSize;
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={`Example screen: ${step.title}. The control is highlighted.`}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      style={[styles.viewport, { aspectRatio: step.crop.width / step.crop.height }]}
      testID="guide-screenshot"
    >
      {width > 0 ? (
        <View pointerEvents="none" accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <Image
            source={step.image}
            contentFit="fill"
            transition={0}
            style={{
              position: "absolute",
              width: imageSize.width * scale,
              height: imageSize.height * scale,
              left: -step.crop.x * scale,
              top: -step.crop.y * scale,
            }}
          />
          <View style={[styles.highlight, {
            borderColor: highlightColor,
            left: (step.highlight.x - step.crop.x) * scale,
            top: (step.highlight.y - step.crop.y) * scale,
            width: step.highlight.width * scale,
            height: step.highlight.height * scale,
          }]} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  viewport: { width: "100%", overflow: "hidden", borderRadius: 20, backgroundColor: "#F2F2F7" },
  highlight: { position: "absolute", borderWidth: 2, borderColor: "#675AE5", borderRadius: 14 },
});
