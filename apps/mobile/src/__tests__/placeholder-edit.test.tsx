import { fireEvent, render } from "@testing-library/react-native";
import { Alert } from "react-native";
import { SafeAreaInsetsContext } from "react-native-safe-area-context";
import PlaceholderScreen from "../app/(tabs)/groups/[id]/placeholder";

const mockRename = jest.fn();
const mockPush = jest.fn();
let mockOpenBalance = false;

jest.mock("expo-router", () => ({
  router: { back: jest.fn(), push: (...args: unknown[]) => mockPush(...args) },
  useLocalSearchParams: () => ({ id: "group-1", userId: "placeholder:guest" }),
  Stack: { Screen: ({ options }: { options: { headerRight?: () => React.ReactNode } }) => options.headerRight?.() ?? null },
}));

jest.mock("../lib/trpc", () => ({
  api: {
    useUtils: () => ({}),
    groups: {
      detail: {
        useQuery: () => ({
          data: {
            balanceMembers: [{
              userId: "placeholder:guest",
              displayName: "Charlie",
              isPlaceholder: true,
              owes: { minor: mockOpenBalance ? "100" : "0", currency: "EUR" },
              lent: { minor: "0", currency: "EUR" },
            }],
          },
        }),
      },
      createPlaceholder: { useMutation: () => ({}) },
      renamePlaceholder: { useMutation: () => ({ mutate: mockRename }) },
      removeMember: { useMutation: () => ({}) },
    },
  },
}));

function renderEditor() {
  return render(
    <SafeAreaInsetsContext.Provider value={{ top: 0, right: 0, bottom: 0, left: 0 }}>
      <PlaceholderScreen />
    </SafeAreaInsetsContext.Provider>,
  );
}

beforeEach(() => {
  mockRename.mockClear();
  mockPush.mockClear();
  mockOpenBalance = false;
});

it("enables the header save action after editing the name", async () => {
  const view = await renderEditor();
  const field = view.getByLabelText("Display name");
  expect(field.props.value).toBe("Charlie");
  expect(field).toHaveStyle({ textAlign: "left" });
  expect(field.props.autoFocus).toBe(false);
  expect(view.getByRole("button", { name: "Save name", disabled: true })).toBeTruthy();

  await fireEvent.changeText(field, "  Charles  ");
  await fireEvent.press(view.getByRole("button", { name: "Save name", disabled: false }));
  expect(mockRename).toHaveBeenCalledWith(
    { groupId: "group-1", userId: "placeholder:guest", displayName: "Charles" },
    expect.objectContaining({ onSuccess: expect.any(Function) }),
  );
});

it("allows merging while explaining why removal is unavailable with an open balance", async () => {
  mockOpenBalance = true;
  const view = await renderEditor();
  expect(view.getByText("Settle the balance before removing")).toBeTruthy();
  expect(view.queryByRole("button", { name: /Remove from group/ })).toBeNull();

  await fireEvent.press(view.getByText("Merge with a member"));
  expect(mockPush).toHaveBeenCalledWith({
    pathname: "/groups/[id]/placeholder-merge",
    params: { id: "group-1", sourceId: "placeholder:guest" },
  });
});

it("asks for confirmation before removing a settled placeholder", async () => {
  const alert = jest.spyOn(Alert, "alert");
  try {
    const view = await renderEditor();
    await fireEvent.press(view.getByText("Remove from group"));
    expect(alert).toHaveBeenCalledWith(
      "Remove Charlie?",
      "Their previous expenses and payments will stay in the group.",
      expect.arrayContaining([expect.objectContaining({ text: "Cancel" }), expect.objectContaining({ text: "Remove" })]),
      expect.any(Object),
    );
  } finally {
    alert.mockRestore();
  }
});
