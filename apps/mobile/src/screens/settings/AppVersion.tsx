import * as Application from "expo-application";
import Constants from "expo-constants";
import * as Updates from "expo-updates";
import { format } from "date-fns";
import { Text } from "react-native";
import { useTheme } from "@/theme";

/*
 * The bottom of Settings: which version and build this is, and which over-the-air update it's
 * running, so a tester can tell whether they have the latest. Long-press to select and copy.
 */
export function AppVersion() {
  const t = useTheme();
  const lines = versionLines();
  return (
    <Text selectable style={{ color: t.muted, fontSize: 12, textAlign: "center", lineHeight: 18, marginTop: 8, marginBottom: 16 }}>
      {lines.join("\n")}
    </Text>
  );
}

export function versionLines(): string[] {
  const version = Application.nativeApplicationVersion ?? Constants.expoConfig?.version ?? "?";
  const build = Application.nativeBuildVersion;
  const lines = [`Version ${version}${build ? ` (build ${build})` : ""}`];
  if (Updates.isEnabled) {
    lines.push(
      Updates.isEmbeddedLaunch || !Updates.updateId
        ? "Code: as built"
        : `Update ${Updates.updateId.slice(0, 8)}${Updates.createdAt ? ` · ${format(Updates.createdAt, "MMM d, HH:mm")}` : ""}`,
    );
    const where = [Updates.channel, Updates.runtimeVersion && `runtime ${Updates.runtimeVersion.slice(0, 8)}`].filter(Boolean);
    if (where.length) lines.push(where.join(" · "));
  } else {
    lines.push("Development build");
  }
  return lines;
}
