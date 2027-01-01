import { act, fireEvent, render, waitFor } from "@testing-library/react-native";
import { AccessibilityInfo, BackHandler, StyleSheet } from "react-native";
import { SafeAreaInsetsContext } from "react-native-safe-area-context";
import { profileNode } from "../test-utils/native-profile";
import { expenseGuideSteps } from "../lib/expense-guide";
import { WelcomeGuide } from "../components/welcome-guide";

let now = 1000;
const mockSetPage = jest.fn();
const mockSetPageWithoutAnimation = jest.fn();
jest.mock("../components/guide-pager", () => {
  const React = require("react");
  const { View } = require("react-native");
  return { __esModule: true, default: React.forwardRef(({ children, ...props }: { children: React.ReactNode }, ref: React.Ref<unknown>) => {
    React.useImperativeHandle(ref, () => ({ setPage: mockSetPage, setPageWithoutAnimation: mockSetPageWithoutAnimation }));
    return <View {...props} testID="guide-pager">{children}</View>;
  }) };
});
jest.mock("@expo/ui/jetpack-compose", () => {
  const actual = jest.requireActual("@expo/ui/jetpack-compose");
  const { View } = require("react-native");
  return { ...actual, Host: ({ children, ...props }: { children: React.ReactNode }) => <View {...props}>{children}</View> };
});
jest.mock("expo-router", () => {
  const { Pressable, View } = require("react-native");
  return {
    Stack: {
      Screen: ({ options }: { options: { headerLeft?: () => React.ReactNode } }) => (
        <View testID="guide-native-options" options={options}>{options.headerLeft?.()}</View>
      ),
      Toolbar: Object.assign(
        ({ children, placement }: { children: React.ReactNode; placement: string }) => (
          <View testID={`guide-toolbar-${placement}`}>{children}</View>
        ),
        {
          Button: (props: object) => <Pressable {...props} accessibilityRole="button" />,
          View: (props: object) => <View {...props} testID="guide-toolbar-view" />,
        },
      ),
    },
    useFocusEffect: (callback: () => void) => {
      const { useEffect } = require("react");
      useEffect(callback, [callback]);
    },
  };
});

beforeEach(() => {
  now = 1000;
  jest.spyOn(globalThis.expo, "getViewConfig").mockReturnValue({ validAttributes: {}, directEventTypes: {} });
  mockSetPage.mockClear();
  mockSetPageWithoutAnimation.mockClear();
  jest.spyOn(Date, "now").mockImplementation(() => now);
  jest.spyOn(AccessibilityInfo, "announceForAccessibility").mockImplementation(() => {});
  jest.spyOn(AccessibilityInfo, "isReduceMotionEnabled").mockResolvedValue(false);
});
afterEach(() => jest.restoreAllMocks());

async function fixture(complete = jest.fn(async () => {}), replay = false) {
  const view = await render(<SafeAreaInsetsContext.Provider value={{ top: 24, bottom: 34, left: 0, right: 0 }}>
    <WelcomeGuide onComplete={complete} replay={replay} />
  </SafeAreaInsetsContext.Provider>);
  await fireEvent(view.getByTestId("guide-pager-container"), "layout", { nativeEvent: { layout: { width: 358, height: 560 } } });
  return view;
}

type Rendered = Awaited<ReturnType<typeof fixture>>;
async function next(view: Rendered) {
  now += 500;
  await fireEvent.press(view.getByTestId("guide-continue"));
}
async function swipe(view: Rendered, index: number) {
  await act(async () => view.getByTestId("guide-pager").props.onPageSelected(index));
}

it("uses native horizontal paging with a single scroll surface for the whole slide", async () => {
  const view = await fixture();
  expect(view.getByTestId("guide-pager").props.width).toBe(358);
  expect(view.getByTestId("guide-pager").props.onPageSelected).toEqual(expect.any(Function));
  expect(view.getByTestId("guide-native-options").props.options).toMatchObject({
    headerShown: true,
    headerTransparent: false,
    headerBackVisible: false,
  });
  if (process.env.EXPO_OS === "ios") {
    expect(view.getByTestId("guide-toolbar-view").props.hidesSharedBackground).toBe(true);
  }
  const close = view.getByRole("button", { name: "Close guide" });
  expect(view.getByTestId("guide-toolbar-right").queryAll((node) => node === close || node.props.accessibilityLabel === "Close guide").length).toBeGreaterThan(0);
  const vertical = view.getByTestId("guide-slide-scroll");
  expect(vertical.queryAll((node) => node.props.testID === "guide-slide-visual").length).toBeGreaterThan(0);
  expect(vertical.queryAll((node) => node.props.testID === "guide-slide-copy").length).toBeGreaterThan(0);
  expect(view.getByTestId("screen-fixed-footer").queryAll((node) => node.props.testID === "guide-continue").length).toBeGreaterThan(0);
  expect(vertical.props).toMatchObject({
    contentInsetAdjustmentBehavior: "never",
    nestedScrollEnabled: true,
    directionalLockEnabled: true,
    alwaysBounceVertical: false,
    bounces: true,
    overScrollMode: "auto",
    showsVerticalScrollIndicator: true,
  });
  expect(vertical.props.scrollEnabled).not.toBe(false);
  expect(vertical.props.contentOffset).toBeUndefined();
  expect(vertical.props.automaticallyAdjustKeyboardInsets).toBeUndefined();
  const texts = view.container.queryAll((node) => typeof node.type === "string" && typeof node.props.children === "string");
  for (const text of texts.filter((node) => node.type.includes("Text"))) expect(text.props.selectable).toBe(false);
});

it("keeps the artwork and text layout stable on short and narrow viewports", async () => {
  const view = await fixture();
  const visualStyle = view.getByTestId("guide-slide-visual").props.style;
  const copyStyle = view.getByTestId("guide-slide-copy").props.style;
  await fireEvent(view.getByTestId("guide-pager-container"), "layout", { nativeEvent: { layout: { width: 300, height: 290 } } });
  expect(view.getByTestId("guide-slide-visual").props.style).toEqual(visualStyle);
  expect(view.getByTestId("guide-slide-copy").props.style).toEqual(copyStyle);
  expect(view.getByTestId("guide-slide-scroll").props.scrollEnabled).not.toBe(false);
});

it("keeps swiping, page dots and buttons in sync and saves completion only at the end", async () => {
  const complete = jest.fn(async () => {});
  const view = await fixture(complete);
  expect(profileNode(view, "guide-progress").props.text).toBe(`1 / ${expenseGuideSteps.length}`);
  await swipe(view, 3);
  expect(profileNode(view, "guide-progress").props.text).toBe(`4 / ${expenseGuideSteps.length}`);
  expect(AccessibilityInfo.announceForAccessibility).toHaveBeenLastCalledWith(`4 of ${expenseGuideSteps.length}. Who paid?`);
  if (process.env.EXPO_OS === "ios") {
    const indicator = view.container.queryAll((node) => typeof node.type === "string" && node.props.count === expenseGuideSteps.length)[0]!;
    expect(indicator.props.page).toBe(3);
  } else {
    const activeDot = view.getByTestId("guide-dot-3", { includeHiddenElements: true });
    expect(StyleSheet.flatten(activeDot.props.style).width).toBe(23);
  }
  await next(view);
  expect(profileNode(view, "guide-progress").props.text).toBe(`5 / ${expenseGuideSteps.length}`);
  now += 500;
  await fireEvent.press(view.getByTestId("guide-back"));
  expect(profileNode(view, "guide-progress").props.text).toBe(`4 / ${expenseGuideSteps.length}`);
  expect(complete).not.toHaveBeenCalled();
  await swipe(view, expenseGuideSteps.length - 1);
  expect(view.getByText("Get started")).toBeTruthy();
  await next(view);
  expect(complete).toHaveBeenCalledTimes(1);
});

it("does not skip slides on rapid repeated presses", async () => {
  const view = await fixture();
  await fireEvent.press(view.getByTestId("guide-continue"));
  await fireEvent.press(view.getByTestId("guide-continue"));
  expect(profileNode(view, "guide-progress").props.text).toBe(`2 / ${expenseGuideSteps.length}`);
});

it("guards completion while pending and lets a failed close retry", async () => {
  let reject!: (error: Error) => void;
  const complete = jest.fn().mockImplementationOnce(() => new Promise<void>((_resolve, fail) => { reject = fail; })).mockResolvedValue(undefined);
  const view = await fixture(complete);
  await fireEvent.press(view.getByRole("button", { name: "Close guide" }));
  await fireEvent.press(view.getByRole("button", { name: "Close guide" }));
  expect(complete).toHaveBeenCalledTimes(1);
  expect(view.getByTestId("guide-pager").props.scrollEnabled).toBe(false);
  await act(async () => reject(new Error("storage")));
  await waitFor(() => expect(view.getByText("Could not close the guide. Please try again.")).toBeTruthy());
  await fireEvent.press(view.getByRole("button", { name: "Close guide" }));
  expect(complete).toHaveBeenCalledTimes(2);
});

it("retains the selected page after rotation and honors reduced motion", async () => {
  jest.mocked(AccessibilityInfo.isReduceMotionEnabled).mockResolvedValue(true);
  const view = await fixture();

  await next(view);
  expect(mockSetPageWithoutAnimation).toHaveBeenCalledWith(1);
  await fireEvent(view.getByTestId("guide-pager-container"), "layout", { nativeEvent: { layout: { width: 640, height: 320 } } });
  expect(mockSetPageWithoutAnimation).toHaveBeenLastCalledWith(1);
  expect(profileNode(view, "guide-progress").props.text).toBe(`2 / ${expenseGuideSteps.length}`);
});

it("lets a replay finish", async () => {
  const complete = jest.fn(async () => {});
  const view = await fixture(complete, true);
  await swipe(view, expenseGuideSteps.length - 1);
  expect(view.getByText("Done")).toBeTruthy();
  await next(view);
  expect(complete).toHaveBeenCalledTimes(1);
});

if (process.env.EXPO_OS === "android") {
  it("takes system Back to the previous slide and releases it on the first slide", async () => {
    const subscribe = jest.spyOn(BackHandler, "addEventListener").mockReturnValue({ remove: jest.fn() });
    const view = await fixture();
    const handler = () => subscribe.mock.calls.at(-1)![1]!;
    expect(handler()({ type: "hardwareBackPress", timeStamp: now })).toBe(false);
    await swipe(view, 3);
    await act(async () => { expect(handler()({ type: "hardwareBackPress", timeStamp: now })).toBe(true); });
    expect(profileNode(view, "guide-progress").props.text).toBe(`3 / ${expenseGuideSteps.length}`);
  });
}


it("moves the pager from the page control and keeps its selection synchronized", async () => {
  const view = await fixture();
  if (process.env.EXPO_OS === "ios") {
    const indicator = view.container.queryAll((node) => typeof node.type === "string" && node.props.count === expenseGuideSteps.length)[0]!;
    await fireEvent(indicator, "pageChange", { nativeEvent: { page: 4 } });
    expect(mockSetPageWithoutAnimation).toHaveBeenLastCalledWith(4);
    expect(profileNode(view, "guide-progress").props.text).toBe(`5 / ${expenseGuideSteps.length}`);
  } else {
    const indicator = view.getByRole("adjustable", { name: "Guide page" });
    await fireEvent(indicator, "layout", { nativeEvent: { layout: { width: 180 } } });
    await fireEvent.press(indicator, { nativeEvent: { locationX: 150 } });
    expect(mockSetPageWithoutAnimation).toHaveBeenLastCalledWith(1);
    expect(profileNode(view, "guide-progress").props.text).toBe(`2 / ${expenseGuideSteps.length}`);
  }
});
