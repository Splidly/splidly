import { fireEvent, render, waitFor } from "@testing-library/react-native";
import { router } from "expo-router";
import { SafeAreaInsetsContext } from "react-native-safe-area-context";
import IndexScreen from "../app/index";
import WelcomeScreen from "../app/welcome";
import { pendingInvite } from "../lib/pending-invite";

let mockOnline = true;
const mockSession = { data: null, isPending: false, error: null };
const mockProfile = { data: undefined, isPending: false, error: null };
const mockCancel = { mutateAsync: jest.fn() };
jest.mock("@tanstack/react-query", () => ({ useQueryClient: () => ({ clear: jest.fn() }) }));
jest.mock("expo-router", () => ({
  Stack: { Screen: () => null },
  router: { replace: jest.fn(), push: jest.fn() },
  useFocusEffect: (callback: () => void) => {
    const { useEffect } = require("react");
    useEffect(callback, [callback]);
  },
}));
jest.mock("../lib/pending-invite", () => ({ pendingInvite: { get: jest.fn() } }));
jest.mock("../components/welcome-guide", () => ({ WelcomeGuide: ({ onComplete, steps }: {
  onComplete: () => void; steps: readonly { title: string }[];
}) => {
  const { Pressable, Text, View } = require("react-native");
  return <View>
    {steps.map((step) => <Text key={step.title} selectable={false}>{step.title}</Text>)}
    <Pressable onPress={onComplete}><Text selectable={false}>Skip introduction</Text></Pressable>
  </View>;
} }));
jest.mock("../lib/auth-client", () => ({ authClient: { useSession: () => mockSession } }));
jest.mock("../lib/connectivity", () => ({ useConnectivity: () => ({ isOnline: mockOnline }) }));
jest.mock("../lib/trpc", () => ({ api: { profile: {
  me: { useQuery: () => mockProfile },
  deleteAccount: { useMutation: () => mockCancel },
} } }));

function fixture() {
  return <SafeAreaInsetsContext.Provider value={{ top: 0, bottom: 0, left: 0, right: 0 }}><IndexScreen /></SafeAreaInsetsContext.Provider>;
}

beforeEach(() => {
  jest.clearAllMocks();
  mockOnline = true;
  jest.mocked(pendingInvite.get).mockResolvedValue(null);
});

it("opens sign-in directly on ordinary startup", async () => {
  await render(fixture());
  await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/sign-in"));
  expect(router.push).not.toHaveBeenCalled();
});

it("keeps the loading screen when startup is offline", async () => {
  mockOnline = false;
  await render(fixture());
  expect(router.replace).not.toHaveBeenCalled();
});

it.each([[null, "/(tabs)/friends"], ["group-token", "/invite/group-token"]])(
  "continues the short introduction to the right destination for invite %s",
  async (token, destination) => {
    jest.mocked(pendingInvite.get).mockResolvedValue(token);
    const view = await render(<WelcomeScreen />);
    expect(view.getByText("Welcome to Splidly")).toBeTruthy();
    expect(view.getByText("Open the guide anytime")).toBeTruthy();
    await fireEvent.press(view.getByText("Skip introduction"));
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith(destination));
  },
);
