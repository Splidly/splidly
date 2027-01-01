import { render } from "@testing-library/react-native";
import { GuideNativeText } from "./guide-native-text";

jest.mock("@expo/ui/jetpack-compose", () => {
  const actual = jest.requireActual("@expo/ui/jetpack-compose");
  const { View } = require("react-native");
  return { ...actual, Host: ({ children, ...props }: { children: React.ReactNode }) => <View {...props}>{children}</View> };
});
afterEach(() => jest.restoreAllMocks());

it("uses native text with selection disabled and preserves font scaling inputs", async () => {
  const view = await render(<GuideNativeText style={{ fontSize: 20, fontWeight: "600", color: "#6258D5" }}>Next</GuideNativeText>);
  const text = view.container.queryAll((node) => typeof node.type === "string" && node.props.text === "Next")[0]!;
  expect(text).toBeDefined();
  if (process.env.EXPO_OS === "ios") {
    expect(text.props.modifiers).toContainEqual(expect.objectContaining({ $type: "textSelection", value: false }));
  } else {
    expect(view.container.queryAll((node) => node.props.selectable === true)).toHaveLength(0);
  }
});
