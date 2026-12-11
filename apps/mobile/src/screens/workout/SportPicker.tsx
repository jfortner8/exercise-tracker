import { useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { searchSports, sportByName, sportInfo, sportName as nameOf, sportsByCategory, type Sport, type YourSport } from "@et/core/sports";
import { useSportCatalog } from "@/api/queries";
import { useTheme } from "@/theme";
import { Chips } from "@/ui/form";

export interface SportChoice {
  sport: string;
  /** The typed name, for "other". */
  name?: string;
}

const MORE = "__more";
const chipKey = (c: SportChoice) => (c.sport === "other" ? `other:${c.name ?? ""}` : c.sport);

/** A sport from the server's list, else this build's, else a stand-in named from the workout. */
export function useSportDef(sport: string, sportName: string): Sport | undefined {
  const catalog = useSportCatalog().data;
  return catalog.sports.find((s) => s.key === sport && s.key !== "other") ?? sportInfo({ sport, sportName });
}

/**
 * Which sport: the person's own sports as chips, plus "More sports…", which opens a sheet with a
 * search and the full list by category. A name that isn't listed becomes their own sport ("other").
 */
export function SportPicker({
  sport,
  sportName,
  yours,
  onChange,
}: {
  sport: string;
  sportName: string;
  yours: YourSport[];
  onChange: (c: SportChoice) => void;
}) {
  const catalog = useSportCatalog().data;
  const [open, setOpen] = useState(false);
  const current = useSportDef(sport, sportName);

  // Their sports, plus the chosen one if it isn't among them.
  const shown: (SportChoice & { label: string })[] = yours.map((s) => ({ sport: s.sport, name: s.name, label: `${s.emoji} ${s.label}` }));
  const chosen: SportChoice | undefined = sport ? { sport, name: sport === "other" ? sportName : undefined } : undefined;
  if (chosen && current && !shown.some((s) => chipKey(s) === chipKey(chosen))) {
    shown.unshift({ ...chosen, label: `${current.emoji} ${nameOf({ sport, sportName }) ?? current.label}` });
  }
  const options = [
    ...shown.map((s) => ({ value: chipKey(s), label: s.label })),
    { value: MORE, label: shown.length ? "🔍 More sports…" : "🔍 Choose a sport…" },
  ];

  function pick(c: SportChoice) {
    const listed = c.sport === "other" ? sportByName(c.name, catalog.sports) : undefined;
    onChange(listed ? { sport: listed.key } : c);
    setOpen(false);
  }

  return (
    <>
      <Chips
        label="Which sport"
        options={options}
        value={chosen ? chipKey(chosen) : ""}
        onChange={(v) => {
          if (v === MORE) return setOpen(true);
          const s = shown.find((x) => chipKey(x) === v);
          if (s) pick({ sport: s.sport, name: s.name });
        }}
      />
      {open && <SportSheet catalog={catalog} sport={sport} onCancel={() => setOpen(false)} onPick={pick} />}
    </>
  );
}

function SportSheet({
  catalog,
  sport,
  onCancel,
  onPick,
}: {
  catalog: { categories: { key: string; label: string }[]; sports: Sport[] };
  sport: string;
  onCancel: () => void;
  onPick: (c: SportChoice) => void;
}) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState("");
  const q = query.trim();
  const matches = q ? searchSports(q, catalog.sports) : [];
  const exact = q ? sportByName(q, catalog.sports) : undefined;
  const asChips = (list: Sport[]) => list.map((s) => ({ value: s.key, label: `${s.emoji} ${s.label}` }));

  return (
    <Modal transparent animationType="slide" onRequestClose={onCancel} statusBarTranslucent>
      <Pressable accessibilityLabel="Cancel" style={styles.backdrop} onPress={onCancel} />
      <View style={[styles.sheet, { backgroundColor: t.surface, borderColor: t.border, paddingBottom: insets.bottom }]}>
        <View style={styles.head}>
          <Pressable accessibilityRole="button" onPress={onCancel} hitSlop={8}>
            <Text style={{ color: t.muted, fontSize: 16 }}>Cancel</Text>
          </Pressable>
          <Text style={{ color: t.text, fontWeight: "600", fontSize: 16 }}>Choose a sport</Text>
          <View style={{ width: 52 }} />
        </View>
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search: tennis, ping pong, MMA…"
          placeholderTextColor={t.muted}
          accessibilityLabel="Search sports"
          autoCorrect={false}
          maxLength={60}
          returnKeyType="done"
          onSubmitEditing={() => {
            if (!q) return;
            if (exact) onPick({ sport: exact.key });
            else if (matches[0]) onPick({ sport: matches[0].key });
            else onPick({ sport: "other", name: q });
          }}
          style={[styles.search, { color: t.text, borderColor: t.border, backgroundColor: t.surface2 }]}
        />
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, paddingTop: 4 }}>
          {q ? (
            <>
              {matches.length > 0 && <Chips options={asChips(matches)} value={sport} onChange={(v) => v && onPick({ sport: v })} />}
              {!exact && (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => onPick({ sport: "other", name: q })}
                  style={[styles.own, { borderColor: t.border }]}
                >
                  <Text style={{ color: t.text, fontSize: 15 }}>+ Log “{q}” as your own sport</Text>
                </Pressable>
              )}
            </>
          ) : (
            <>
              {sportsByCategory(catalog.sports, catalog.categories).map((c) => (
                <Chips key={c.key} label={c.label} options={asChips(c.sports)} value={sport} onChange={(v) => v && onPick({ sport: v })} />
              ))}
              <Text style={{ color: t.muted, fontSize: 13 }}>Not listed? Type its name above to log it as your own sport.</Text>
            </>
          )}
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.35)" },
  sheet: { maxHeight: "85%", minHeight: "60%", borderTopLeftRadius: 16, borderTopRightRadius: 16, borderWidth: StyleSheet.hairlineWidth },
  head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingVertical: 14 },
  search: { marginHorizontal: 16, marginBottom: 12, borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16 },
  own: { borderWidth: 1, borderStyle: "dashed", borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8, alignSelf: "flex-start" },
});
