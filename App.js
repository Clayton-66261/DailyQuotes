import React, { useState, useEffect, useCallback } from "react";
import {
  View, Text, TextInput, TouchableOpacity, ScrollView,
  StyleSheet, Platform, StatusBar, Alert, Animated,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";
import * as Device from "expo-device";

// ─── Notification handler (shows alerts even when app is foregrounded) ────────
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

// ─── Constants ─────────────────────────────────────────────────────────────────
const QUOTES_KEY    = "dq-quotes-v1";
const SETTINGS_KEY  = "dq-settings-v1";
const LAST_KEY      = "dq-last-quote-v1";

const DEFAULT_SETTINGS = {
  presets: {
    morning:   { enabled: true,  startH: 7,  startM: 0,  endH: 12, endM: 0  },
    afternoon: { enabled: true,  startH: 12, startM: 0,  endH: 17, endM: 0  },
    evening:   { enabled: false, startH: 18, startM: 0,  endH: 21, endM: 0  },
  },
  customRanges: [],
  quotesPerWindow: 3,
};

const SAMPLE_QUOTES = [
  { id: "1", text: "The secret of getting ahead is getting started.", author: "Mark Twain" },
  { id: "2", text: "In the middle of difficulty lies opportunity.",    author: "Albert Einstein" },
  { id: "3", text: "It does not matter how slowly you go as long as you do not stop.", author: "Confucius" },
];

const PRESET_ICONS  = { morning: "☀️", afternoon: "🌤", evening: "🌙" };
const PRESET_LABELS = { morning: "Morning", afternoon: "Afternoon", evening: "Evening" };

// ─── Helpers ──────────────────────────────────────────────────────────────────
function pad(n) { return String(n).padStart(2, "0"); }
function toMins(h, m) { return h * 60 + m; }
function nowMins() {
  const d = new Date();
  return d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60;
}
function formatHM(h, m) {
  const ampm = h >= 12 ? "PM" : "AM";
  return `${h % 12 || 12}:${pad(m)} ${ampm}`;
}
function randomBetween(a, b) { return a + Math.random() * (b - a); }

function getWindows(settings) {
  const wins = [];
  Object.entries(settings.presets).forEach(([name, w]) => {
    if (w.enabled) wins.push({ name, startMins: toMins(w.startH, w.startM), endMins: toMins(w.endH, w.endM) });
  });
  settings.customRanges.forEach((w, i) => {
    wins.push({ name: `Custom ${i + 1}`, startMins: toMins(w.startH, w.startM), endMins: toMins(w.endH, w.endM) });
  });
  return wins;
}

// ─── Notification Scheduling ──────────────────────────────────────────────────
async function requestPermissions() {
  if (!Device.isDevice) return false;
  const { status: existing } = await Notifications.getPermissionsAsync();
  if (existing === "granted") return true;
  const { status } = await Notifications.requestPermissionsAsync();
  return status === "granted";
}

async function scheduleNotifications(quotes, settings) {
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (!quotes.length) return;
  const granted = await requestPermissions();
  if (!granted) return;

  const now = new Date();
  const wins = getWindows(settings);

  for (const win of wins) {
    const nm = nowMins();
    const eff = Math.max(win.startMins, nm + 2);
    const dur = win.endMins - eff;
    if (dur <= 0) continue;

    const times = Array.from({ length: settings.quotesPerWindow }, () =>
      randomBetween(eff, win.endMins)
    ).sort((a, b) => a - b);

    for (const t of times) {
      const delayMs = (t - nm) * 60000;
      if (delayMs < 10000) continue;
      const q = quotes[Math.floor(Math.random() * quotes.length)];
      const trigger = new Date(now.getTime() + delayMs);
      await Notifications.scheduleNotificationAsync({
        content: {
          title: q.author ? `— ${q.author}` : "Daily Quote",
          body: q.text,
        },
        trigger: { date: trigger },
      });
    }
  }
}

// ─── Time Picker Component ────────────────────────────────────────────────────
function TimePicker({ hour, minute, onChange, disabled }) {
  return (
    <View style={styles.timePicker}>
      <TextInput
        style={[styles.timeInput, disabled && styles.inputDisabled]}
        value={pad(hour)}
        keyboardType="number-pad"
        maxLength={2}
        editable={!disabled}
        onChangeText={v => { const n = parseInt(v) || 0; onChange(Math.min(23, Math.max(0, n)), minute); }}
      />
      <Text style={styles.timeSep}>:</Text>
      <TextInput
        style={[styles.timeInput, disabled && styles.inputDisabled]}
        value={pad(minute)}
        keyboardType="number-pad"
        maxLength={2}
        editable={!disabled}
        onChangeText={v => { const n = parseInt(v) || 0; onChange(hour, Math.min(59, Math.max(0, n))); }}
      />
    </View>
  );
}

// ─── Toggle ───────────────────────────────────────────────────────────────────
function Toggle({ value, onToggle }) {
  return (
    <TouchableOpacity onPress={onToggle} style={[styles.toggle, value ? styles.toggleOn : styles.toggleOff]}>
      <View style={[styles.toggleThumb, value ? styles.thumbOn : styles.thumbOff]} />
    </TouchableOpacity>
  );
}

// ─── Main App ─────────────────────────────────────────────────────────────────
export default function App() {
  const [quotes,        setQuotes]        = useState([]);
  const [settings,      setSettings]      = useState(DEFAULT_SETTINGS);
  const [currentQuote,  setCurrentQuote]  = useState(null);
  const [activeTab,     setActiveTab]     = useState("display");
  const [newText,       setNewText]       = useState("");
  const [newAuthor,     setNewAuthor]     = useState("");
  const [loaded,        setLoaded]        = useState(false);
  const [toastMsg,      setToastMsg]      = useState("");
  const fadeAnim = React.useRef(new Animated.Value(0)).current;

  // ── Load ────────────────────────────────────────────────────────────────────
  useEffect(() => {
    (async () => {
      const [qRaw, sRaw, lRaw] = await Promise.all([
        AsyncStorage.getItem(QUOTES_KEY),
        AsyncStorage.getItem(SETTINGS_KEY),
        AsyncStorage.getItem(LAST_KEY),
      ]);
      setQuotes(qRaw ? JSON.parse(qRaw) : SAMPLE_QUOTES);
      setSettings(sRaw ? JSON.parse(sRaw) : DEFAULT_SETTINGS);
      if (lRaw) setCurrentQuote(JSON.parse(lRaw));
      setLoaded(true);
    })();
  }, []);

  // ── Persist ─────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!loaded) return;
    AsyncStorage.setItem(QUOTES_KEY, JSON.stringify(quotes));
    scheduleNotifications(quotes, settings);
  }, [quotes, loaded]);

  useEffect(() => {
    if (!loaded) return;
    AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    scheduleNotifications(quotes, settings);
  }, [settings, loaded]);

  // ── Listen for notification tap ─────────────────────────────────────────────
  useEffect(() => {
    const sub = Notifications.addNotificationResponseReceivedListener(() => {
      setActiveTab("display");
    });
    return () => sub.remove();
  }, []);

  // ── Toast ────────────────────────────────────────────────────────────────────
  const showToast = (msg) => {
    setToastMsg(msg);
    Animated.sequence([
      Animated.timing(fadeAnim, { toValue: 1, duration: 200, useNativeDriver: true }),
      Animated.delay(1800),
      Animated.timing(fadeAnim, { toValue: 0, duration: 300, useNativeDriver: true }),
    ]).start(() => setToastMsg(""));
  };

  // ── Show Random Quote ────────────────────────────────────────────────────────
  const showRandomQuote = useCallback((pool) => {
    const q_pool = pool || quotes;
    if (!q_pool.length) return;
    const q = q_pool[Math.floor(Math.random() * q_pool.length)];
    setCurrentQuote(q);
    AsyncStorage.setItem(LAST_KEY, JSON.stringify(q));
    setActiveTab("display");
  }, [quotes]);

  // ── Add Quote ────────────────────────────────────────────────────────────────
  const addQuote = () => {
    if (!newText.trim()) return;
    const q = { id: Date.now().toString(), text: newText.trim(), author: newAuthor.trim() };
    const next = [...quotes, q];
    setQuotes(next);
    setNewText(""); setNewAuthor("");
    showToast("Quote added!");
  };

  const removeQuote = (id) => {
    Alert.alert("Remove Quote", "Delete this quote?", [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: () => {
        setQuotes(quotes.filter(q => q.id !== id));
        showToast("Removed");
      }},
    ]);
  };

  // ── Setting helpers ──────────────────────────────────────────────────────────
  const updatePreset = (name, field, value) => {
    setSettings(s => ({ ...s, presets: { ...s.presets, [name]: { ...s.presets[name], [field]: value } } }));
  };
  const addCustomRange = () => {
    setSettings(s => ({ ...s, customRanges: [...s.customRanges, { startH: 9, startM: 0, endH: 10, endM: 0 }] }));
  };
  const updateCustomRange = (i, field, value) => {
    setSettings(s => {
      const cr = [...s.customRanges]; cr[i] = { ...cr[i], [field]: value };
      return { ...s, customRanges: cr };
    });
  };
  const removeCustomRange = (i) => {
    setSettings(s => ({ ...s, customRanges: s.customRanges.filter((_, idx) => idx !== i) }));
  };

  const isActiveNow = getWindows(settings).some(w => nowMins() >= w.startMins && nowMins() < w.endMins);

  // ── Render ────────────────────────────────────────────────────────────────────
  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" backgroundColor="#0d0c0b" />

      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Daily Quotes</Text>
          <Text style={styles.headerMeta}>
            <Text style={{ color: isActiveNow ? "#4ade80" : "#52453a" }}>●</Text>
            {" "}{isActiveNow ? "Active window" : "Outside active hours"} · {quotes.length} quotes
          </Text>
        </View>
        <TouchableOpacity
          style={[styles.btnPrimary, !quotes.length && styles.btnDisabled]}
          onPress={() => showRandomQuote()}
          disabled={!quotes.length}
        >
          <Text style={styles.btnPrimaryText}>Show Now</Text>
        </TouchableOpacity>
      </View>

      {/* Tabs */}
      <View style={styles.tabs}>
        {["display", "quotes", "schedule"].map(t => (
          <TouchableOpacity key={t} style={[styles.tab, activeTab === t && styles.tabActive]} onPress={() => setActiveTab(t)}>
            <Text style={[styles.tabText, activeTab === t && styles.tabTextActive]}>{t}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Body */}
      <ScrollView style={styles.body} contentContainerStyle={styles.bodyContent} keyboardShouldPersistTaps="handled">

        {/* ── DISPLAY ── */}
        {activeTab === "display" && (
          <View>
            {currentQuote ? (
              <View style={styles.quoteCard}>
                <Text style={styles.quoteMark}>"</Text>
                <Text style={styles.quoteText}>{currentQuote.text}</Text>
                {!!currentQuote.author && <Text style={styles.quoteAuthor}>— {currentQuote.author}</Text>}
                <View style={styles.divider} />
                <TouchableOpacity
                  style={[styles.nextBtn, quotes.length < 2 && styles.btnDisabled]}
                  onPress={() => showRandomQuote()}
                  disabled={quotes.length < 2}
                >
                  <Text style={styles.nextBtnText}>Next quote →</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.emptyState}>
                <Text style={styles.emptyIcon}>✦</Text>
                <Text style={styles.emptyTitle}>No quote yet</Text>
                <Text style={styles.emptySub}>
                  {quotes.length === 0
                    ? "Add quotes in the Quotes tab, then tap Show Now"
                    : "Tap Show Now above or wait for a scheduled window"}
                </Text>
              </View>
            )}

            {/* Window pills */}
            <View style={styles.pillGrid}>
              {Object.entries(settings.presets).map(([name, w]) => {
                const start = toMins(w.startH, w.startM), end = toMins(w.endH, w.endM);
                const live = w.enabled && nowMins() >= start && nowMins() < end;
                return (
                  <View key={name} style={[styles.pill, live && styles.pillLive, !w.enabled && styles.pillDisabled]}>
                    <Text style={styles.pillName}>{PRESET_ICONS[name]} {name}</Text>
                    <Text style={styles.pillTime}>{formatHM(w.startH, w.startM)}–{formatHM(w.endH, w.endM)}</Text>
                    {live && <Text style={styles.pillLiveText}>● Live</Text>}
                  </View>
                );
              })}
            </View>
          </View>
        )}

        {/* ── QUOTES ── */}
        {activeTab === "quotes" && (
          <View>
            <View style={styles.addBox}>
              <Text style={styles.sectionLabel}>Add a Quote</Text>
              <TextInput
                style={[styles.inputField, { minHeight: 80, textAlignVertical: "top" }]}
                multiline placeholder="Enter your quote…" placeholderTextColor="#6b6459"
                value={newText} onChangeText={setNewText}
              />
              <TextInput
                style={styles.inputField}
                placeholder="Author (optional)" placeholderTextColor="#6b6459"
                value={newAuthor} onChangeText={setNewAuthor}
              />
              <TouchableOpacity
                style={[styles.btnPrimary, { marginTop: 10, width: "100%" }, !newText.trim() && styles.btnDisabled]}
                onPress={addQuote} disabled={!newText.trim()}
              >
                <Text style={styles.btnPrimaryText}>Add Quote</Text>
              </TouchableOpacity>
            </View>

            {quotes.length === 0 && (
              <View style={styles.emptyState}>
                <Text style={styles.emptyIcon}>❝</Text>
                <Text style={styles.emptyTitle}>No quotes yet</Text>
              </View>
            )}

            {quotes.map(q => (
              <View key={q.id} style={styles.quoteRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.quoteRowText}>"{q.text}"</Text>
                  {!!q.author && <Text style={styles.quoteRowAuthor}>— {q.author}</Text>}
                </View>
                <TouchableOpacity onPress={() => removeQuote(q.id)} style={styles.delBtn}>
                  <Text style={styles.delBtnText}>×</Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}

        {/* ── SCHEDULE ── */}
        {activeTab === "schedule" && (
          <View>
            {/* Frequency */}
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionLabel}>Quotes per window</Text>
              </View>
              <View style={styles.sectionBody}>
                <Text style={styles.countSub}>How many quotes appear at random times in each active window</Text>
                <View style={styles.countBtns}>
                  {[1, 2, 3, 4, 5].map(n => (
                    <TouchableOpacity
                      key={n}
                      style={[styles.countBtn, settings.quotesPerWindow === n && styles.countBtnSel]}
                      onPress={() => setSettings(s => ({ ...s, quotesPerWindow: n }))}
                    >
                      <Text style={[styles.countBtnText, settings.quotesPerWindow === n && styles.countBtnTextSel]}>{n}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            </View>

            {/* Presets */}
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionLabel}>Preset time slots</Text>
              </View>
              <View style={styles.sectionBody}>
                {Object.entries(settings.presets).map(([name, w]) => (
                  <View key={name} style={styles.presetRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.presetName}>{PRESET_ICONS[name]} {PRESET_LABELS[name]}</Text>
                      <View style={styles.timeRow}>
                        <TimePicker hour={w.startH} minute={w.startM} disabled={!w.enabled}
                          onChange={(h, m) => { updatePreset(name, "startH", h); updatePreset(name, "startM", m); }} />
                        <Text style={styles.timeSep}>to</Text>
                        <TimePicker hour={w.endH} minute={w.endM} disabled={!w.enabled}
                          onChange={(h, m) => { updatePreset(name, "endH", h); updatePreset(name, "endM", m); }} />
                      </View>
                    </View>
                    <Toggle value={w.enabled} onToggle={() => updatePreset(name, "enabled", !w.enabled)} />
                  </View>
                ))}
              </View>
            </View>

            {/* Custom ranges */}
            <View style={styles.section}>
              <View style={[styles.sectionHeader, { flexDirection: "row", justifyContent: "space-between", alignItems: "center" }]}>
                <Text style={styles.sectionLabel}>Custom ranges</Text>
                <TouchableOpacity onPress={addCustomRange} style={styles.addRangeBtn}>
                  <Text style={styles.addRangeBtnText}>+ Add</Text>
                </TouchableOpacity>
              </View>
              <View style={styles.sectionBody}>
                {settings.customRanges.length === 0 && (
                  <Text style={{ color: "#6b6459", fontSize: 12 }}>No custom ranges.</Text>
                )}
                {settings.customRanges.map((w, i) => (
                  <View key={i} style={[styles.timeRow, { marginBottom: 10 }]}>
                    <TimePicker hour={w.startH} minute={w.startM}
                      onChange={(h, m) => { updateCustomRange(i, "startH", h); updateCustomRange(i, "startM", m); }} />
                    <Text style={styles.timeSep}>to</Text>
                    <TimePicker hour={w.endH} minute={w.endM}
                      onChange={(h, m) => { updateCustomRange(i, "endH", h); updateCustomRange(i, "endM", m); }} />
                    <TouchableOpacity onPress={() => removeCustomRange(i)} style={[styles.delBtn, { marginLeft: 8 }]}>
                      <Text style={styles.delBtnText}>×</Text>
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            </View>

            <TouchableOpacity
              style={[styles.btnPrimary, { width: "100%", marginTop: 4 }]}
              onPress={async () => {
                await scheduleNotifications(quotes, settings);
                showToast("Schedule applied & notifications set!");
              }}
            >
              <Text style={styles.btnPrimaryText}>Apply Schedule</Text>
            </TouchableOpacity>
          </View>
        )}

      </ScrollView>

      {/* Toast */}
      {!!toastMsg && (
        <Animated.View style={[styles.toast, { opacity: fadeAnim }]}>
          <Text style={styles.toastText}>{toastMsg}</Text>
        </Animated.View>
      )}
    </View>
  );
}

// ─── Styles ────────────────────────────────────────────────────────────────────
const G = { gold: "#c9a84c", goldDim: "#7a6430", cream: "#e8dcc8", muted: "#6b6459", text: "#d4c9b4", bg: "#0d0c0b", surface: "#161512", border: "#2a2824", borderLight: "#3a3730" };

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: G.bg, paddingTop: Platform.OS === "android" ? StatusBar.currentHeight : 44 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: 20, borderBottomWidth: 1, borderBottomColor: G.border, backgroundColor: G.surface },
  headerTitle: { fontFamily: Platform.OS === "ios" ? "Georgia" : "serif", fontSize: 22, color: G.cream, fontWeight: "500" },
  headerMeta: { fontSize: 11, color: G.muted, marginTop: 2, letterSpacing: 0.5 },

  btnPrimary: { backgroundColor: G.gold, paddingHorizontal: 16, paddingVertical: 10, alignItems: "center", borderRadius: 2 },
  btnDisabled: { opacity: 0.3 },
  btnPrimaryText: { color: "#0d0c0b", fontSize: 11, fontWeight: "600", letterSpacing: 1, textTransform: "uppercase" },

  tabs: { flexDirection: "row", backgroundColor: G.surface, borderBottomWidth: 1, borderBottomColor: G.border },
  tab: { flex: 1, paddingVertical: 14, alignItems: "center", borderBottomWidth: 2, borderBottomColor: "transparent" },
  tabActive: { borderBottomColor: G.gold },
  tabText: { fontSize: 10, color: G.muted, letterSpacing: 1, textTransform: "uppercase" },
  tabTextActive: { color: G.gold },

  body: { flex: 1 },
  bodyContent: { padding: 20, paddingBottom: 60 },

  quoteCard: { borderWidth: 1, borderColor: G.borderLight, padding: 36, alignItems: "center", backgroundColor: G.surface, borderRadius: 2 },
  quoteMark: { fontFamily: Platform.OS === "ios" ? "Georgia" : "serif", fontSize: 56, color: G.goldDim, lineHeight: 60 },
  quoteText: { fontFamily: Platform.OS === "ios" ? "Georgia" : "serif", fontSize: 22, color: G.cream, fontStyle: "italic", textAlign: "center", lineHeight: 34 },
  quoteAuthor: { marginTop: 18, fontSize: 11, color: G.gold, letterSpacing: 1, textTransform: "uppercase" },
  divider: { width: 40, height: 1, backgroundColor: G.borderLight, marginVertical: 18 },
  nextBtn: { borderWidth: 1, borderColor: G.borderLight, paddingHorizontal: 20, paddingVertical: 8, borderRadius: 2 },
  nextBtnText: { color: G.muted, fontSize: 11, letterSpacing: 0.8 },

  emptyState: { alignItems: "center", paddingVertical: 60 },
  emptyIcon: { fontSize: 36, marginBottom: 12, opacity: 0.4 },
  emptyTitle: { fontFamily: Platform.OS === "ios" ? "Georgia" : "serif", fontSize: 20, color: G.cream, opacity: 0.5 },
  emptySub: { fontSize: 12, color: G.muted, marginTop: 8, textAlign: "center", lineHeight: 20, paddingHorizontal: 20 },

  pillGrid: { flexDirection: "row", gap: 10, marginTop: 20 },
  pill: { flex: 1, borderWidth: 1, borderColor: G.border, padding: 12, backgroundColor: G.surface, borderRadius: 2 },
  pillLive: { borderColor: G.goldDim, backgroundColor: "rgba(201,168,76,0.05)" },
  pillDisabled: { opacity: 0.35 },
  pillName: { fontSize: 9, color: G.muted, textTransform: "capitalize", letterSpacing: 0.5 },
  pillTime: { fontSize: 10, color: G.text, marginTop: 4 },
  pillLiveText: { fontSize: 9, color: G.gold, marginTop: 4 },

  addBox: { borderWidth: 1, borderColor: G.borderLight, padding: 18, marginBottom: 20, backgroundColor: G.surface, borderRadius: 2 },
  sectionLabel: { fontSize: 10, textTransform: "uppercase", letterSpacing: 1, color: G.muted, marginBottom: 10 },
  inputField: { backgroundColor: G.bg, borderWidth: 1, borderColor: G.border, color: G.text, padding: 10, fontSize: 13, marginTop: 8, borderRadius: 0 },
  inputDisabled: { opacity: 0.3 },

  quoteRow: { flexDirection: "row", borderWidth: 1, borderColor: G.border, padding: 14, marginBottom: 8, backgroundColor: G.surface, borderRadius: 2 },
  quoteRowText: { fontFamily: Platform.OS === "ios" ? "Georgia" : "serif", fontSize: 15, color: G.cream, lineHeight: 22 },
  quoteRowAuthor: { fontSize: 10, color: G.gold, letterSpacing: 0.5, marginTop: 4 },
  delBtn: { paddingLeft: 12, justifyContent: "center" },
  delBtnText: { fontSize: 22, color: G.borderLight },

  section: { borderWidth: 1, borderColor: G.border, marginBottom: 14, backgroundColor: G.surface, borderRadius: 2 },
  sectionHeader: { padding: 14, borderBottomWidth: 1, borderBottomColor: G.border },
  sectionBody: { padding: 16 },

  countSub: { fontSize: 11, color: G.muted, marginBottom: 12, lineHeight: 17 },
  countBtns: { flexDirection: "row", gap: 8 },
  countBtn: { width: 40, height: 40, borderWidth: 1, borderColor: G.border, justifyContent: "center", alignItems: "center", backgroundColor: G.bg, borderRadius: 2 },
  countBtnSel: { borderColor: G.gold, backgroundColor: "rgba(201,168,76,0.1)" },
  countBtnText: { color: G.muted, fontSize: 14 },
  countBtnTextSel: { color: G.gold },

  presetRow: { flexDirection: "row", alignItems: "center", paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: G.border },
  presetName: { color: G.text, fontSize: 13, marginBottom: 8 },
  timeRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  timePicker: { flexDirection: "row", alignItems: "center", borderWidth: 1, borderColor: G.border, backgroundColor: G.bg, borderRadius: 2 },
  timeInput: { color: G.text, fontSize: 13, padding: 7, width: 36, textAlign: "center" },
  timeSep: { color: G.muted, fontSize: 12, paddingHorizontal: 4 },

  toggle: { width: 44, height: 24, borderRadius: 12, justifyContent: "center", marginLeft: 12 },
  toggleOn: { backgroundColor: G.gold },
  toggleOff: { backgroundColor: G.borderLight },
  toggleThumb: { width: 18, height: 18, borderRadius: 9, backgroundColor: "#fff", position: "absolute" },
  thumbOn: { right: 3 },
  thumbOff: { left: 3 },

  addRangeBtn: { borderWidth: 1, borderColor: G.borderLight, paddingHorizontal: 12, paddingVertical: 5, borderRadius: 2 },
  addRangeBtnText: { color: G.muted, fontSize: 10, letterSpacing: 0.8, textTransform: "uppercase" },

  toast: { position: "absolute", bottom: 30, alignSelf: "center", backgroundColor: G.gold, paddingHorizontal: 20, paddingVertical: 10, borderRadius: 4 },
  toastText: { color: "#0d0c0b", fontSize: 12, fontWeight: "600" },
});
