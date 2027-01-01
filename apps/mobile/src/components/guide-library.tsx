import { guideSections } from "../lib/guide-topics";
import { usePushOnce } from "../lib/use-push-once";
import { ProfileSection, ProfileSettingRow } from "./profile-settings";
import { Screen } from "./ui";

export function GuideLibrary() {
  const push = usePushOnce();

  if (process.env.EXPO_OS === "ios") {
    return (
      <Screen activityList={{ sections: guideSections.map((section) => ({
        key: section.title, label: section.title, nativeHeader: true,
        data: section.topics.map((topic) => ({
          key: topic.id, content: null, nativeContent: true,
          settings: {
            title: topic.title, subtitle: topic.subtitle, symbol: topic.symbol,
            identity: false, enabled: true, destructive: false, showsDisclosure: true,
          },
          onPress: () => push({ pathname: "/guide/[topic]", params: { topic: topic.id } }),
        })),
      })) }} />
    );
  }

  return (
    <Screen>
      {guideSections.map((section) => (
        <ProfileSection key={section.title} title={section.title}>
          {section.topics.map((topic, index) => (
            <ProfileSettingRow key={topic.id} title={topic.title} subtitle={topic.subtitle} icon={topic.icon}
              divider={index > 0}
              onPress={() => push({ pathname: "/guide/[topic]", params: { topic: topic.id } })} />
          ))}
        </ProfileSection>
      ))}
    </Screen>
  );
}
