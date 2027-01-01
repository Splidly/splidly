import type { ScrollViewInstance } from "react-native";
import type { TextInputInstance } from "react-native";
import { useState } from "react";
import { act, fireEvent, render } from "@testing-library/react-native";
import { HeaderHeightContext } from "expo-router/build/react-navigation/elements/Header/HeaderHeightContext";
import { Keyboard, StyleSheet, Text, type ScrollView, type TextInput } from "react-native";
import { SafeAreaInsetsContext } from "react-native-safe-area-context";
import {
  CollectionScreen,
  EmptyState,
  ErrorState,
  Field,
  Screen,
  Section,
  SectionFooter,
  useKeyboardFocusScroll,
} from "./ui";
import { SERVER_UNAVAILABLE_MESSAGE } from "../lib/network";
import { spacing } from "../theme";

it("keeps section headings and footers non-selectable on sheet surfaces", async () => {
  const view = await render(
    <Section title="Members" footer="Member actions" surface="sheet">
      <SectionFooter>All settled</SectionFooter>
    </Section>,
  );
  expect(view.getByText("Members").props.selectable).toBe(false);
  expect(view.getByText("Member actions").props.selectable).toBe(false);
  expect(view.getByText("All settled").props.selectable).toBe(false);
});

function ControlledField() {
  const [value, setValue] = useState("");
  return (
    <Field label="Description" value={value} onChangeText={setValue} />
  );
}

describe("useKeyboardFocusScroll", () => {
  it("scrolls only when the focused input is covered by the keyboard", async () => {
    const scrollTo = jest.fn();
    const inputY = { current: 100 };
    const input = {
      measureInWindow: (callback: (x: number, y: number, width: number, height: number) => void) =>
        callback(0, inputY.current, 100, 34),
    } as unknown as TextInputInstance;
    const scrollView = {
      getNativeScrollRef: () => ({
        measureInWindow: (callback: (x: number, y: number, width: number, height: number) => void) =>
          callback(0, 0, 400, 700),
      }),
      scrollTo,
    } as unknown as ScrollViewInstance;
    const scrollRef = { current: scrollView };
    let controls!: ReturnType<typeof useKeyboardFocusScroll>;
    function Probe() {
      controls = useKeyboardFocusScroll(scrollRef, 104);
      return null;
    }
    const metrics = jest.spyOn(Keyboard, "metrics").mockReturnValue({
      screenX: 0,
      screenY: 500,
      width: 400,
      height: 300,
    });
    try {
      await render(<Probe />);
      await act(async () => {
        controls.focusInput(input);
        controls.revealFocusedInput();
      });
      expect(scrollTo).not.toHaveBeenCalled();

      inputY.current = 450;
      controls.onScroll({ nativeEvent: { contentOffset: { y: 20 } } } as Parameters<typeof controls.onScroll>[0]);
      await act(async () => controls.revealFocusedInput());
      expect(scrollTo).toHaveBeenCalledWith({ y: 108, animated: true });
    } finally {
      metrics.mockRestore();
    }
  });
});

describe("EmptyState", () => {
  it("renders an accessible title and explanation", async () => {
    const view = await render(
      <EmptyState
        title="No friends yet"
        message="Share an invite to get started."
      />,
    );
    expect(view.getByLabelText("Splidly app icon")).toBeTruthy();
    expect(view.getByText("No friends yet")).toBeTruthy();
    expect(view.getByText("Share an invite to get started.")).toBeTruthy();
  });

  it("never enables text selection in shared display states", async () => {
    const view = await render(
      <>
        <EmptyState title="Nothing here" message="Try again later." />
        <ErrorState message="Could not load" />
      </>,
    );

    expect(
      view.container.queryAll((instance) => instance.props.selectable === true),
    ).toHaveLength(0);
  });
});

describe("ErrorState", () => {
  it("shows a clean retryable state when the server is unavailable", async () => {
    const onRetry = jest.fn();
    const view = await render(
      <ErrorState message={SERVER_UNAVAILABLE_MESSAGE} onRetry={onRetry} />,
    );

    expect(view.getByText("Splidly is unavailable")).toBeTruthy();
    expect(view.getByText(SERVER_UNAVAILABLE_MESSAGE)).toBeTruthy();
    await fireEvent.press(view.getByText("Try Again"));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});

describe("Field", () => {
  it("preserves trailing whitespace in right-aligned text fields", async () => {
    const view = await render(<ControlledField />);
    const input = view.getByLabelText("Description");

    await fireEvent.changeText(input, "Dinner ");

    const updatedInput = view.getByLabelText("Description");
    const inputStyle = StyleSheet.flatten(updatedInput.props.style);
    expect(updatedInput.props.value).toBe("Dinner ");
    expect(inputStyle.textAlign).toBe("right");
  });

  it("keeps numeric fields right aligned", async () => {
    const view = await render(
      <Field
        label="Amount"
        value="12.34"
        onChangeText={jest.fn()}
        keyboardType="decimal-pad"
      />,
    );

    expect(
      StyleSheet.flatten(view.getByLabelText("Amount").props.style).textAlign,
    ).toBe("right");
  });

  it("supports a label-free, left-aligned name input", async () => {
    const view = await render(
      <Field
        accessibilityLabel="Group name"
        placeholder="Group name"
        value=""
        onChangeText={jest.fn()}
        style={{ textAlign: "left" }}
      />,
    );
    const input = view.getByLabelText("Group name");

    expect(input.props.placeholder).toBe("Group name");
    expect(StyleSheet.flatten(input.props.style).textAlign).toBe("left");
  });
});

describe("Screen", () => {
  it("adds keyboard clearance only while the keyboard is visible", async () => {
    const listeners = new Map<string, (event?: unknown) => void>();
    const addListener = jest
      .spyOn(Keyboard, "addListener")
      .mockImplementation((event, listener) => {
        listeners.set(event, listener as (event?: unknown) => void);
        return {
          remove: jest.fn(),
        } as unknown as ReturnType<typeof Keyboard.addListener>;
      });
    try {
      const view = await render(
        <SafeAreaInsetsContext.Provider
          value={{ top: 0, right: 0, bottom: 20, left: 0 }}
        >
          <Screen>
            <Text>Form content</Text>
          </Screen>
        </SafeAreaInsetsContext.Provider>,
      );
      const findScrollView = () =>
        view.container.queryAll(
          (instance) =>
            instance.props.contentInsetAdjustmentBehavior === "automatic",
        )[0];
      const scrollView = findScrollView();
      if (!scrollView) throw new Error("ScrollView was not rendered");
      await fireEvent(scrollView, "layout", {
        nativeEvent: { layout: { height: 800 } },
      });

      await act(async () => {
        listeners.get("keyboardDidShow")?.({
          endCoordinates: { height: 300 },
        });
      });
      expect(
        StyleSheet.flatten(findScrollView()?.props.contentContainerStyle)
          .paddingBottom,
      ).toBe(300);

      await act(async () => {
        listeners.get("keyboardDidHide")?.();
      });
      expect(
        StyleSheet.flatten(findScrollView()?.props.contentContainerStyle)
          .paddingBottom,
      ).toBeUndefined();
    } finally {
      addListener.mockRestore();
    }
  });

  it("lets the native navigator own insets without flex-created scroll space", async () => {
    const view = await render(
      <SafeAreaInsetsContext.Provider
        value={{ top: 0, right: 0, bottom: 20, left: 0 }}
      >
        <Screen>
          <Text>Content</Text>
        </Screen>
      </SafeAreaInsetsContext.Provider>,
    );
    const [scrollView] = view.container.queryAll(
      (instance) =>
        instance.props.contentInsetAdjustmentBehavior === "automatic",
    );
    expect(scrollView).toBeDefined();
    expect(scrollView?.props.contentInsetAdjustmentBehavior).toBe("automatic");
    expect(scrollView?.props.automaticallyAdjustKeyboardInsets).toBeUndefined();
    expect(scrollView?.props.alwaysBounceVertical).toBe(true);
    expect(scrollView?.props.onLayout).toEqual(expect.any(Function));

    if (!scrollView) throw new Error("ScrollView was not rendered");
    await fireEvent(scrollView, "layout", {
      nativeEvent: { layout: { height: 800 } },
    });
    const [resizedScrollView] = view.container.queryAll(
      (instance) =>
        instance.props.contentInsetAdjustmentBehavior === "automatic",
    );
    const contentStyle = StyleSheet.flatten(
      resizedScrollView?.props.contentContainerStyle,
    );
    expect(contentStyle.flexGrow).toBeUndefined();
    expect(contentStyle.minHeight).toBe(780);
    expect(contentStyle.paddingBottom).toBeUndefined();

    if (!resizedScrollView) throw new Error("ScrollView was not resized");
    await fireEvent(resizedScrollView, "contentSizeChange", 400, 1000);
    const [overflowingScrollView] = view.container.queryAll(
      (instance) =>
        instance.props.contentInsetAdjustmentBehavior === "automatic",
    );
    const overflowingContentStyle = StyleSheet.flatten(
      overflowingScrollView?.props.contentContainerStyle,
    );
    expect(overflowingContentStyle.paddingBottom).toBe(16);
  });

  it("forwards scroll events without changing native inset ownership", async () => {
    const onScroll = jest.fn();
    const view = await render(
      <SafeAreaInsetsContext.Provider
        value={{ top: 0, right: 0, bottom: 20, left: 0 }}
      >
        <Screen onScroll={onScroll}>
          <Text>Content</Text>
        </Screen>
      </SafeAreaInsetsContext.Provider>,
    );
    const [scrollView] = view.container.queryAll(
      (instance) =>
        instance.props.contentInsetAdjustmentBehavior === "automatic",
    );

    expect(scrollView?.props.onScroll).toBe(onScroll);
    expect(scrollView?.props.scrollEventThrottle).toBe(16);
    expect(scrollView?.props.contentInsetAdjustmentBehavior).toBe("automatic");
  });

  it("uses the elevated sheet background without changing scroll behavior", async () => {
    const view = await render(
      <SafeAreaInsetsContext.Provider
        value={{ top: 0, right: 0, bottom: 0, left: 0 }}
      >
        <Screen background="sheet">
          <Text>Sheet content</Text>
        </Screen>
      </SafeAreaInsetsContext.Provider>,
    );
    const [scrollView] = view.container.queryAll(
      (instance) =>
        instance.props.contentInsetAdjustmentBehavior === "automatic",
    );

    expect(StyleSheet.flatten(scrollView?.props.style).backgroundColor).toBe(
      process.env.EXPO_OS === "android" ? "#F2F2F7" : "#FFFFFF",
    );
    expect(scrollView?.props.contentInsetAdjustmentBehavior).toBe("automatic");
    expect(scrollView?.props.alwaysBounceVertical).toBe(true);
  });

  it("clears native form-sheet chrome only when content overflows", async () => {
    const view = await render(
      <SafeAreaInsetsContext.Provider
        value={{ top: 0, right: 0, bottom: 34, left: 0 }}
      >
        <Screen background="sheet" formSheetBottomClearance>
          <Text>Sheet content</Text>
        </Screen>
      </SafeAreaInsetsContext.Provider>,
    );
    const findScrollView = () =>
      view.container.queryAll(
        (instance) =>
          instance.props.contentInsetAdjustmentBehavior === "automatic",
      )[0];
    const scrollView = findScrollView();
    if (!scrollView) throw new Error("ScrollView was not rendered");

    await fireEvent(scrollView, "layout", {
      nativeEvent: { layout: { height: 800 } },
    });
    expect(
      StyleSheet.flatten(findScrollView()?.props.contentContainerStyle)
        .paddingBottom,
    ).toBeUndefined();

    const resizedScrollView = findScrollView();
    if (!resizedScrollView) throw new Error("ScrollView was not resized");
    await fireEvent(resizedScrollView, "contentSizeChange", 400, 1000);
    const overflowingScrollView = findScrollView();
    const overflowingStyle = StyleSheet.flatten(
      overflowingScrollView?.props.contentContainerStyle,
    );

    expect(overflowingStyle.paddingBottom).toBe(50);
    expect(
      overflowingScrollView?.props.contentInsetAdjustmentBehavior,
    ).toBe("automatic");
  });

  it("removes the native top inset from headerless viewport fill", async () => {
    const view = await render(
      <SafeAreaInsetsContext.Provider
        value={{ top: 44, right: 0, bottom: 20, left: 0 }}
      >
        <Screen accountForTopInset bounces={false}>
          <Text>Headerless content</Text>
        </Screen>
      </SafeAreaInsetsContext.Provider>,
    );
    const [scrollView] = view.container.queryAll(
      (instance) =>
        instance.props.contentInsetAdjustmentBehavior === "automatic",
    );
    if (!scrollView) throw new Error("ScrollView was not rendered");

    await fireEvent(scrollView, "layout", {
      nativeEvent: { layout: { height: 800 } },
    });
    const [resizedScrollView] = view.container.queryAll(
      (instance) =>
        instance.props.contentInsetAdjustmentBehavior === "automatic",
    );
    const contentStyle = StyleSheet.flatten(
      resizedScrollView?.props.contentContainerStyle,
    );

    expect(contentStyle.minHeight).toBe(736);
    expect(resizedScrollView?.props.bounces).toBe(false);
    expect(resizedScrollView?.props.scrollEnabled).toBeUndefined();
  });

  it("removes the measured native header from an underlapping viewport fill", async () => {
    const view = await render(
      <HeaderHeightContext.Provider value={120}>
        <SafeAreaInsetsContext.Provider
          value={{ top: 44, right: 0, bottom: 20, left: 0 }}
        >
          <Screen underlapsHeader>
            <Text>Underlapping content</Text>
          </Screen>
        </SafeAreaInsetsContext.Provider>
      </HeaderHeightContext.Provider>,
    );
    const [scrollView] = view.container.queryAll(
      (instance) =>
        instance.props.contentInsetAdjustmentBehavior === "automatic",
    );
    if (!scrollView) throw new Error("ScrollView was not rendered");

    await fireEvent(scrollView, "layout", {
      nativeEvent: { layout: { height: 800 } },
    });
    const [resizedScrollView] = view.container.queryAll(
      (instance) =>
        instance.props.contentInsetAdjustmentBehavior === "automatic",
    );
    const contentStyle = StyleSheet.flatten(
      resizedScrollView?.props.contentContainerStyle,
    );

    expect(contentStyle.minHeight).toBe(process.env.EXPO_OS === "android" ? 780 : 660);
    expect(contentStyle.paddingBottom).toBeUndefined();
  });

  it("reserves a fixed overlay without creating short-screen scroll space", async () => {
    const view = await render(
      <HeaderHeightContext.Provider value={0}>
        <SafeAreaInsetsContext.Provider
          value={{ top: 0, right: 0, bottom: 20, left: 0 }}
        >
          <Screen
            bottomOverlay={<Text>Progress</Text>}
            bottomOverlayHeight={88}
          >
            <Text>Short content</Text>
          </Screen>
        </SafeAreaInsetsContext.Provider>
      </HeaderHeightContext.Provider>,
    );
    const [scrollView] = view.container.queryAll(
      (instance) =>
        instance.props.contentInsetAdjustmentBehavior === "automatic",
    );
    if (!scrollView) throw new Error("ScrollView was not rendered");

    await fireEvent(scrollView, "layout", {
      nativeEvent: { layout: { height: 800 } },
    });
    const [resizedScrollView] = view.container.queryAll(
      (instance) =>
        instance.props.contentInsetAdjustmentBehavior === "automatic",
    );
    const shortStyle = StyleSheet.flatten(
      resizedScrollView?.props.contentContainerStyle,
    );
    const overlayStyle = StyleSheet.flatten(
      view.getByTestId("screen-bottom-overlay").props.style,
    );

    expect(shortStyle.minHeight).toBe(780);
    expect(shortStyle.paddingBottom).toBe(88);
    expect(overlayStyle.height).toBe(108);
    expect(overlayStyle.paddingHorizontal).toBe(16);
    expect(overlayStyle.paddingBottom).toBe(20);

    if (!resizedScrollView) throw new Error("ScrollView was not resized");
    await fireEvent(resizedScrollView, "contentSizeChange", 400, 1000);
    const [overflowingScrollView] = view.container.queryAll(
      (instance) =>
        instance.props.contentInsetAdjustmentBehavior === "automatic",
    );
    const overflowingStyle = StyleSheet.flatten(
      overflowingScrollView?.props.contentContainerStyle,
    );
    expect(overflowingStyle.paddingBottom).toBe(104);
  });

  it("puts a fixed footer outside the scroll view and counts its safe area only once", async () => {
    const view = await render(
      <SafeAreaInsetsContext.Provider value={{ top: 0, right: 0, bottom: 20, left: 0 }}>
        <Screen fixedFooter={<Text selectable={false}>Weiter</Text>}>
          <Text selectable={false}>Slide content</Text>
        </Screen>
      </SafeAreaInsetsContext.Provider>,
    );
    const findScrollView = () => view.container.queryAll(
      (node) => node.props.contentInsetAdjustmentBehavior === "automatic",
    )[0]!;
    expect(findScrollView().queryAll((node) => node.props.children === "Weiter")).toHaveLength(0);
    const footer = view.getByTestId("screen-fixed-footer");
    expect(footer.queryAll((node) => node.props.children === "Weiter").length).toBeGreaterThan(0);
    expect(StyleSheet.flatten(footer.props.style).paddingBottom).toBe(20);

    await fireEvent(findScrollView(), "layout", { nativeEvent: { layout: { height: 600 } } });
    await fireEvent(findScrollView(), "contentSizeChange", 400, 600);
    const contentStyle = () => StyleSheet.flatten(findScrollView().props.contentContainerStyle);
    expect(contentStyle().minHeight).toBe(600);
    expect(contentStyle().paddingBottom).toBeUndefined();

    await fireEvent(findScrollView(), "contentSizeChange", 400, 700);
    expect(contentStyle().paddingBottom).toBe(spacing.md);
  });

  it("adds temporary focus clearance without changing the resting viewport fill", async () => {
    const view = await render(
      <HeaderHeightContext.Provider value={0}>
        <SafeAreaInsetsContext.Provider
          value={{ top: 0, right: 0, bottom: 20, left: 0 }}
        >
          <Screen
            bottomOverlay={<Text>Save</Text>}
            bottomOverlayHeight={88}
            transientBottomClearance={300}
          >
            <Text>Focused form</Text>
          </Screen>
        </SafeAreaInsetsContext.Provider>
      </HeaderHeightContext.Provider>,
    );
    const [scrollView] = view.container.queryAll(
      (instance) =>
        instance.props.contentInsetAdjustmentBehavior === "automatic",
    );
    if (!scrollView) throw new Error("ScrollView was not rendered");

    await fireEvent(scrollView, "layout", {
      nativeEvent: { layout: { height: 800 } },
    });
    const [resizedScrollView] = view.container.queryAll(
      (instance) =>
        instance.props.contentInsetAdjustmentBehavior === "automatic",
    );
    const contentStyle = StyleSheet.flatten(
      resizedScrollView?.props.contentContainerStyle,
    );

    expect(contentStyle.minHeight).toBe(780);
    expect(contentStyle.paddingBottom).toBe(388);
  });
});

describe("CollectionScreen", () => {
  it("centers a confirmed empty state and disables its scroll gesture", async () => {
    const view = await render(
      <SafeAreaInsetsContext.Provider
        value={{ top: 0, right: 0, bottom: 20, left: 0 }}
      >
        <CollectionScreen isEmpty>
          <EmptyState title="Nothing here" message="Add your first item." />
        </CollectionScreen>
      </SafeAreaInsetsContext.Provider>,
    );
    const [scrollView] = view.container.queryAll(
      (instance) =>
        instance.props.contentInsetAdjustmentBehavior === "automatic",
    );

    expect(scrollView?.props.scrollEnabled).toBe(false);
    expect(scrollView?.props.alwaysBounceVertical).toBe(false);
    expect(scrollView?.props.bounces).toBe(false);
    expect(
      StyleSheet.flatten(scrollView?.props.contentContainerStyle)
        .justifyContent,
    ).toBe("center");
  });
});
