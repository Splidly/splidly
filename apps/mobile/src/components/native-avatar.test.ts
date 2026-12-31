import { avatarColorsFor } from "../lib/avatar-colors";
import { nativeUserAvatar } from "./native-avatar";

it("uses the same initials and per-user palette as the other avatar components", () => {
  for (const scheme of ["light", "dark"] as const) {
    const colors = avatarColorsFor("person:alex", scheme);
    expect(nativeUserAvatar("  Alexandra   Morgan  ", "alex", scheme)).toEqual({
      initials: "AM", backgroundColor: colors.background, foregroundColor: colors.foreground,
    });
  }
});

it.each([["Bea", "B"], ["Élodie Müller", "ÉM"], ["", "?"]])("handles the name %s", (name, initials) => {
  expect(nativeUserAvatar(name!, "user", "light").initials).toBe(initials);
});

it("uses a neutral question mark for a named placeholder in both color schemes", () => {
  const light = nativeUserAvatar("Alex Morgan", "placeholder:guest", "light");
  const dark = nativeUserAvatar("Alex Morgan", "placeholder:guest", "dark");
  expect(light.initials).toBe("?");
  expect(dark.initials).toBe("?");
  expect(light.backgroundColor).not.toBe(dark.backgroundColor);
  expect(nativeUserAvatar("Alex Morgan", "placeholder:other", "light")).toEqual(light);
});
