import { Picker } from "@react-native-picker/picker";
import { useRef, useState } from "react";
import { Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View, type NativeScrollEvent, type NativeSyntheticEvent, type ScrollViewInstance } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { describeDuration } from "@et/core/domain";
import { useTheme } from "@/theme";
import { haptic } from "./haptics";
import { joinHms, range, secToText, splitSec, textToSec, type Hms, type TwoPart } from "./duration";

/*
 * A duration picked on wheels, like Apple Fitness's interval times: hours / minutes, and seconds
 * where they matter. Tapping the field opens a sheet with the wheels. iOS uses the system's own
 * wheels (@react-native-picker/picker); Android's Picker is a dropdown, so Android (and the web
 * build) get scrolling wheels drawn here with the same layout.
 *
 * The form keeps durations as text ("1:30", "52m 37s"), so this reads and writes that text.
 */

const ITEM_H = 40;
const VISIBLE = 5; // rows showing; the middle one is the value

type Column = { key: keyof Hms; count: number; unit: string; unitLong: string };

export function DurationField({
  label,
  value,
  onChange,
  twoPart,
  seconds = false,
  maxHours = 23,
}: {
  label: string;
  value: string;
  onChange: (text: string) => void;
  /** How the form reads two-part text: "hm" for a workout's Duration, "ms" for warm-up / cool-down. */
  twoPart: TwoPart;
  /** Show a seconds wheel (always shown anyway when the value already has seconds). */
  seconds?: boolean;
  maxHours?: number;
}) {
  const t = useTheme();
  const [open, setOpen] = useState(false);
  const sec = textToSec(value, twoPart);
  const withSeconds = seconds || sec % 60 !== 0;
  const columns: Column[] = [
    { key: "h", count: Math.max(maxHours, splitSec(sec).h) + 1, unit: "h", unitLong: "hours" },
    { key: "m", count: 60, unit: "min", unitLong: "minutes" },
    ...(withSeconds ? [{ key: "s" as const, count: 60, unit: "s", unitLong: "seconds" }] : []),
  ];

  return (
    <View style={{ flex: 1, marginBottom: 10 }}>
      <Text style={[styles.smallLabel, { color: t.muted }]}>{label}</Text>
      <View style={{ flexDirection: "row", gap: 6 }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${label}, ${sec ? describeDuration(sec) : "not set"}`}
          accessibilityHint="Opens wheels to pick the time"
          onPress={() => setOpen(true)}
          style={({ pressed }) => [styles.box, { backgroundColor: t.surface, borderColor: t.border, opacity: pressed ? 0.7 : 1 }]}
        >
          <Text style={{ color: sec ? t.text : t.muted, fontSize: 16 }} numberOfLines={1}>
            {sec ? describeDuration(sec) : "Not set"}
          </Text>
        </Pressable>
        {sec ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Clear ${label}`}
            onPress={() => onChange("")}
            style={({ pressed }) => [styles.clear, { borderColor: t.border, backgroundColor: t.surface, opacity: pressed ? 0.7 : 1 }]}
          >
            <Text style={{ color: t.muted, fontSize: 16 }}>✕</Text>
          </Pressable>
        ) : null}
      </View>
      {open ? (
        <WheelSheet
          label={label}
          initial={splitSec(sec)}
          columns={columns}
          onCancel={() => setOpen(false)}
          onDone={(hms) => {
            setOpen(false);
            onChange(secToText(joinHms(hms), twoPart));
          }}
        />
      ) : null}
    </View>
  );
}

function WheelSheet({
  label,
  initial,
  columns,
  onCancel,
  onDone,
}: {
  label: string;
  initial: Hms;
  columns: Column[];
  onCancel: () => void;
  onDone: (hms: Hms) => void;
}) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [hms, setHms] = useState(initial);
  const total = joinHms(hms);
  const set = (k: keyof Hms) => (v: number) => setHms((cur) => ({ ...cur, [k]: v }));

  return (
    <Modal transparent animationType="slide" onRequestClose={onCancel} statusBarTranslucent>
      <Pressable accessibilityLabel="Cancel" style={styles.backdrop} onPress={onCancel} />
      <View style={[styles.sheet, { backgroundColor: t.surface, borderColor: t.border, paddingBottom: 16 + insets.bottom }]}>
        <View style={styles.sheetHead}>
          <Pressable accessibilityRole="button" onPress={onCancel} hitSlop={8}>
            <Text style={{ color: t.muted, fontSize: 16 }}>Cancel</Text>
          </Pressable>
          <View style={{ alignItems: "center" }}>
            <Text style={{ color: t.text, fontWeight: "600", fontSize: 16 }}>{label}</Text>
            <Text style={{ color: t.muted, fontSize: 13 }} accessibilityLiveRegion="polite">
              {total ? describeDuration(total) : "Not set"}
            </Text>
          </View>
          <Pressable accessibilityRole="button" onPress={() => onDone(hms)} hitSlop={8}>
            <Text style={{ color: t.accentInk, fontSize: 16, fontWeight: "600" }}>Done</Text>
          </Pressable>
        </View>
        <View style={styles.wheels}>
          {columns.map((c) =>
            Platform.OS === "ios" ? (
              <NativeColumn key={c.key} column={c} value={hms[c.key]} onChange={set(c.key)} />
            ) : (
              <ScrollColumn key={c.key} column={c} value={hms[c.key]} onChange={set(c.key)} />
            ),
          )}
        </View>
      </View>
    </Modal>
  );
}

/** iOS: the system wheel, with its own feel and haptic ticks. */
function NativeColumn({ column, value, onChange }: { column: Column; value: number; onChange: (v: number) => void }) {
  const t = useTheme();
  return (
    <View style={styles.column}>
      <Picker
        selectedValue={value}
        onValueChange={(v) => onChange(Number(v))}
        style={{ flex: 1 }}
        itemStyle={{ color: t.text, fontSize: 21, height: ITEM_H * VISIBLE }}
        accessibilityLabel={column.unitLong}
      >
        {range(column.count).map((n) => (
          <Picker.Item key={n} label={String(n)} value={n} />
        ))}
      </Picker>
      <Text style={[styles.unit, { color: t.muted }]}>{column.unit}</Text>
    </View>
  );
}

/** Android and the web build: a snapping scroll wheel. */
function ScrollColumn({ column, value, onChange }: { column: Column; value: number; onChange: (v: number) => void }) {
  const t = useTheme();
  const ref = useRef<ScrollViewInstance>(null);
  const settle = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [center, setCenter] = useState(value);
  const last = column.count - 1;

  const goTo = (i: number, animated = true) => {
    const n = Math.min(last, Math.max(0, i));
    ref.current?.scrollTo({ y: n * ITEM_H, animated });
    setCenter(n);
    onChange(n);
  };

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const i = Math.min(last, Math.max(0, Math.round(e.nativeEvent.contentOffset.y / ITEM_H)));
    if (i !== center) {
      setCenter(i);
      haptic.tick();
    }
    // Once it stops moving, snap to the row in the middle and take it.
    clearTimeout(settle.current);
    settle.current = setTimeout(() => goTo(i), 120);
  };

  return (
    <View
      style={styles.column}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={column.unitLong}
      accessibilityValue={{ text: `${center} ${column.unitLong}` }}
      accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
      onAccessibilityAction={(e) => goTo(center + (e.nativeEvent.actionName === "increment" ? 1 : -1))}
    >
      <View style={{ flex: 1, height: ITEM_H * VISIBLE }}>
        <View pointerEvents="none" style={[styles.band, { top: ITEM_H * 2, backgroundColor: t.surface2, borderColor: t.border }]} />
        <ScrollView
          ref={ref}
          showsVerticalScrollIndicator={false}
          snapToInterval={ITEM_H}
          decelerationRate="fast"
          scrollEventThrottle={16}
          onScroll={onScroll}
          onLayout={() => ref.current?.scrollTo({ y: value * ITEM_H, animated: false })}
          contentContainerStyle={{ paddingVertical: ITEM_H * 2 }}
        >
          {range(column.count).map((n) => (
            <Pressable key={n} onPress={() => goTo(n)} style={styles.item} importantForAccessibility="no">
              <Text style={{ color: n === center ? t.text : t.muted, fontSize: n === center ? 22 : 18, fontWeight: n === center ? "600" : "400" }}>{n}</Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>
      <Text style={[styles.unit, { color: t.muted }]}>{column.unit}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  smallLabel: { fontSize: 12, fontWeight: "600", marginBottom: 4 },
  box: { flex: 1, height: 44, borderWidth: 1, borderRadius: 10, paddingHorizontal: 10, justifyContent: "center" },
  clear: { width: 44, height: 44, borderWidth: 1, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.35)" },
  sheet: { borderTopLeftRadius: 16, borderTopRightRadius: 16, borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: 16, paddingTop: 12 },
  sheetHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 8 },
  wheels: { flexDirection: "row", gap: 8, height: ITEM_H * VISIBLE },
  column: { flex: 1, flexDirection: "row", alignItems: "center" },
  unit: { fontSize: 15, fontWeight: "600", marginLeft: 4, minWidth: 30 },
  band: { position: "absolute", left: 0, right: 0, height: ITEM_H, borderRadius: 8, borderWidth: StyleSheet.hairlineWidth },
  item: { height: ITEM_H, alignItems: "center", justifyContent: "center" },
});
