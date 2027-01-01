import { Redirect, router, useLocalSearchParams } from "expo-router";
import { WelcomeGuide } from "../../components/welcome-guide";
import { guideTopics } from "../../lib/guide-topics";

export default function GuideTopicScreen() {
  const { topic } = useLocalSearchParams<{ topic: string }>();
  const guide = guideTopics.find((entry) => entry.id === topic);
  if (!guide) return <Redirect href="/guide" />;

  return (
    <WelcomeGuide key={guide.id} steps={guide.steps} replay onComplete={async () => {
      if (router.canGoBack()) router.back();
      else router.replace("/guide");
    }} />
  );
}
