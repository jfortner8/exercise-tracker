import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { formatClock } from "@et/core/domain";
import { splitBenchmarks, splitRange } from "@et/core/splits";
import type { Workout } from "@et/core/types";
import { draftSplits, splitsError, type DetailsDraft } from "@et/core/workout-draft";
import { useTheme } from "@/theme";
import { Field } from "@/ui";
import { Chips, SwitchRow } from "@/ui/form";

/**
 * What was done's splits, folded away until wanted. Once typed, it lists the built-in benchmarks
 * the splits give an exact time for and asks which to record; the ones switched on are saved with
 * the workout, linked to it. The website's SplitsSection.
 */
export function SplitsSection({
  value,
  onChange,
  type,
  record,
  onRecord,
}: {
  value: DetailsDraft;
  onChange: (d: DetailsDraft) => void;
  type: Workout["type"];
  /** Catalog keys of the benchmarks to record when the workout saves. */
  record: string[];
  onRecord: (keys: string[]) => void;
}) {
  const t = useTheme();
  const [open, setOpen] = useState(!!value.splits.trim());
  const splits = draftSplits(value);
  const error = splitsError(value);
  const found = splitBenchmarks(type, splits);
  const unit = value.splitUnit === "mi" ? "mile" : "km";

  return (
    <View style={{ borderWidth: 1, borderColor: t.border, borderRadius: 12, padding: 10, marginBottom: 10 }}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen((o) => !o)}
        style={{ flexDirection: "row", justifyContent: "space-between" }}
      >
        <Text style={{ color: t.text, fontWeight: "600" }}>Splits</Text>
        <Text style={{ color: t.muted }}>{splits ? `${splits.sec.length} × ${value.splitUnit}` : open ? "Hide" : "Add"}</Text>
      </Pressable>
      {open && (
        <View style={{ marginTop: 10 }}>
          <Chips
            options={[{ value: "km" as const, label: "km" }, { value: "mi" as const, label: "mi" }]}
            value={value.splitUnit}
            onChange={(u) => u && onChange({ ...value, splitUnit: u })}
          />
          <Field
            label={`Splits, one per ${unit}`}
            value={value.splits}
            onChangeText={(splits) => onChange({ ...value, splits })}
            placeholder="5:12 5:08 5:01 4:58 …"
            multiline
            autoCorrect={false}
            autoCapitalize="none"
            keyboardType="numbers-and-punctuation"
            style={{ minHeight: 64, textAlignVertical: "top", paddingTop: 10 }}
          />
          <Text style={{ color: error ? t.danger : t.muted, fontSize: 12, marginTop: -8, marginBottom: 6 }}>
            {error ?? `Whole ${unit} splits in order. Leave out a partial last one.`}
          </Text>
          {found.length > 0 && splits && (
            <View style={{ backgroundColor: t.surface2, borderRadius: 10, paddingHorizontal: 10, paddingTop: 8, marginTop: 4 }}>
              <Text style={{ color: t.muted, fontSize: 13, fontWeight: "600" }}>Record a benchmark from these splits?</Text>
              {found.map((b) => (
                <SwitchRow
                  key={b.key}
                  label={`${b.name}: ${formatClock(b.sec)} (${splitRange(splits.unit, b.from, b.to)})`}
                  value={record.includes(b.key)}
                  onChange={(on) => onRecord(on ? [...record, b.key] : record.filter((k) => k !== b.key))}
                />
              ))}
            </View>
          )}
        </View>
      )}
    </View>
  );
}
