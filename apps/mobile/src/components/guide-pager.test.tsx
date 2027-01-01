import { fireEvent, render } from "@testing-library/react-native";
import { createRef } from "react";
import { StyleSheet, Text, View } from "react-native";
import GuidePager, { type PagerViewRef } from "./guide-pager";

it("lets slides determine the pager height and reports the native horizontal page", async () => {
  const selected = jest.fn();
  const view = await render(
    <GuidePager ref={createRef<PagerViewRef>()} width={358} scrollEnabled onPageSelected={selected}>
      <View style={{ width: 358 }}><Text selectable={false}>Short slide</Text></View>
      <View style={{ width: 358, minHeight: 900 }}><Text selectable={false}>End of a long slide</Text></View>
    </GuidePager>,
  );
  const pager = view.getByTestId("guide-pager");
  expect(pager.props.horizontal).toBe(true);
  expect(pager.props.pagingEnabled).toBe(true);
  expect(StyleSheet.flatten(pager.props.style).height).toBeUndefined();
  expect(view.getByText("End of a long slide")).toBeTruthy();
  await fireEvent(pager, "momentumScrollEnd", { nativeEvent: { contentOffset: { x: 358, y: 0 } } });
  expect(selected).toHaveBeenCalledWith(1);
});
