import { fireEvent, render } from "@testing-library/react-native";
import { StyleSheet } from "react-native";
import { expenseGuideSteps, guideImageSize, type ExpenseGuideStep } from "../lib/expense-guide";
import { androidGuideScreenshots } from "../lib/android-guide-screenshots";
import { guideTopics } from "../lib/guide-topics";
import { GuideScreenshot } from "./guide-screenshot";

it("keeps every highlighted control inside its crop and the original screenshot", () => {
  for (const step of guideTopics.flatMap<ExpenseGuideStep>((topic) => topic.steps)) {
    for (const screenshot of [step.image === undefined ? undefined : step, step.androidScreenshot]) {
      if (!screenshot) continue;
      const { crop, highlight, imageSize = guideImageSize } = screenshot;
      expect(crop.x).toBeGreaterThanOrEqual(0);
      expect(crop.y).toBeGreaterThanOrEqual(0);
      expect(crop.x + crop.width).toBeLessThanOrEqual(imageSize.width);
      expect(crop.y + crop.height).toBeLessThanOrEqual(imageSize.height);
      expect(highlight.x).toBeGreaterThanOrEqual(crop.x);
      expect(highlight.y).toBeGreaterThanOrEqual(crop.y);
      expect(highlight.x + highlight.width).toBeLessThanOrEqual(crop.x + crop.width);
      expect(highlight.y + highlight.height).toBeLessThanOrEqual(crop.y + crop.height);
    }
  }
});

it.each([
  { platform: "iOS", source: expenseGuideSteps.find((entry) => entry.image !== undefined)! },
  { platform: "Android", source: androidGuideScreenshots.groupsRow },
])("scales the $platform image and highlight without interactive screenshot controls", async ({ source }) => {
  const step = { ...source, title: "Open your group" };
  const view = await render(<GuideScreenshot step={step} />);
  expect(view.getByRole("image").props.accessibilityLabel).toContain("Open your group");
  await fireEvent(view.getByTestId("guide-screenshot"), "layout", { nativeEvent: { layout: { width: 320 } } });
  const image = view.container.queryAll((node) => node.props.contentFit === "fill")[0]!;
  const scale = 320 / step.crop.width;
  const imageSize = step.imageSize ?? guideImageSize;
  expect(StyleSheet.flatten(image.props.style)).toMatchObject({
    width: imageSize.width * scale,
    height: imageSize.height * scale,
    top: -step.crop.y * scale,
    left: -step.crop.x * scale,
  });
  const outline = view.container.queryAll((node) => StyleSheet.flatten(node.props.style)?.borderColor === "#675AE5")[0]!;
  expect(StyleSheet.flatten(outline.props.style)).toMatchObject({
    top: (step.highlight.y - step.crop.y) * scale,
    left: (step.highlight.x - step.crop.x) * scale,
    width: step.highlight.width * scale,
    height: step.highlight.height * scale,
  });
  expect(view.queryAllByRole("button")).toHaveLength(0);
});
