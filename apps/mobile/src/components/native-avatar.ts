import { avatarAppearance, type AvatarColorScheme } from "../lib/avatar-colors";
import type { NativeSettingsRow } from "./native-activity-list.types";

export function nativeUserAvatar(name: string, userId: string, scheme: AvatarColorScheme): NonNullable<NativeSettingsRow["avatarFallback"]> {
  const { initials, colors } = avatarAppearance(name, "person", userId, scheme);
  return {
    initials,
    backgroundColor: colors.background,
    foregroundColor: colors.foreground,
  };
}
