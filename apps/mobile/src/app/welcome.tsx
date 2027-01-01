import { router } from "expo-router";
import { useCallback } from "react";
import { WelcomeGuide } from "../components/welcome-guide";
import { pendingInvite } from "../lib/pending-invite";
import { welcomeSteps } from "../lib/welcome-steps";

export default function WelcomeScreen() {
  const finish = useCallback(async () => {
    const token = await pendingInvite.get();
    router.replace(token ? `/invite/${token}` : "/(tabs)/friends");
  }, []);

  return <WelcomeGuide steps={welcomeSteps} introduction onComplete={finish} />;
}
