import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  View, Text, TextInput, TouchableOpacity, ScrollView,
  StyleSheet, Platform, StatusBar, Alert, Animated, Modal,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";
import * as Device from "expo-device";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true, shouldPlaySound: false, shouldSetBadge: false,
  }),
});

// ─── Storage Keys ──────────────────────────────────────────────────────────────
const PACKS_KEY      = "dq-packs-v2";
const SCHEDULES_KEY  = "dq-pack-schedules-v2";
const SETTINGS_KEY   = "dq-settings-v2";
const LAST_KEY       = "dq-last-quote-v2";

// ─── Built-in Christian Quote Packs ───────────────────────────────────────────
const BUILTIN_PACKS = [
  {
    id: "faith-hope",
    name: "Faith & Hope",
    icon: "✝️",
    color: "#7c9e87",
    builtIn: true,
    quotes: [
      { id: "fh1", text: "For I know the plans I have for you, declares the Lord, plans to prosper you and not to harm you, plans to give you hope and a future.", author: "Jeremiah 29:11" },
      { id: "fh2", text: "Trust in the Lord with all your heart and lean not on your own understanding.", author: "Proverbs 3:5" },
      { id: "fh3", text: "I can do all things through Christ who strengthens me.", author: "Philippians 4:13" },
      { id: "fh4", text: "The Lord is my shepherd; I shall not want.", author: "Psalm 23:1" },
      { id: "fh5", text: "Be strong and courageous. Do not be afraid; do not be discouraged, for the Lord your God will be with you wherever you go.", author: "Joshua 1:9" },
      { id: "fh6", text: "And we know that in all things God works for the good of those who love him.", author: "Romans 8:28" },
      { id: "fh7", text: "Come to me, all you who are weary and burdened, and I will give you rest.", author: "Matthew 11:28" },
      { id: "fh8", text: "For God so loved the world that he gave his one and only Son, that whoever believes in him shall not perish but have eternal life.", author: "John 3:16" },
    ],
  },
  {
    id: "psalms",
    name: "Psalms",
    icon: "📖",
    color: "#8a7e9e",
    builtIn: true,
    quotes: [
      { id: "ps1", text: "The Lord is my light and my salvation — whom shall I fear? The Lord is the stronghold of my life — of whom shall I be afraid?", author: "Psalm 27:1" },
      { id: "ps2", text: "Be still, and know that I am God.", author: "Psalm 46:10" },
      { id: "ps3", text: "Cast your cares on the Lord and he will sustain you; he will never let the righteous be shaken.", author: "Psalm 55:22" },
      { id: "ps4", text: "This is the day the Lord has made; let us rejoice and be glad in it.", author: "Psalm 118:24" },
      { id: "ps5", text: "Your word is a lamp for my feet, a light on my path.", author: "Psalm 119:105" },
      { id: "ps6", text: "I praise you because I am fearfully and wonderfully made.", author: "Psalm 139:14" },
      { id: "ps7", text: "The Lord is close to the brokenhearted and saves those who are crushed in spirit.", author: "Psalm 34:18" },
      { id: "ps8", text: "Delight yourself in the Lord, and he will give you the desires of your heart.", author: "Psalm 37:4" },
    ],
  },
  {
    id: "proverbs",
    name: "Proverbs",
    icon: "🕊",
    color: "#9e8a60",
    builtIn: true,
    quotes: [
      { id: "pr1", text: "A gentle answer turns away wrath, but a harsh word stirs up anger.", author: "Proverbs 15:1" },
      { id: "pr2", text: "The beginning of wisdom is this: Get wisdom, and whatever you get, get insight.", author: "Proverbs 4:7" },
      { id: "pr3", text: "Pride goes before destruction, a haughty spirit before a fall.", author: "Proverbs 16:18" },
      { id: "pr4", text: "Iron sharpens iron, and one person sharpens another.", author: "Proverbs 27:17" },
      { id: "pr5", text: "She is clothed with strength and dignity; she can laugh at the days to come.", author: "Proverbs 31:25" },
      { id: "pr6", text: "The fear of the Lord is the beginning of wisdom.", author: "Proverbs 9:10" },
      { id: "pr7", text: "Do not forsake wisdom, and she will protect you; love her, and she will watch over you.", author: "Proverbs 4:6" },
    ],
  },
  {
    id: "new-testament",
    name: "New Testament",
    icon: "🌿",
    color: "#6b9e8a",
    builtIn: true,
    quotes: [
      { id: "nt1", text: "Love is patient, love is kind. It does not envy, it does not boast, it is not proud.", author: "1 Corinthians 13:4" },
      { id: "nt2", text: "Do not conform to the pattern of this world, but be transformed by the renewing of your mind.", author: "Romans 12:2" },
      { id: "nt3", text: "For it is by grace you have been saved, through faith — and this is not from yourselves, it is the gift of God.", author: "Ephesians 2:8" },
      { id: "nt4", text: "Do not be anxious about anything, but in every situation, by prayer and petition, with thanksgiving, present your requests to God.", author: "Philippians 4:6" },
      { id: "nt5", text: "But the fruit of the Spirit is love, joy, peace, forbearance, kindness, goodness, faithfulness, gentleness and self-control.", author: "Galatians 5:22-23" },
      { id: "nt6", text: "In the same way, let your light shine before others, that they may see your good deeds and glorify your Father in heaven.", author: "Matthew 5:16" },
      { id: "nt7", text: "And now these three remain: faith, hope and love. But the greatest of these is love.", author: "1 Corinthians 13:13" },
    ],
  },
  {
    id: "morning-devotion",
    name: "Morning Devotion",
    icon: "🌅",
    color: "#c9844c",
    builtIn: true,
    quotes: [
      { id: "md1", text: "Because of the Lord's great love we are not consumed, for his compassions never fail. They are new every morning; great is your faithfulness.", author: "Lamentations 3:22-23" },
      { id: "md2", text: "In the morning, Lord, you hear my voice; in the morning I lay my requests before you and wait expectantly.", author: "Psalm 5:3" },
      { id: "md3", text: "Satisfy us in the morning with your unfailing love, that we may sing for joy and be glad all our days.", author: "Psalm 90:14" },
      { id: "md4", text: "Very early in the morning, while it was still dark, Jesus got up, left the house and went off to a solitary place, where he prayed.", author: "Mark 1:35" },
      { id: "md5", text: "Let the morning bring me word of your unfailing love, for I have put my trust in you.", author: "Psalm 143:8" },
    ],
  },
];

// ─── Defaults ─────────────────────────────────────────────────────────────────
const DEFAULT_SETTINGS = {
  presets: {
    morning:   { enabled: true,  startH: 7,  startM: 0, endH: 12, endM: 0 },
    afternoon: { enabled: true,  startH: 12, startM: 0, endH: 17, endM: 0 },
    evening:   { enabled: false, startH: 18, startM: 0, endH: 21, endM: 0 },
  },
  customRanges: [],
  quotesPerWindow: 3,
};

const defaultSched = () => ({ enabled: true, expiryDate: null });

// ─── Helpers ──────────────────────────────────────────────────────────────────
const G = {
  gold: "#c9a84c", goldDim: "#7a6430", cream: "#e8dcc8", muted: "#6b6459",
  text: "#d4c9b4", bg: "#0d0c0b", surface: "#161512", border: "#2a2824", borderLight: "#3a3730",
};
const pad = (n) => String(n).padStart(2, "0");
const toMins = (h, m) => h * 60 + m;
const nowMins = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
const formatHM = (h, m) => `${h % 12 || 12}:${pad(m)} ${h >= 12 ? "PM" : "AM"}`;
const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

function formatDate(iso) {
  if (!iso) return "No expiry";
  const [y, m, d] = iso.split("-");
  return `${MONTHS[parseInt(m)-1]} ${parseInt(d)}, ${y}`;
}
function isExpired(iso) {
  if (!iso) return false;
  return new Date(iso + "T23:59:59") < new Date();
}
function daysLeft(iso) {
  if (!iso) return null;
  return Math.ceil((new Date(iso + "T23:59:59") - new Date()) / 86400000);
}

// ─── Notifications ────────────────────────────────────────────────────────────
async function scheduleNotifications(packs, schedules, settings) {
  await Notifications.cancelAllScheduledNotificationsAsync();
  const perm = Device.isDevice ? (await Notifications.requestPermissionsAsync()).status === "granted" : false;
  if (!perm) return;

  const active = packs.filter(p => { const s = schedules[p.id] || defaultSched(); return s.enabled && !isExpired(s.expiryDate); });
  if (!active.length) return;

  const nm = nowMins();
  const wins = [];
  Object.values(settings.presets).forEach(w => { if (w.enabled) wins.push({ s: toMins(w.startH, w.startM), e: toMins(w.endH, w.endM) }); });
  settings.customRanges.forEach(w => wins.push({ s: toMins(w.startH, w.startM), e: toMins(w.endH, w.endM) }));

  const now = new Date();
  for (const win of wins) {
    const eff = Math.max(win.s, nm + 2), dur = win.e - eff;
    if (dur <= 0) continue;
    const times = Array.from({ length: settings.quotesPerWindow }, () => eff + Math.random() * dur).sort((a,b) => a - b);
    for (const t of times) {
      const delay = (t - nm) * 60000;
      if (delay < 5000) continue;
      const pack = active[Math.floor(Math.random() * active.length)];
      const q = pack.quotes[Math.floor(Math.random() * pack.quotes.length)];
      await Notifications.scheduleNotificationAsync({
        content: { title: q.author || pack.name, body: q.text },
        trigger: { date: new Date(now.getTime() + delay) },
      });
    }
  }
}

// ─── Sub-components ───────────────────────────────────────────────────────────
function Toggle({ value, onToggle }) {
  return (
    <TouchableOpacity onPress={onToggle} style={[ss.toggle, value ? ss.toggleOn : ss.toggleOff]}>
      <View style={[ss.thumb, value ? ss.thumbOn : ss.thumbOff]} />
    </TouchableOpacity>
  );
}

function TimePicker({ hour, minute, onChange, disabled }) {
  return (
    <View style={[ss.timePicker, disabled && { opacity: 0.3 }]}>
      <TextInput style={ss.timeInput} value={pad(hour)} keyboardType="number-pad" maxLength={2} editable={!disabled}
        onChangeText={v => onChange(Math.min(23, Math.max(0, parseInt(v)||0)), minute)} />
      <Text style={{ color: G.muted, fontSize: 14 }}>:</Text>
      <TextInput style={ss.timeInput} value={pad(minute)} keyboardType="number-pad" maxLength={2} editable={!disabled}
        onChangeText={v => onChange(hour, Math.min(59, Math.max(0, parseInt(v)||0)))} />
    </View>
  );
}

function DateModal({ visible, current, onSave, onClear, onClose }) {
  const [y, setY] = useState(""); const [m, setM] = useState(""); const [d, setD] = useState("");
  useEffect(() => {
    if (current) { const [cy,cm,cd] = current.split("-"); setY(cy); setM(cm); setD(cd); }
    else { setY(""); setM(""); setD(""); }
  }, [current, visible]);

  const save = () => {
    const yi = parseInt(y), mi = parseInt(m), di = parseInt(d);
    if (!yi || !mi || !di || mi<1||mi>12||di<1||di>31) { Alert.alert("Invalid date"); return; }
    onSave(`${yi}-${pad(mi)}-${pad(di)}`);
  };
  return (
    <Modal transparent animationType="fade" visible={visible} onRequestClose={onClose}>
      <View style={ss.overlay}>
        <View style={ss.modalBox}>
          <Text style={ss.modalTitle}>Set Expiry Date</Text>
          <Text style={ss.modalSub}>Quotes from this pack will stop appearing after this date.</Text>
          <View style={{ flexDirection: "row", gap: 12, marginBottom: 20 }}>
            {[["YEAR","YYYY",4,y,setY],["MONTH","MM",2,m,setM],["DAY","DD",2,d,setD]].map(([lbl,ph,ml,val,set]) => (
              <View key={lbl} style={{ flex: 1 }}>
                <Text style={ss.dateLabel}>{lbl}</Text>
                <TextInput style={ss.dateInput} placeholder={ph} placeholderTextColor={G.muted}
                  keyboardType="number-pad" maxLength={ml} value={val} onChangeText={set} />
              </View>
            ))}
          </View>
          <View style={{ flexDirection: "row", gap: 8, justifyContent: "flex-end" }}>
            <TouchableOpacity style={ss.modalSecBtn} onPress={onClear}><Text style={ss.modalSecText}>No Expiry</Text></TouchableOpacity>
            <TouchableOpacity style={ss.modalSecBtn} onPress={onClose}><Text style={ss.modalSecText}>Cancel</Text></TouchableOpacity>
            <TouchableOpacity style={ss.modalPriBtn} onPress={save}><Text style={ss.modalPriText}>Save</Text></TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

function QuoteViewModal({ pack, visible, onClose }) {
  if (!pack) return null;
  return (
    <Modal transparent animationType="slide" visible={visible} onRequestClose={onClose}>
      <View style={ss.overlay}>
        <View style={[ss.modalBox, { maxHeight: "80%", padding: 0 }]}>
          <View style={{ flexDirection:"row", justifyContent:"space-between", alignItems:"center", padding: 18, borderBottomWidth:1, borderBottomColor:G.border }}>
            <Text style={[ss.modalTitle, { marginBottom: 0 }]}>{pack.icon} {pack.name}</Text>
            <TouchableOpacity onPress={onClose}><Text style={{ color: G.muted, fontSize: 24 }}>×</Text></TouchableOpacity>
          </View>
          <ScrollView style={{ padding: 18 }}>
            {pack.quotes.map((q, i) => (
              <View key={q.id}>
                <Text style={{ fontFamily: isIOS?"Georgia":"serif", fontSize:15, color:G.cream, fontStyle:"italic", lineHeight:22 }}>"{q.text}"</Text>
                {!!q.author && <Text style={{ fontSize:11, color:G.gold, marginTop:4, letterSpacing:0.5 }}>— {q.author}</Text>}
                {i < pack.quotes.length-1 && <View style={{ height:1, backgroundColor:G.border, marginVertical:14 }} />}
              </View>
            ))}
            <View style={{ height: 20 }} />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

function PackCard({ pack, sched, onToggle, onDatePress, onViewQuotes, onDelete }) {
  const expired = isExpired(sched.expiryDate);
  const days    = daysLeft(sched.expiryDate);
  const warn    = days !== null && days <= 7 && days > 0;
  return (
    <View style={[ss.packCard, expired && { borderColor:"#6b3030" }, (!sched.enabled||expired) && { opacity:0.65 }]}>
      <View style={[ss.packStripe, { backgroundColor: pack.color }]} />
      <View style={{ flex:1, paddingRight:8 }}>
        <View style={{ flexDirection:"row", alignItems:"flex-start", padding:14, paddingBottom:8 }}>
          <Text style={{ fontSize:24, marginRight:10, marginTop:2 }}>{pack.icon}</Text>
          <View style={{ flex:1 }}>
            <Text style={{ fontFamily:isIOS?"Georgia":"serif", fontSize:16, color:G.cream, fontWeight:"500" }}>{pack.name}</Text>
            <Text style={{ fontSize:11, color:G.muted, marginTop:2 }}>{pack.quotes.length} quotes{pack.builtIn?" · Built-in":" · Custom"}</Text>
          </View>
          <Toggle value={sched.enabled && !expired} onToggle={onToggle} />
        </View>

        {/* Expiry */}
        <View style={{ flexDirection:"row", alignItems:"center", paddingHorizontal:14, paddingBottom:8 }}>
          <View style={{ flex:1 }}>
            {expired
              ? <Text style={{ fontSize:11, color:"#c06060" }}>⚠ Expired · {formatDate(sched.expiryDate)}</Text>
              : <Text style={{ fontSize:11, color: warn ? "#d4a04c" : G.muted }}>
                  {sched.expiryDate ? `Ends ${formatDate(sched.expiryDate)} · ${days} day${days===1?"":"s"} left` : "No expiry date"}
                </Text>
            }
          </View>
          <TouchableOpacity onPress={onDatePress} style={ss.smallBtn}>
            <Text style={ss.smallBtnText}>{sched.expiryDate?"Edit":"Set"} Expiry</Text>
          </TouchableOpacity>
        </View>

        {/* Action row */}
        <View style={{ flexDirection:"row", gap:8, paddingHorizontal:14, paddingBottom:14 }}>
          <TouchableOpacity onPress={onViewQuotes} style={[ss.smallBtn, { flex:1, alignItems:"center" }]}>
            <Text style={ss.smallBtnText}>View Quotes ›</Text>
          </TouchableOpacity>
          {!pack.builtIn && (
            <TouchableOpacity onPress={onDelete} style={[ss.smallBtn, { borderColor:"#6b3030" }]}>
              <Text style={[ss.smallBtnText, { color:"#c06060" }]}>Delete</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  );
}

// ─── Main App ─────────────────────────────────────────────────────────────────
const isIOS = Platform.OS === "ios";

export default function App() {
  const [packs, setPacks]             = useState([...BUILTIN_PACKS]);
  const [schedules, setSchedules]     = useState({});
  const [settings, setSettings]       = useState(DEFAULT_SETTINGS);
  const [currentQuote, setCurrentQuote] = useState(null);
  const [currentPack,  setCurrentPack]  = useState(null);
  const [activeTab, setActiveTab]     = useState("display");
  const [loaded, setLoaded]           = useState(false);
  const [toast, setToast]             = useState("");
  const fade = useRef(new Animated.Value(0)).current;

  // New pack / quote inputs
  const [newPackName,    setNewPackName]    = useState("");
  const [selectedPackId, setSelectedPackId] = useState(null);
  const [newQuoteText,   setNewQuoteText]   = useState("");
  const [newQuoteAuthor, setNewQuoteAuthor] = useState("");

  // Modals
  const [dateModalPack, setDateModalPack] = useState(null);
  const [viewModalPack, setViewModalPack] = useState(null);

  // ── Load ────────────────────────────────────────────────────────────────────
  useEffect(() => {
    (async () => {
      const [pR, sR, scR, lR] = await Promise.all([
        AsyncStorage.getItem(PACKS_KEY),
        AsyncStorage.getItem(SETTINGS_KEY),
        AsyncStorage.getItem(SCHEDULES_KEY),
        AsyncStorage.getItem(LAST_KEY),
      ]);
      let loadedPacks = [...BUILTIN_PACKS];
      if (pR) {
        const saved = JSON.parse(pR);
        const custom = saved.filter(p => !p.builtIn);
        loadedPacks = [...BUILTIN_PACKS, ...custom];
      }
      setPacks(loadedPacks);
      if (sR)  setSettings(JSON.parse(sR));
      if (scR) setSchedules(JSON.parse(scR));
      else {
        const def = {}; BUILTIN_PACKS.forEach(p => { def[p.id] = defaultSched(); }); setSchedules(def);
      }
      if (lR) { const l = JSON.parse(lR); setCurrentQuote(l.quote); setCurrentPack(l.pack); }
      setLoaded(true);
    })();
  }, []);

  // ── Persist ─────────────────────────────────────────────────────────────────
  useEffect(() => { if (!loaded) return; AsyncStorage.setItem(PACKS_KEY, JSON.stringify(packs)); }, [packs, loaded]);
  useEffect(() => { if (!loaded) return; AsyncStorage.setItem(SCHEDULES_KEY, JSON.stringify(schedules)); }, [schedules, loaded]);
  useEffect(() => { if (!loaded) return; AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); }, [settings, loaded]);
  useEffect(() => { if (!loaded) return; scheduleNotifications(packs, schedules, settings); }, [packs, schedules, settings, loaded]);

  useEffect(() => {
    const sub = Notifications.addNotificationResponseReceivedListener(() => setActiveTab("display"));
    return () => sub.remove();
  }, []);

  // ── Toast ────────────────────────────────────────────────────────────────────
  const showToast = useCallback((msg) => {
    setToast(msg);
    Animated.sequence([
      Animated.timing(fade, { toValue:1, duration:200, useNativeDriver:true }),
      Animated.delay(1800),
      Animated.timing(fade, { toValue:0, duration:300, useNativeDriver:true }),
    ]).start(() => setToast(""));
  }, [fade]);

  // ── Show random quote ────────────────────────────────────────────────────────
  const showRandom = useCallback((p=packs, s=schedules) => {
    const active = p.filter(pk => { const sc = s[pk.id]||defaultSched(); return sc.enabled && !isExpired(sc.expiryDate); });
    if (!active.length) { showToast("No active packs!"); return; }
    const pack = active[Math.floor(Math.random()*active.length)];
    const q    = pack.quotes[Math.floor(Math.random()*pack.quotes.length)];
    setCurrentQuote(q); setCurrentPack(pack);
    AsyncStorage.setItem(LAST_KEY, JSON.stringify({ quote:q, pack }));
    setActiveTab("display");
  }, [packs, schedules, showToast]);

  // ── Schedule helpers ─────────────────────────────────────────────────────────
  const getSched = (id) => schedules[id] || defaultSched();
  const updateSched = (id, patch) => setSchedules(s => ({ ...s, [id]: { ...getSched(id), ...patch } }));

  // ── Pack helpers ─────────────────────────────────────────────────────────────
  const addPack = () => {
    if (!newPackName.trim()) return;
    const id = "custom-" + Date.now();
    const pack = { id, name: newPackName.trim(), icon:"📝", color:G.goldDim, builtIn:false, quotes:[] };
    setPacks(p => [...p, pack]);
    updateSched(id, defaultSched());
    setNewPackName(""); setSelectedPackId(id);
    showToast("Pack created!");
  };

  const deletePack = (id) => {
    Alert.alert("Delete Pack","This will permanently delete this pack and all its quotes.",[
      { text:"Cancel", style:"cancel" },
      { text:"Delete", style:"destructive", onPress:() => {
        setPacks(p => p.filter(pk => pk.id !== id));
        setSchedules(s => { const n={...s}; delete n[id]; return n; });
        if (selectedPackId===id) setSelectedPackId(null);
        showToast("Pack deleted");
      }},
    ]);
  };

  const addQuote = (packId) => {
    if (!newQuoteText.trim()) return;
    const q = { id:"q-"+Date.now(), text:newQuoteText.trim(), author:newQuoteAuthor.trim() };
    setPacks(p => p.map(pk => pk.id===packId ? { ...pk, quotes:[...pk.quotes, q] } : pk));
    setNewQuoteText(""); setNewQuoteAuthor(""); showToast("Quote added!");
  };

  const removeQuote = (packId, qid) => {
    setPacks(p => p.map(pk => pk.id===packId ? { ...pk, quotes:pk.quotes.filter(q=>q.id!==qid) } : pk));
  };

  // ── Settings helpers ─────────────────────────────────────────────────────────
  const updatePreset = (name, field, value) =>
    setSettings(s => ({ ...s, presets: { ...s.presets, [name]: { ...s.presets[name], [field]:value } } }));
  const addRange = () =>
    setSettings(s => ({ ...s, customRanges:[...s.customRanges, { startH:9,startM:0,endH:10,endM:0 }] }));
  const updateRange = (i, f, v) =>
    setSettings(s => { const cr=[...s.customRanges]; cr[i]={...cr[i],[f]:v}; return {...s,customRanges:cr}; });
  const removeRange = (i) =>
    setSettings(s => ({ ...s, customRanges:s.customRanges.filter((_,idx)=>idx!==i) }));

  const ICONS  = { morning:"☀️", afternoon:"🌤", evening:"🌙" };
  const LABELS = { morning:"Morning", afternoon:"Afternoon", evening:"Evening" };
  const activeCnt = packs.filter(p => { const s=getSched(p.id); return s.enabled&&!isExpired(s.expiryDate); }).length;
  const selectedPack = packs.find(p => p.id === selectedPackId);

  return (
    <View style={ss.root}>
      <StatusBar barStyle="light-content" backgroundColor={G.bg} />

      {/* Header */}
      <View style={ss.header}>
        <View>
          <Text style={ss.title}>Daily Quotes</Text>
          <Text style={ss.meta}>{activeCnt} active pack{activeCnt!==1?"s":""} · {packs.reduce((a,p)=>a+p.quotes.length,0)} quotes</Text>
        </View>
        <TouchableOpacity style={[ss.btnPri, !activeCnt&&ss.btnOff]} onPress={()=>showRandom()} disabled={!activeCnt}>
          <Text style={ss.btnPriTxt}>Show Now</Text>
        </TouchableOpacity>
      </View>

      {/* Tabs */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={ss.tabBar} contentContainerStyle={{ flexDirection:"row" }}>
        {["display","packs","my quotes","schedule"].map(t => (
          <TouchableOpacity key={t} style={[ss.tab, activeTab===t&&ss.tabOn]} onPress={()=>setActiveTab(t)}>
            <Text style={[ss.tabTxt, activeTab===t&&ss.tabTxtOn]}>{t}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <ScrollView style={{ flex:1 }} contentContainerStyle={ss.body} keyboardShouldPersistTaps="handled">

        {/* ── DISPLAY ── */}
        {activeTab==="display" && (
          <>
            {currentQuote ? (
              <View style={ss.quoteCard}>
                {currentPack && (
                  <View style={[ss.badge, { backgroundColor:currentPack.color+"33" }]}>
                    <Text style={[ss.badgeTxt, { color:currentPack.color }]}>{currentPack.icon} {currentPack.name}</Text>
                  </View>
                )}
                <Text style={ss.qMark}>"</Text>
                <Text style={ss.qText}>{currentQuote.text}</Text>
                {!!currentQuote.author && <Text style={ss.qAuth}>— {currentQuote.author}</Text>}
                <View style={ss.div} />
                <TouchableOpacity style={[ss.nextBtn, activeCnt<1&&ss.btnOff]} onPress={()=>showRandom()} disabled={activeCnt<1}>
                  <Text style={ss.nextBtnTxt}>Next quote →</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={ss.empty}>
                <Text style={{ fontSize:32, opacity:0.4, marginBottom:10 }}>✦</Text>
                <Text style={ss.emptyTitle}>No quote yet</Text>
                <Text style={ss.emptySub}>Enable a pack in the Packs tab, then tap Show Now</Text>
              </View>
            )}

            <Text style={ss.secHead}>Your Packs</Text>
            {packs.map(p => {
              const sc=getSched(p.id), exp=isExpired(sc.expiryDate), d=daysLeft(sc.expiryDate);
              return (
                <View key={p.id} style={[ss.pill, { borderColor: sc.enabled&&!exp ? (p.color||G.gold)+"66" : G.border }]}>
                  <View style={[ss.pillDot, { backgroundColor: sc.enabled&&!exp ? p.color||G.gold : G.border }]} />
                  <Text style={[ss.pillName, (!sc.enabled||exp)&&{ color:G.muted }]}>{p.icon} {p.name}</Text>
                  <Text style={ss.pillMeta}>{exp?"Expired":d!==null?`${d}d left`:"No expiry"}</Text>
                </View>
              );
            })}
          </>
        )}

        {/* ── PACKS ── */}
        {activeTab==="packs" && (
          <>
            <Text style={ss.secHead}>Christian Packs</Text>
            {packs.filter(p=>p.builtIn).map(p => (
              <PackCard key={p.id} pack={p} sched={getSched(p.id)}
                onToggle={()=>updateSched(p.id,{enabled:!getSched(p.id).enabled})}
                onDatePress={()=>setDateModalPack(p)}
                onViewQuotes={()=>setViewModalPack(p)}
              />
            ))}

            <Text style={[ss.secHead,{marginTop:20}]}>Custom Packs</Text>
            {packs.filter(p=>!p.builtIn).length===0 && <Text style={ss.emptyMeta}>No custom packs yet.</Text>}
            {packs.filter(p=>!p.builtIn).map(p => (
              <PackCard key={p.id} pack={p} sched={getSched(p.id)}
                onToggle={()=>updateSched(p.id,{enabled:!getSched(p.id).enabled})}
                onDatePress={()=>setDateModalPack(p)}
                onViewQuotes={()=>setViewModalPack(p)}
                onDelete={()=>deletePack(p.id)}
              />
            ))}

            <View style={[ss.addBox, {marginTop:12}]}>
              <Text style={ss.addLabel}>Create New Pack</Text>
              <TextInput style={ss.input} placeholder="Pack name…" placeholderTextColor={G.muted} value={newPackName} onChangeText={setNewPackName} />
              <TouchableOpacity style={[ss.btnPri,{marginTop:10},!newPackName.trim()&&ss.btnOff]} onPress={addPack} disabled={!newPackName.trim()}>
                <Text style={ss.btnPriTxt}>Create Pack</Text>
              </TouchableOpacity>
            </View>
          </>
        )}

        {/* ── MY QUOTES ── */}
        {activeTab==="my quotes" && (
          <>
            <Text style={ss.secHead}>Select Custom Pack</Text>
            {packs.filter(p=>!p.builtIn).length===0
              ? <Text style={ss.emptyMeta}>Create a custom pack in the Packs tab first.</Text>
              : <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{marginBottom:16}}>
                  {packs.filter(p=>!p.builtIn).map(p => (
                    <TouchableOpacity key={p.id}
                      style={[ss.chip, selectedPackId===p.id&&ss.chipOn]}
                      onPress={()=>setSelectedPackId(p.id)}
                    >
                      <Text style={[ss.chipTxt, selectedPackId===p.id&&ss.chipTxtOn]}>{p.icon} {p.name}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
            }

            {selectedPack && (
              <>
                <View style={ss.addBox}>
                  <Text style={ss.addLabel}>Add to "{selectedPack.name}"</Text>
                  <TextInput style={[ss.input,{minHeight:70,textAlignVertical:"top"}]} multiline
                    placeholder="Quote text…" placeholderTextColor={G.muted} value={newQuoteText} onChangeText={setNewQuoteText} />
                  <TextInput style={ss.input} placeholder="Author (optional)" placeholderTextColor={G.muted} value={newQuoteAuthor} onChangeText={setNewQuoteAuthor} />
                  <TouchableOpacity style={[ss.btnPri,{marginTop:10},!newQuoteText.trim()&&ss.btnOff]}
                    onPress={()=>addQuote(selectedPack.id)} disabled={!newQuoteText.trim()}>
                    <Text style={ss.btnPriTxt}>Add Quote</Text>
                  </TouchableOpacity>
                </View>

                <Text style={ss.secHead}>{selectedPack.quotes.length} Quotes</Text>
                {selectedPack.quotes.length===0 && <Text style={ss.emptyMeta}>No quotes yet.</Text>}
                {selectedPack.quotes.map(q => (
                  <View key={q.id} style={ss.qRow}>
                    <View style={{flex:1}}>
                      <Text style={ss.qRowTxt}>"{q.text}"</Text>
                      {!!q.author && <Text style={ss.qRowAuth}>— {q.author}</Text>}
                    </View>
                    <TouchableOpacity onPress={()=>removeQuote(selectedPack.id,q.id)} style={{paddingLeft:10,justifyContent:"center"}}>
                      <Text style={{fontSize:22,color:G.borderLight}}>×</Text>
                    </TouchableOpacity>
                  </View>
                ))}
              </>
            )}
          </>
        )}

        {/* ── SCHEDULE ── */}
        {activeTab==="schedule" && (
          <>
            <View style={ss.section}>
              <View style={ss.secHdr}><Text style={ss.secLbl}>Quotes per window</Text></View>
              <View style={{padding:14}}>
                <Text style={{fontSize:11,color:G.muted,marginBottom:12}}>How many random quotes appear per active time window each day</Text>
                <View style={{flexDirection:"row",gap:8}}>
                  {[1,2,3,4,5].map(n=>(
                    <TouchableOpacity key={n} style={[ss.cntBtn, settings.quotesPerWindow===n&&ss.cntBtnOn]}
                      onPress={()=>setSettings(s=>({...s,quotesPerWindow:n}))}>
                      <Text style={[{color:G.muted,fontSize:14},settings.quotesPerWindow===n&&{color:G.gold}]}>{n}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            </View>

            <View style={ss.section}>
              <View style={ss.secHdr}><Text style={ss.secLbl}>Daily time windows</Text></View>
              <View style={{padding:14}}>
                {Object.entries(settings.presets).map(([name,w])=>(
                  <View key={name} style={{paddingVertical:12,borderBottomWidth:1,borderBottomColor:G.border,flexDirection:"row",alignItems:"center"}}>
                    <View style={{flex:1}}>
                      <Text style={{color:G.text,fontSize:13,marginBottom:6}}>{ICONS[name]} {LABELS[name]}</Text>
                      <View style={{flexDirection:"row",alignItems:"center",gap:6}}>
                        <TimePicker hour={w.startH} minute={w.startM} disabled={!w.enabled}
                          onChange={(h,m)=>{updatePreset(name,"startH",h);updatePreset(name,"startM",m);}} />
                        <Text style={{color:G.muted,fontSize:12,paddingHorizontal:2}}>to</Text>
                        <TimePicker hour={w.endH} minute={w.endM} disabled={!w.enabled}
                          onChange={(h,m)=>{updatePreset(name,"endH",h);updatePreset(name,"endM",m);}} />
                      </View>
                    </View>
                    <Toggle value={w.enabled} onToggle={()=>updatePreset(name,"enabled",!w.enabled)} />
                  </View>
                ))}
              </View>
            </View>

            <View style={ss.section}>
              <View style={[ss.secHdr,{flexDirection:"row",justifyContent:"space-between"}]}>
                <Text style={ss.secLbl}>Custom ranges</Text>
                <TouchableOpacity onPress={addRange} style={ss.smallBtn}><Text style={ss.smallBtnText}>+ Add</Text></TouchableOpacity>
              </View>
              <View style={{padding:14}}>
                {settings.customRanges.length===0&&<Text style={{color:G.muted,fontSize:12}}>No custom ranges.</Text>}
                {settings.customRanges.map((w,i)=>(
                  <View key={i} style={{flexDirection:"row",alignItems:"center",gap:6,marginBottom:10}}>
                    <TimePicker hour={w.startH} minute={w.startM}
                      onChange={(h,m)=>{updateRange(i,"startH",h);updateRange(i,"startM",m);}} />
                    <Text style={{color:G.muted,fontSize:12,paddingHorizontal:2}}>to</Text>
                    <TimePicker hour={w.endH} minute={w.endM}
                      onChange={(h,m)=>{updateRange(i,"endH",h);updateRange(i,"endM",m);}} />
                    <TouchableOpacity onPress={()=>removeRange(i)} style={{paddingLeft:8}}>
                      <Text style={{fontSize:22,color:G.borderLight}}>×</Text>
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            </View>

            <TouchableOpacity style={[ss.btnPri,{width:"100%",marginTop:4}]}
              onPress={async()=>{await scheduleNotifications(packs,schedules,settings);showToast("Schedule applied!");}}>
              <Text style={ss.btnPriTxt}>Apply Schedule</Text>
            </TouchableOpacity>
          </>
        )}
      </ScrollView>

      {/* Modals */}
      <DateModal visible={!!dateModalPack} current={dateModalPack?getSched(dateModalPack.id).expiryDate:null}
        onSave={date=>{updateSched(dateModalPack.id,{expiryDate:date});setDateModalPack(null);showToast("Expiry set!");}}
        onClear={()=>{updateSched(dateModalPack.id,{expiryDate:null});setDateModalPack(null);showToast("Expiry cleared");}}
        onClose={()=>setDateModalPack(null)} />
      <QuoteViewModal pack={viewModalPack} visible={!!viewModalPack} onClose={()=>setViewModalPack(null)} />

      {!!toast && (
        <Animated.View style={[ss.toast,{opacity:fade}]}>
          <Text style={{color:"#0d0c0b",fontSize:12,fontWeight:"600"}}>{toast}</Text>
        </Animated.View>
      )}
    </View>
  );
}

// ─── Styles ────────────────────────────────────────────────────────────────────
const ss = StyleSheet.create({
  root: { flex:1, backgroundColor:G.bg, paddingTop: isIOS ? 44 : (StatusBar.currentHeight||24) },
  header: { flexDirection:"row", justifyContent:"space-between", alignItems:"center", padding:18, borderBottomWidth:1, borderBottomColor:G.border, backgroundColor:G.surface },
  title: { fontFamily:isIOS?"Georgia":"serif", fontSize:22, color:G.cream, fontWeight:"500" },
  meta: { fontSize:11, color:G.muted, marginTop:2 },

  btnPri: { backgroundColor:G.gold, paddingHorizontal:16, paddingVertical:10, alignItems:"center", borderRadius:2 },
  btnOff: { opacity:0.3 },
  btnPriTxt: { color:"#0d0c0b", fontSize:11, fontWeight:"600", letterSpacing:1, textTransform:"uppercase" },

  tabBar: { backgroundColor:G.surface, borderBottomWidth:1, borderBottomColor:G.border, flexGrow:0 },
  tab: { paddingVertical:13, paddingHorizontal:18, borderBottomWidth:2, borderBottomColor:"transparent" },
  tabOn: { borderBottomColor:G.gold },
  tabTxt: { fontSize:10, color:G.muted, letterSpacing:1, textTransform:"uppercase" },
  tabTxtOn: { color:G.gold },

  body: { padding:18, paddingBottom:60 },
  secHead: { fontSize:10, color:G.muted, textTransform:"uppercase", letterSpacing:1, marginBottom:10, marginTop:4 },

  quoteCard: { borderWidth:1, borderColor:G.borderLight, padding:28, alignItems:"center", backgroundColor:G.surface, borderRadius:2, marginBottom:20 },
  badge: { paddingHorizontal:10, paddingVertical:4, borderRadius:12, marginBottom:14 },
  badgeTxt: { fontSize:11, fontWeight:"600", letterSpacing:0.5 },
  qMark: { fontFamily:isIOS?"Georgia":"serif", fontSize:52, color:G.goldDim, lineHeight:56 },
  qText: { fontFamily:isIOS?"Georgia":"serif", fontSize:20, color:G.cream, fontStyle:"italic", textAlign:"center", lineHeight:30 },
  qAuth: { marginTop:14, fontSize:11, color:G.gold, letterSpacing:1, textTransform:"uppercase" },
  div: { width:36, height:1, backgroundColor:G.borderLight, marginVertical:16 },
  nextBtn: { borderWidth:1, borderColor:G.borderLight, paddingHorizontal:18, paddingVertical:8, borderRadius:2 },
  nextBtnTxt: { color:G.muted, fontSize:11 },

  empty: { alignItems:"center", paddingVertical:50 },
  emptyTitle: { fontFamily:isIOS?"Georgia":"serif", fontSize:20, color:G.cream, opacity:0.5 },
  emptySub: { fontSize:12, color:G.muted, marginTop:8, textAlign:"center" },
  emptyMeta: { fontSize:12, color:G.muted, marginBottom:12 },

  pill: { flexDirection:"row", alignItems:"center", borderWidth:1, borderRadius:6, padding:10, marginBottom:6, backgroundColor:G.surface },
  pillDot: { width:7, height:7, borderRadius:4, marginRight:10 },
  pillName: { flex:1, color:G.text, fontSize:13 },
  pillMeta: { fontSize:11, color:G.muted },

  packCard: { borderWidth:1, borderColor:G.borderLight, marginBottom:12, backgroundColor:G.surface, flexDirection:"row", borderRadius:4, overflow:"hidden" },
  packStripe: { width:4 },

  smallBtn: { borderWidth:1, borderColor:G.borderLight, paddingHorizontal:10, paddingVertical:5, borderRadius:2 },
  smallBtnText: { fontSize:10, color:G.muted, textTransform:"uppercase", letterSpacing:0.5 },

  addBox: { borderWidth:1, borderColor:G.borderLight, padding:16, marginBottom:20, backgroundColor:G.surface, borderRadius:2 },
  addLabel: { fontSize:10, textTransform:"uppercase", letterSpacing:1, color:G.muted, marginBottom:6 },
  input: { backgroundColor:G.bg, borderWidth:1, borderColor:G.border, color:G.text, padding:10, fontSize:13, marginTop:8 },

  chip: { borderWidth:1, borderColor:G.border, paddingHorizontal:14, paddingVertical:7, borderRadius:16, marginRight:8, backgroundColor:G.surface },
  chipOn: { borderColor:G.gold, backgroundColor:"rgba(201,168,76,0.12)" },
  chipTxt: { color:G.muted, fontSize:12 },
  chipTxtOn: { color:G.gold },

  qRow: { flexDirection:"row", borderWidth:1, borderColor:G.border, padding:12, marginBottom:8, backgroundColor:G.surface, borderRadius:2 },
  qRowTxt: { fontFamily:isIOS?"Georgia":"serif", fontSize:14, color:G.cream, lineHeight:20 },
  qRowAuth: { fontSize:10, color:G.gold, letterSpacing:0.5, marginTop:4 },

  section: { borderWidth:1, borderColor:G.border, marginBottom:14, backgroundColor:G.surface, borderRadius:2 },
  secHdr: { padding:13, borderBottomWidth:1, borderBottomColor:G.border },
  secLbl: { fontSize:10, textTransform:"uppercase", letterSpacing:1, color:G.muted },
  cntBtn: { width:40, height:40, borderWidth:1, borderColor:G.border, justifyContent:"center", alignItems:"center", backgroundColor:G.bg, borderRadius:2 },
  cntBtnOn: { borderColor:G.gold, backgroundColor:"rgba(201,168,76,0.1)" },

  timePicker: { flexDirection:"row", alignItems:"center", borderWidth:1, borderColor:G.border, backgroundColor:G.bg, borderRadius:2 },
  timeInput: { color:G.text, fontSize:13, padding:7, width:34, textAlign:"center" },

  toggle: { width:42, height:24, borderRadius:12, justifyContent:"center", marginLeft:12 },
  toggleOn: { backgroundColor:G.gold }, toggleOff: { backgroundColor:G.borderLight },
  thumb: { width:18, height:18, borderRadius:9, backgroundColor:"#fff", position:"absolute" },
  thumbOn: { right:3 }, thumbOff: { left:3 },

  overlay: { flex:1, backgroundColor:"rgba(0,0,0,0.75)", justifyContent:"center", alignItems:"center", padding:20 },
  modalBox: { backgroundColor:G.surface, borderWidth:1, borderColor:G.borderLight, padding:24, width:"100%", borderRadius:4 },
  modalTitle: { fontFamily:isIOS?"Georgia":"serif", fontSize:18, color:G.cream, marginBottom:6 },
  modalSub: { fontSize:12, color:G.muted, marginBottom:20, lineHeight:18 },
  dateLabel: { fontSize:9, color:G.muted, letterSpacing:1, textTransform:"uppercase", marginBottom:6 },
  dateInput: { backgroundColor:G.bg, borderWidth:1, borderColor:G.border, color:G.text, padding:10, fontSize:15, textAlign:"center", borderRadius:2 },
  modalSecBtn: { borderWidth:1, borderColor:G.borderLight, paddingHorizontal:14, paddingVertical:9, borderRadius:2 },
  modalSecText: { color:G.muted, fontSize:12 },
  modalPriBtn: { backgroundColor:G.gold, paddingHorizontal:14, paddingVertical:9, borderRadius:2 },
  modalPriText: { color:"#0d0c0b", fontSize:12, fontWeight:"600" },

  toast: { position:"absolute", bottom:28, alignSelf:"center", backgroundColor:G.gold, paddingHorizontal:18, paddingVertical:9, borderRadius:4 },
});
