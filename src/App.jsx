import { useState, useEffect } from "react";
import {
  signUp,
  logIn,
  logOut,
  watchAuth,
  getUserDoc,
  updateUserDoc,
  watchAllUsers,
} from "./firebase";

// ── Avatar ───────────────────────────────────────────────────────────────
function Avatar({ name, pic, size = 48 }) {
  const initials = name ? name.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase() : "?";
  const colors = ["#6C63FF", "#F59E0B", "#10B981", "#EF4444", "#3B82F6", "#EC4899"];
  const bg = colors[(name?.charCodeAt(0) || 0) % colors.length];
  return pic ? (
    <img
      src={pic}
      alt={name}
      style={{ width: size, height: size, borderRadius: "50%", objectFit: "cover", border: "2px solid #2a2a3a" }}
    />
  ) : (
    <div
      style={{
        width: size, height: size, borderRadius: "50%", background: bg,
        display: "flex", alignItems: "center", justifyContent: "center",
        fontWeight: 700, fontSize: size * 0.38, color: "#fff",
        border: "2px solid #2a2a3a", flexShrink: 0,
      }}
    >
      {initials}
    </div>
  );
}

// ── GitHub-style activity grid ────────────────────────────────────────────
function ActivityGrid({ gymDays = {} }) {
  const today = new Date();
  const weeks = 26;
  const days = weeks * 7;
  const cells = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    cells.push({ key, active: !!gymDays[key] });
  }
  const pad = today.getDay();
  const grid = [];
  for (let w = 0; w < weeks; w++) {
    const col = [];
    for (let d = 0; d < 7; d++) {
      const idx = w * 7 + d - ((7 - pad - 1 + 7) % 7);
      col.push(idx >= 0 && idx < cells.length ? cells[idx] : null);
    }
    grid.push(col);
  }
  const months = [];
  let lastMonth = -1;
  grid.forEach((col, wi) => {
    const first = col.find((c) => c);
    if (first) {
      const m = new Date(first.key).getMonth();
      if (m !== lastMonth) {
        months.push({ wi, label: new Date(first.key).toLocaleString("default", { month: "short" }) });
        lastMonth = m;
      }
    }
  });
  const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  return (
    <div style={{ overflowX: "auto" }}>
      <div style={{ position: "relative", paddingTop: 20, paddingLeft: 32 }}>
        {months.map(({ wi, label }) => (
          <span key={wi} style={{ position: "absolute", top: 0, left: 32 + wi * 14, fontSize: 10, color: "#888", whiteSpace: "nowrap" }}>
            {label}
          </span>
        ))}
        <div style={{ display: "flex", gap: 2 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 2, marginRight: 4 }}>
            {DAYS.map((d, i) => (
              <div key={d} style={{ height: 12, fontSize: 9, color: i % 2 === 1 ? "#666" : "transparent", lineHeight: "12px" }}>
                {d}
              </div>
            ))}
          </div>
          {grid.map((col, wi) => (
            <div key={wi} style={{ display: "flex", flexDirection: "column", gap: 2 }}>
              {col.map((cell, di) => (
                <div
                  key={di}
                  title={cell?.key}
                  style={{
                    width: 12, height: 12, borderRadius: 2,
                    background: !cell ? "transparent" : cell.active ? "#22c55e" : "#1e2130",
                    border: cell ? "1px solid " + (cell.active ? "#16a34a" : "#2a2d45") : "none",
                  }}
                />
              ))}
            </div>
          ))}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 8, fontSize: 11, color: "#666" }}>
          <span>Less</span>
          {["#1e2130", "#4ade80", "#22c55e", "#16a34a"].map((c) => (
            <div key={c} style={{ width: 12, height: 12, borderRadius: 2, background: c, border: "1px solid #2a2d45" }} />
          ))}
          <span>More</span>
        </div>
      </div>
    </div>
  );
}

// ── Macro bar ──────────────────────────────────────────────────────────────
function MacroBar({ label, val, max, color }) {
  const pct = Math.min(100, (val / max) * 100);
  return (
    <div style={{ marginBottom: 8 }}>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "#aaa", marginBottom: 3 }}>
        <span>{label}</span>
        <span style={{ color }}>{val}g / {max}g</span>
      </div>
      <div style={{ height: 6, borderRadius: 99, background: "#1e2130" }}>
        <div style={{ height: 6, borderRadius: 99, background: color, width: pct + "%", transition: "width .4s" }} />
      </div>
    </div>
  );
}

// ── Meal modal ───────────────────────────────────────────────────────────
function MealModal({ onAdd, onClose }) {
  const [form, setForm] = useState({ name: "", calories: "", protein: "", carbs: "", fat: "", type: "Breakfast" });
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const inp = (ph, key, type = "text") => (
    <input
      placeholder={ph} value={form[key]} onChange={set(key)} type={type}
      style={{ background: "#1e2130", border: "1px solid #2a2d45", borderRadius: 8, padding: "8px 12px", color: "#fff", fontSize: 14, width: "100%", boxSizing: "border-box" }}
    />
  );
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.7)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100 }}>
      <div style={{ background: "#161827", borderRadius: 16, padding: 28, width: 340, border: "1px solid #2a2d45" }}>
        <h3 style={{ margin: "0 0 20px", color: "#fff", fontSize: 18 }}>Log Meal</h3>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <select value={form.type} onChange={set("type")} style={{ background: "#1e2130", border: "1px solid #2a2d45", borderRadius: 8, padding: "8px 12px", color: "#fff", fontSize: 14 }}>
            {["Breakfast", "Lunch", "Dinner", "Snack"].map((t) => <option key={t}>{t}</option>)}
          </select>
          {inp("Food name", "name")}
          {inp("Calories (kcal)", "calories", "number")}
          {inp("Protein (g)", "protein", "number")}
          {inp("Carbs (g)", "carbs", "number")}
          {inp("Fat (g)", "fat", "number")}
        </div>
        <div style={{ display: "flex", gap: 10, marginTop: 20 }}>
          <button onClick={onClose} style={{ flex: 1, padding: "10px", borderRadius: 8, border: "1px solid #2a2d45", background: "transparent", color: "#aaa", cursor: "pointer" }}>
            Cancel
          </button>
          <button
            onClick={() => {
              if (form.name && form.calories) {
                onAdd({ ...form, calories: +form.calories, protein: +form.protein || 0, carbs: +form.carbs || 0, fat: +form.fat || 0, id: Date.now() });
                onClose();
              }
            }}
            style={{ flex: 1, padding: "10px", borderRadius: 8, border: "none", background: "#6C63FF", color: "#fff", cursor: "pointer", fontWeight: 600 }}
          >
            Add
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Main App ─────────────────────────────────────────────────────────────
export default function App() {
  const [authUser, setAuthUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [myData, setMyData] = useState(null);
  const [allUsers, setAllUsers] = useState({});
  const [view, setView] = useState("login"); // login | setup | dash | meals | friend
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPass, setLoginPass] = useState("");
  const [loginErr, setLoginErr] = useState("");
  const [setupForm, setSetupForm] = useState({ email: "", password: "", name: "", weight: "", goal: "", pic: "" });
  const [setupErr, setSetupErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [showMealModal, setShowMealModal] = useState(false);
  const [viewingFriend, setViewingFriend] = useState(null);
  const [mealsDate, setMealsDate] = useState(new Date().toISOString().slice(0, 10));

  const today = new Date().toISOString().slice(0, 10);

  // Watch auth state
  useEffect(() => {
    const unsub = watchAuth(async (user) => {
      setAuthUser(user);
      setAuthLoading(false);
      if (user) {
        const data = await getUserDoc(user.uid);
        setMyData(data);
        setView("dash");
      } else {
        setMyData(null);
        setView("login");
      }
    });
    return unsub;
  }, []);

  // Watch all users (for live friend activity + my own doc reflecting live)
  useEffect(() => {
    if (!authUser) return;
    const unsub = watchAllUsers((users) => {
      setAllUsers(users);
      if (users[authUser.uid]) setMyData(users[authUser.uid]);
    });
    return unsub;
  }, [authUser]);

  if (authLoading) {
    return (
      <div style={{ minHeight: "100vh", background: "#0d0f1a", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "system-ui", color: "#666" }}>
        Loading GymSync…
      </div>
    );
  }

  // ── LOGIN ──
  if (view === "login") {
    return (
      <div style={{ minHeight: "100vh", background: "#0d0f1a", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "'Inter', system-ui, sans-serif" }}>
        <div style={{ width: 360, background: "#161827", borderRadius: 20, padding: 36, border: "1px solid #2a2d45" }}>
          <div style={{ textAlign: "center", marginBottom: 28 }}>
            <div style={{ fontSize: 40, marginBottom: 8 }}>🏋️</div>
            <h1 style={{ margin: 0, color: "#fff", fontSize: 26, fontWeight: 800, letterSpacing: -0.5 }}>GymSync</h1>
            <p style={{ margin: "6px 0 0", color: "#555", fontSize: 14 }}>Track together. Grind together.</p>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <input
              placeholder="Email" value={loginEmail} onChange={(e) => setLoginEmail(e.target.value)}
              style={{ background: "#1e2130", border: "1px solid #2a2d45", borderRadius: 10, padding: "12px 14px", color: "#fff", fontSize: 14, outline: "none" }}
            />
            <input
              placeholder="Password" type="password" value={loginPass} onChange={(e) => setLoginPass(e.target.value)}
              style={{ background: "#1e2130", border: "1px solid #2a2d45", borderRadius: 10, padding: "12px 14px", color: "#fff", fontSize: 14, outline: "none" }}
            />
            {loginErr && <p style={{ color: "#EF4444", fontSize: 13, margin: 0 }}>{loginErr}</p>}
            <button
              disabled={busy}
              onClick={async () => {
                if (!loginEmail || !loginPass) return setLoginErr("Fill in all fields.");
                setBusy(true);
                setLoginErr("");
                try {
                  await logIn(loginEmail, loginPass);
                } catch (e) {
                  setLoginErr("Wrong email or password.");
                }
                setBusy(false);
              }}
              style={{ background: "#6C63FF", color: "#fff", border: "none", borderRadius: 10, padding: "13px", fontWeight: 700, fontSize: 15, cursor: "pointer", marginTop: 4, opacity: busy ? 0.6 : 1 }}
            >
              {busy ? "Signing in…" : "Sign In"}
            </button>
            <button
              onClick={() => { setSetupErr(""); setView("setup"); }}
              style={{ background: "transparent", color: "#6C63FF", border: "1px solid #6C63FF", borderRadius: 10, padding: "12px", fontWeight: 600, fontSize: 14, cursor: "pointer" }}
            >
              Create Account
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ── SETUP ──
  if (view === "setup") {
    const sf = (k) => (e) => setSetupForm((f) => ({ ...f, [k]: e.target.value }));
    const inp = (ph, key, type = "text") => (
      <input
        placeholder={ph} value={setupForm[key]} onChange={sf(key)} type={type}
        style={{ background: "#1e2130", border: "1px solid #2a2d45", borderRadius: 10, padding: "12px 14px", color: "#fff", fontSize: 14, outline: "none", width: "100%", boxSizing: "border-box" }}
      />
    );
    return (
      <div style={{ minHeight: "100vh", background: "#0d0f1a", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "'Inter', system-ui, sans-serif", padding: 20 }}>
        <div style={{ width: 400, background: "#161827", borderRadius: 20, padding: 36, border: "1px solid #2a2d45" }}>
          <h2 style={{ margin: "0 0 24px", color: "#fff", fontWeight: 800, fontSize: 22 }}>Create Your Profile</h2>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {inp("Email", "email")}
            {inp("Password (min 6 characters)", "password", "password")}
            {inp("Display name", "name")}
            {inp("Current weight (kg)", "weight", "number")}
            <select value={setupForm.goal} onChange={sf("goal")} style={{ background: "#1e2130", border: "1px solid #2a2d45", borderRadius: 10, padding: "12px 14px", color: setupForm.goal ? "#fff" : "#666", fontSize: 14, outline: "none" }}>
              <option value="">Select gym goal…</option>
              {["Lose fat", "Build muscle", "Maintain", "Improve endurance", "Increase strength"].map((g) => <option key={g}>{g}</option>)}
            </select>
            <div>
              <div style={{ color: "#555", fontSize: 12, marginBottom: 5 }}>Profile picture URL (optional)</div>
              {inp("https://...", "pic")}
            </div>
            {setupErr && <p style={{ color: "#EF4444", fontSize: 13, margin: 0 }}>{setupErr}</p>}
            <button
              disabled={busy}
              onClick={async () => {
                const { email, password, name, weight, goal } = setupForm;
                if (!email || !password || !name || !weight || !goal) return setSetupErr("Please fill in all required fields.");
                if (password.length < 6) return setSetupErr("Password must be at least 6 characters.");
                setBusy(true);
                setSetupErr("");
                try {
                  await signUp(email, password, { name, weight: +weight, goal, pic: setupForm.pic });
                } catch (e) {
                  setSetupErr(e.code === "auth/email-already-in-use" ? "That email is already registered." : "Something went wrong. Try again.");
                }
                setBusy(false);
              }}
              style={{ background: "#6C63FF", color: "#fff", border: "none", borderRadius: 10, padding: "13px", fontWeight: 700, fontSize: 15, cursor: "pointer", marginTop: 4, opacity: busy ? 0.6 : 1 }}
            >
              {busy ? "Creating…" : "Create Account & Start"}
            </button>
            <button onClick={() => setView("login")} style={{ background: "transparent", color: "#666", border: "none", fontSize: 13, cursor: "pointer" }}>
              ← Back to login
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ── Authenticated views ──
  if (!myData) {
    return (
      <div style={{ minHeight: "100vh", background: "#0d0f1a", display: "flex", alignItems: "center", justifyContent: "center", color: "#666" }}>
        Loading profile…
      </div>
    );
  }

  const friends = Object.entries(allUsers).filter(([uid]) => uid !== authUser.uid);
  const todayMeals = myData?.meals?.[mealsDate] || [];
  const totalCal = todayMeals.reduce((s, m) => s + m.calories, 0);
  const totalPro = todayMeals.reduce((s, m) => s + m.protein, 0);
  const totalCarb = todayMeals.reduce((s, m) => s + m.carbs, 0);
  const totalFat = todayMeals.reduce((s, m) => s + m.fat, 0);
  const gymStreak = (() => {
    let s = 0;
    const d = new Date();
    while (true) {
      const k = d.toISOString().slice(0, 10);
      if (!myData?.gymDays?.[k]) break;
      s++;
      d.setDate(d.getDate() - 1);
    }
    return s;
  })();
  const todayGym = !!myData?.gymDays?.[today];

  const logGym = async () => {
    const newGymDays = { ...myData.gymDays, [today]: !todayGym };
    setMyData({ ...myData, gymDays: newGymDays }); // optimistic
    await updateUserDoc(authUser.uid, { gymDays: newGymDays });
  };

  const addMeal = async (meal) => {
    const newMeals = { ...myData.meals, [mealsDate]: [...(myData.meals?.[mealsDate] || []), meal] };
    setMyData({ ...myData, meals: newMeals });
    await updateUserDoc(authUser.uid, { meals: newMeals });
  };

  const deleteMeal = async (id) => {
    const newMeals = { ...myData.meals, [mealsDate]: (myData.meals?.[mealsDate] || []).filter((m) => m.id !== id) };
    setMyData({ ...myData, meals: newMeals });
    await updateUserDoc(authUser.uid, { meals: newMeals });
  };

  const NAV = [
    { id: "dash", label: "Dashboard", icon: "⚡" },
    { id: "meals", label: "Meals", icon: "🥗" },
    { id: "friend", label: "Friends", icon: "👥" },
  ];

  return (
    <div style={{ minHeight: "100vh", background: "#0d0f1a", fontFamily: "'Inter', system-ui, sans-serif" }}>
      <div style={{ maxWidth: 900, margin: "0 auto", padding: "20px 16px" }}>
        {/* Header */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <Avatar name={myData?.name} pic={myData?.pic} size={44} />
            <div>
              <div style={{ color: "#fff", fontWeight: 700, fontSize: 16 }}>{myData?.name}</div>
              <div style={{ color: "#555", fontSize: 12 }}>{myData?.goal}</div>
            </div>
          </div>
          <button
            onClick={() => logOut()}
            style={{ background: "transparent", border: "1px solid #2a2d45", borderRadius: 8, padding: "6px 14px", color: "#666", fontSize: 13, cursor: "pointer" }}
          >
            Sign out
          </button>
        </div>

        {/* Nav */}
        <div style={{ display: "flex", gap: 4, marginBottom: 24, background: "#161827", borderRadius: 12, padding: 4, border: "1px solid #2a2d45" }}>
          {NAV.map((n) => (
            <button
              key={n.id}
              onClick={() => { setView(n.id); setViewingFriend(null); }}
              style={{
                flex: 1, padding: "9px", borderRadius: 9, border: "none", cursor: "pointer", fontSize: 13, fontWeight: 600,
                background: view === n.id ? "#6C63FF" : "transparent", color: view === n.id ? "#fff" : "#666", transition: "all .2s",
              }}
            >
              {n.icon} {n.label}
            </button>
          ))}
        </div>

        {/* DASHBOARD */}
        {view === "dash" && (
          <div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 12, marginBottom: 20 }}>
              {[
                { label: "Weight", val: myData?.weight + " kg", color: "#6C63FF" },
                { label: "Streak", val: gymStreak + " days 🔥", color: "#F59E0B" },
                { label: "Total Sessions", val: Object.keys(myData?.gymDays || {}).filter((k) => myData.gymDays[k]).length, color: "#22c55e" },
              ].map((s) => (
                <div key={s.label} style={{ background: "#161827", borderRadius: 14, padding: "16px 14px", border: "1px solid #2a2d45" }}>
                  <div style={{ color: "#555", fontSize: 11, marginBottom: 6, textTransform: "uppercase", letterSpacing: 0.5 }}>{s.label}</div>
                  <div style={{ color: s.color, fontWeight: 800, fontSize: 18 }}>{s.val}</div>
                </div>
              ))}
            </div>

            <div style={{ background: "#161827", borderRadius: 16, padding: 20, border: "1px solid #2a2d45", marginBottom: 20 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
                <div>
                  <h3 style={{ margin: 0, color: "#fff", fontSize: 16, fontWeight: 700 }}>Gym Activity</h3>
                  <p style={{ margin: "4px 0 0", color: "#555", fontSize: 12 }}>Tap the button to log today's session</p>
                </div>
                <button
                  onClick={logGym}
                  style={{
                    background: todayGym ? "#22c55e" : "#1e2130", border: todayGym ? "2px solid #16a34a" : "2px solid #2a2d45",
                    borderRadius: 10, padding: "9px 18px", color: todayGym ? "#fff" : "#666", fontWeight: 700, fontSize: 13, cursor: "pointer", transition: "all .25s",
                  }}
                >
                  {todayGym ? "✓ Logged Today!" : "Log Gym Visit"}
                </button>
              </div>
              <ActivityGrid gymDays={myData?.gymDays || {}} />
            </div>

            <div style={{ background: "#161827", borderRadius: 16, padding: 20, border: "1px solid #2a2d45" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 14 }}>
                <h3 style={{ margin: 0, color: "#fff", fontSize: 16, fontWeight: 700 }}>Today's Nutrition</h3>
                <span style={{ color: "#6C63FF", fontWeight: 800, fontSize: 22 }}>
                  {totalCal} <span style={{ fontSize: 13, color: "#555", fontWeight: 500 }}>kcal</span>
                </span>
              </div>
              <div style={{ display: "flex", gap: 0, background: "#0d0f1a", borderRadius: 10, overflow: "hidden" }}>
                {[{ l: "Protein", v: totalPro, c: "#6C63FF" }, { l: "Carbs", v: totalCarb, c: "#F59E0B" }, { l: "Fat", v: totalFat, c: "#EF4444" }].map((m, i) => (
                  <div key={m.l} style={{ flex: 1, textAlign: "center", padding: "14px 8px", borderRight: i < 2 ? "1px solid #161827" : "none" }}>
                    <div style={{ color: m.c, fontWeight: 800, fontSize: 20 }}>{m.v}g</div>
                    <div style={{ color: "#555", fontSize: 11, marginTop: 3 }}>{m.l}</div>
                  </div>
                ))}
              </div>
              <button
                onClick={() => setView("meals")}
                style={{ marginTop: 12, width: "100%", background: "transparent", border: "1px solid #2a2d45", borderRadius: 8, padding: "9px", color: "#888", fontSize: 13, cursor: "pointer" }}
              >
                View Meal Log →
              </button>
            </div>
          </div>
        )}

        {/* MEALS */}
        {view === "meals" && (
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
              <div>
                <h2 style={{ margin: 0, color: "#fff", fontWeight: 800, fontSize: 20 }}>Meal Tracker</h2>
                <input
                  type="date" value={mealsDate} onChange={(e) => setMealsDate(e.target.value)}
                  style={{ background: "transparent", border: "none", color: "#555", fontSize: 13, cursor: "pointer", marginTop: 4 }}
                />
              </div>
              <button
                onClick={() => setShowMealModal(true)}
                style={{ background: "#6C63FF", color: "#fff", border: "none", borderRadius: 10, padding: "10px 18px", fontWeight: 700, fontSize: 13, cursor: "pointer" }}
              >
                + Add Meal
              </button>
            </div>

            <div style={{ background: "#161827", borderRadius: 16, padding: 20, border: "1px solid #2a2d45", marginBottom: 20 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 16 }}>
                <span style={{ color: "#fff", fontWeight: 700, fontSize: 15 }}>Daily Summary</span>
                <span style={{ color: "#6C63FF", fontWeight: 800, fontSize: 26 }}>
                  {totalCal} <span style={{ fontSize: 13, fontWeight: 500, color: "#555" }}>kcal</span>
                </span>
              </div>
              <MacroBar label="Protein" val={totalPro} max={180} color="#6C63FF" />
              <MacroBar label="Carbs" val={totalCarb} max={250} color="#F59E0B" />
              <MacroBar label="Fat" val={totalFat} max={70} color="#EF4444" />
            </div>

            {["Breakfast", "Lunch", "Dinner", "Snack"].map((type) => {
              const items = todayMeals.filter((m) => m.type === type);
              if (!items.length) return null;
              return (
                <div key={type} style={{ background: "#161827", borderRadius: 16, padding: 18, border: "1px solid #2a2d45", marginBottom: 12 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
                    <span style={{ fontSize: 14 }}>{type === "Breakfast" ? "🌅" : type === "Lunch" ? "☀️" : type === "Dinner" ? "🌙" : "🍎"}</span>
                    <h4 style={{ margin: 0, color: "#888", fontSize: 12, textTransform: "uppercase", letterSpacing: 1 }}>{type}</h4>
                    <span style={{ marginLeft: "auto", color: "#F59E0B", fontSize: 12, fontWeight: 600 }}>{items.reduce((s, m) => s + m.calories, 0)} kcal</span>
                  </div>
                  {items.map((m, i) => (
                    <div key={m.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 0", borderTop: i > 0 ? "1px solid #1e2130" : "none" }}>
                      <div>
                        <div style={{ color: "#fff", fontWeight: 600, fontSize: 14 }}>{m.name}</div>
                        <div style={{ color: "#555", fontSize: 12, marginTop: 2 }}>P {m.protein}g · C {m.carbs}g · F {m.fat}g</div>
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                        <span style={{ color: "#F59E0B", fontWeight: 700, fontSize: 14 }}>{m.calories}</span>
                        <button onClick={() => deleteMeal(m.id)} style={{ background: "transparent", border: "none", color: "#333", cursor: "pointer", fontSize: 20, padding: 0, lineHeight: 1 }}>
                          ×
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              );
            })}

            {todayMeals.length === 0 && (
              <div style={{ textAlign: "center", color: "#333", padding: "50px 20px", background: "#161827", borderRadius: 16, border: "1px solid #2a2d45" }}>
                <div style={{ fontSize: 36, marginBottom: 10 }}>🥗</div>
                <div style={{ color: "#555", fontSize: 14 }}>No meals logged yet for this day.</div>
                <button
                  onClick={() => setShowMealModal(true)}
                  style={{ marginTop: 14, background: "#6C63FF", color: "#fff", border: "none", borderRadius: 8, padding: "9px 20px", fontSize: 13, fontWeight: 600, cursor: "pointer" }}
                >
                  Log your first meal
                </button>
              </div>
            )}
            {showMealModal && <MealModal onAdd={addMeal} onClose={() => setShowMealModal(false)} />}
          </div>
        )}

        {/* FRIENDS */}
        {view === "friend" && !viewingFriend && (
          <div>
            <h2 style={{ margin: "0 0 20px", color: "#fff", fontWeight: 800, fontSize: 20 }}>Friends</h2>
            {friends.length === 0 ? (
              <div style={{ textAlign: "center", padding: "50px 20px", background: "#161827", borderRadius: 16, border: "1px solid #2a2d45" }}>
                <div style={{ fontSize: 36, marginBottom: 10 }}>👥</div>
                <div style={{ color: "#555", fontSize: 14 }}>
                  No other users yet.<br />Ask your friend to create an account on GymSync!
                </div>
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                {friends.map(([uid, u]) => {
                  const fTotal = Object.keys(u.gymDays || {}).filter((k) => u.gymDays[k]).length;
                  let fStreak = 0;
                  const fd = new Date();
                  while (true) {
                    const k = fd.toISOString().slice(0, 10);
                    if (!u.gymDays?.[k]) break;
                    fStreak++;
                    fd.setDate(fd.getDate() - 1);
                  }
                  return (
                    <div
                      key={uid}
                      onClick={() => setViewingFriend(uid)}
                      style={{ background: "#161827", borderRadius: 16, padding: 18, border: "1px solid #2a2d45", cursor: "pointer", display: "flex", alignItems: "center", gap: 14 }}
                    >
                      <Avatar name={u.name} pic={u.pic} size={50} />
                      <div style={{ flex: 1 }}>
                        <div style={{ color: "#fff", fontWeight: 700, fontSize: 15 }}>{u.name}</div>
                        <div style={{ color: "#555", fontSize: 12, marginTop: 2 }}>{u.goal}</div>
                        <div style={{ color: "#666", fontSize: 12, marginTop: 4 }}>
                          {u.weight}kg · {fTotal} sessions · {fStreak > 0 ? `${fStreak}d streak 🔥` : "No streak"}
                        </div>
                      </div>
                      <div style={{ textAlign: "right" }}>
                        <div style={{ color: u.gymDays?.[today] ? "#22c55e" : "#333", fontSize: 12, fontWeight: 600 }}>
                          {u.gymDays?.[today] ? "✓ Gym today" : "Rest day"}
                        </div>
                        <div style={{ color: "#444", fontSize: 11, marginTop: 4 }}>View →</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* FRIEND DETAIL */}
        {view === "friend" && viewingFriend && (() => {
          const f = allUsers[viewingFriend];
          if (!f) return null;
          const fTotal = Object.keys(f.gymDays || {}).filter((k) => f.gymDays[k]).length;
          let fStreak = 0;
          const fd = new Date();
          while (true) {
            const k = fd.toISOString().slice(0, 10);
            if (!f.gymDays?.[k]) break;
            fStreak++;
            fd.setDate(fd.getDate() - 1);
          }
          return (
            <div>
              <button onClick={() => setViewingFriend(null)} style={{ background: "transparent", border: "none", color: "#6C63FF", fontSize: 13, cursor: "pointer", marginBottom: 20, padding: 0 }}>
                ← Back to Friends
              </button>
              <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 24 }}>
                <Avatar name={f.name} pic={f.pic} size={64} />
                <div>
                  <div style={{ color: "#fff", fontWeight: 800, fontSize: 22 }}>{f.name}</div>
                  <div style={{ color: "#555", fontSize: 14, marginTop: 3 }}>{f.goal} · {f.weight}kg</div>
                </div>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 12, marginBottom: 20 }}>
                {[
                  { label: "Total Sessions", val: fTotal, color: "#22c55e" },
                  { label: "Current Streak", val: fStreak + " days 🔥", color: "#F59E0B" },
                  { label: "Gym Today", val: f.gymDays?.[today] ? "Yes ✓" : "Not yet", color: f.gymDays?.[today] ? "#22c55e" : "#555" },
                ].map((s) => (
                  <div key={s.label} style={{ background: "#161827", borderRadius: 14, padding: 16, border: "1px solid #2a2d45" }}>
                    <div style={{ color: "#555", fontSize: 11, marginBottom: 6, textTransform: "uppercase", letterSpacing: 0.5 }}>{s.label}</div>
                    <div style={{ color: s.color, fontWeight: 800, fontSize: 16 }}>{s.val}</div>
                  </div>
                ))}
              </div>
              <div style={{ background: "#161827", borderRadius: 16, padding: 20, border: "1px solid #2a2d45" }}>
                <h3 style={{ margin: "0 0 16px", color: "#fff", fontSize: 15, fontWeight: 700 }}>Activity Grid</h3>
                <ActivityGrid gymDays={f.gymDays || {}} />
              </div>
            </div>
          );
        })()}
      </div>
    </div>
  );
}
