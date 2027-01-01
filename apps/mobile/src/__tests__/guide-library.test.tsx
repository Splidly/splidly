import { fireEvent, render } from "@testing-library/react-native";
import { View } from "react-native";
import { GuideLibrary } from "../components/guide-library";
import { guideTopics } from "../lib/guide-topics";

const mockPush = jest.fn();
jest.mock("../lib/use-push-once", () => ({ usePushOnce: () => mockPush }));
jest.mock("../components/ui", () => {
  const { Pressable, Text, View } = require("react-native");
  return {
    Screen: ({ children, activityList }: {
      children: React.ReactNode;
      activityList?: { sections: { data: { key: string; settings: { title: string }; onPress: () => void }[] }[] };
    }) => (
      <View>
        {children}
        {activityList?.sections.flatMap((section) => section.data.map((row) => (
          <Pressable key={row.key} onPress={row.onPress}><Text selectable={false}>{row.settings.title}</Text></Pressable>
        )))}
      </View>
    ),
  };
});
jest.mock("../components/profile-settings", () => {
  const { Pressable, Text, View } = require("react-native");
  return {
    ProfileSection: ({ children }: { children: React.ReactNode }) => <View>{children}</View>,
    ProfileSettingRow: ({ title, onPress }: { title: string; onPress: () => void }) => (
      <Pressable onPress={onPress}><Text selectable={false}>{title}</Text></Pressable>
    ),
  };
});

it("opens each task directly from the guide library with its matching topic ID", async () => {
  const view = await render(<View><GuideLibrary /></View>);
  expect(new Set(guideTopics.map((topic) => topic.id)).size).toBe(guideTopics.length);
  for (const topic of guideTopics) {
    expect(topic.steps.length).toBeGreaterThan(0);
    await fireEvent.press(view.getByText(topic.title));
    expect(mockPush).toHaveBeenLastCalledWith({ pathname: "/guide/[topic]", params: { topic: topic.id } });
  }
});
