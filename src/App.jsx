import { useState, useMemo, useRef, useEffect } from "react";
import {
  MagnifyingGlass, X, ChatCircle, Heart, Plus,
  ArrowLeft, PaperPlaneTilt, Sparkle, Star, User,
  ChatTeardropText, BookOpen, Quotes, Crown, Timer,
  House, ChatDots, FolderOpen, GenderFemale, GenderMale,
  Ghost,
} from "@phosphor-icons/react";
import { CHARACTERS, GENDER_TABS, FILTER_CHIPS } from "./data.js";
import "./styles.css";

const TRIAL_DAYS = 30;

function useTrial() {
  const [firstVisit] = useState(() => {
    const stored = localStorage.getItem("gfai-first-visit");
    if (stored) return new Date(stored);
    const now = new Date().toISOString();
    localStorage.setItem("gfai-first-visit", now);
    return new Date(now);
  });
  const msElapsed = Date.now() - firstVisit.getTime();
  const daysElapsed = msElapsed / (1000 * 60 * 60 * 24);
  const daysLeft = Math.max(0, Math.ceil(TRIAL_DAYS - daysElapsed));
  const isActive = daysLeft > 0;
  return { isActive, daysLeft, daysElapsed };
}

function TrialBanner({ daysLeft }) {
  const [dismissed, setDismissed] = useState(() => !!localStorage.getItem("gfai-banner-dismissed"));
  if (dismissed) return null;
  return (
    <div className="trial-banner">
      <Timer size={16} weight="fill" />
      <span>
        <strong>Free trial active</strong> — {daysLeft} day{daysLeft !== 1 ? "s" : ""} left. All features unlocked.
      </span>
      <button className="trial-upgrade">Upgrade to Pro</button>
      <button className="trial-dismiss" onClick={() => { setDismissed(true); localStorage.setItem("gfai-banner-dismissed", "1"); }}>
        <X size={14} />
      </button>
    </div>
  );
}

function UpgradeModal({ onClose }) {
  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal upgrade-modal">
        <button className="icon-btn" style={{ position: "absolute", top: 20, right: 20 }} onClick={onClose}><X size={20} /></button>
        <div className="upgrade-crown"><Crown size={40} weight="fill" /></div>
        <h2>Your free trial has ended</h2>
        <p className="upgrade-sub">Upgrade to Pro to keep chatting with all companions and unlock premium features.</p>
        <div className="upgrade-features">
          {["Unlimited chats with all companions", "All premium characters unlocked", "Advanced memory across sessions", "Priority AI responses", "Early access to new characters"].map((f) => (
            <div key={f} className="upgrade-feature"><Star size={14} weight="fill" /> {f}</div>
          ))}
        </div>
        <button className="btn-primary upgrade-cta"><Crown size={16} weight="fill" /> Upgrade — $9.99/mo</button>
        <p className="upgrade-note">Cancel anytime · 7-day money-back guarantee</p>
      </div>
    </div>
  );
}

function fmt(n) {
  if (n >= 1000000) return (n / 1000000).toFixed(1) + "M";
  if (n >= 1000) return (n / 1000).toFixed(0) + "K";
  return String(n);
}

function PortraitCard({ char, onSelect, isNew, isHot }) {
  const [liked, setLiked] = useState(false);
  const [c1, c2] = char.gradient;
  return (
    <article
      className="char-card"
      onClick={() => onSelect(char)}
      tabIndex={0}
      onKeyDown={(e) => e.key === "Enter" && onSelect(char)}
    >
      {/* Full-height portrait */}
      <div className="card-portrait">
        {char.photo ? (
          <img
            className="card-portrait-img"
            src={char.photo}
            alt={char.name}
            loading="lazy"
            onError={(e) => {
              e.target.style.display = "none";
              e.target.nextSibling.style.display = "flex";
            }}
          />
        ) : null}
        <div
          className="card-portrait-bg"
          style={{ background: `linear-gradient(160deg, ${c1} 0%, ${c2} 100%)`, display: char.photo ? "none" : "flex" }}
        >
          <span className="card-initials">{char.initials}</span>
        </div>
      </div>

      {/* Bottom fade overlay */}
      <div className="card-overlay" />

      {/* Badges top-left */}
      <div className="card-badges">
        {isNew && <span className="badge badge-new">NEW</span>}
        {isHot && <span className="badge badge-hot">🔥 HOT</span>}
      </div>

      {/* Like button top-right */}
      <button
        className={"card-like" + (liked ? " liked" : "")}
        onClick={(e) => { e.stopPropagation(); setLiked((v) => !v); }}
        aria-label={liked ? "Unlike" : "Like"}
      >
        <Heart size={15} weight={liked ? "fill" : "regular"} />
      </button>

      {/* Info at bottom */}
      <div className="card-info">
        <div className="card-name-row">
          <span className="card-name">{char.name}</span>
          <span className="card-age">{char.age}</span>
        </div>
        <div className="card-desc">{char.description}</div>
        <div className="card-meta">
          <span className="card-chats"><ChatCircle size={12} /> {fmt(char.chats)}</span>
          <button
            className="card-chat-btn"
            onClick={(e) => { e.stopPropagation(); onSelect(char); }}
          >
            Chat
          </button>
        </div>
      </div>
    </article>
  );
}

function CreateModal({ onClose, onCreate }) {
  const [name, setName] = useState("");
  const [desc, setDesc] = useState("");
  const [persona, setPersona] = useState("");
  const [category, setCategory] = useState("Fantasy");
  const [tag1, setTag1] = useState("Caring");
  const [tag2, setTag2] = useState("Mysterious");
  const tags = ["Caring", "Flirty", "Mysterious", "Playful", "Wise", "Bold", "Shy", "Funny"];
  const cats = ["Anime", "Realistic", "Fantasy", "Sci-Fi", "Romance", "Adventure", "Historical"];

  const submit = (e) => {
    e.preventDefault();
    if (!name.trim() || !desc.trim()) return;
    const n = name.trim();
    const d = desc.trim();
    onCreate({
      id: Date.now(), name: n, description: d, category,
      tags: [tag1, tag2].filter(Boolean), chats: 0,
      gradient: ["#c471ed", "#12c2e9"],
      initials: n.slice(0, 2).toUpperCase(),
      systemPrompt: persona.trim() || `You are ${n}. ${d} Stay in character. Be engaging and warm.`,
    });
  };

  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-head">
          <h2><Sparkle size={20} /> Create character</h2>
          <button className="icon-btn" onClick={onClose}><X size={20} /></button>
        </div>
        <form onSubmit={submit} className="create-form">
          <label>
            Name
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Luna" required />
          </label>
          <label>
            Short description
            <textarea rows={3} value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Who is this character?" required />
          </label>
          <label>
            Category
            <select value={category} onChange={(e) => setCategory(e.target.value)}>
              {cats.map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
          <div className="form-row">
            <label>Personality 1<select value={tag1} onChange={(e) => setTag1(e.target.value)}>{tags.map((t) => <option key={t}>{t}</option>)}</select></label>
            <label>Personality 2<select value={tag2} onChange={(e) => setTag2(e.target.value)}>{tags.map((t) => <option key={t}>{t}</option>)}</select></label>
          </div>
          <label>
            System prompt <span className="optional">(auto-generated if blank)</span>
            <textarea rows={4} value={persona} onChange={(e) => setPersona(e.target.value)} placeholder="Custom personality instructions…" />
          </label>
          <div className="modal-actions">
            <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn-primary"><Sparkle size={15} />Create</button>
          </div>
        </form>
      </div>
    </div>
  );
}

function ProfileView({ char, onChat, onBack }) {
  const [c1, c2] = char.gradient;
  const storageKey = `rel-${char.id}`;
  const msgCount = (() => {
    try { return JSON.parse(localStorage.getItem(`chat-${char.id}`) || "[]").length; } catch { return 0; }
  })();
  const relIndex = Math.min(Math.floor(msgCount / 10), char.relationshipLevels.length - 1);
  const relLabel = char.relationshipLevels[relIndex];
  const relPct = Math.min((msgCount % 10) * 10, 100);

  return (
    <div className="profile-view">
      {/* Hero banner */}
      <div className="profile-banner" style={{ background: `linear-gradient(160deg, ${c1} 0%, ${c2} 100%)` }}>
        {char.photo && <img className="profile-banner-img" src={char.photo} alt={char.name} />}
        <button className="back-btn profile-back" onClick={onBack}><ArrowLeft size={20} /> Back</button>
        {!char.photo && <div className="profile-initials">{char.initials}</div>}
      </div>

      <div className="profile-body">
        {/* Header row */}
        <div className="profile-header">
          <div>
            <h1 className="profile-name">{char.name}</h1>
            <div className="profile-meta">
              <span className="profile-cat">{char.category}</span>
              {char.tags.map((t) => <span key={t} className="profile-tag">{t}</span>)}
            </div>
            <div className="profile-chats"><ChatCircle size={14} /> {(char.chats / 1000).toFixed(0)}K chats</div>
          </div>
          <button className="btn-primary profile-chat-btn" onClick={onChat}>
            <ChatTeardropText size={18} /> Start chatting
          </button>
        </div>

        {/* Quote */}
        <div className="profile-quote">
          <Quotes size={20} className="quote-icon" />
          <p>{char.quote}</p>
        </div>

        {/* Relationship level */}
        <div className="profile-section">
          <h3><Heart size={16} weight="fill" /> Relationship</h3>
          <div className="rel-row">
            <span className="rel-label">{relLabel}</span>
            <span className="rel-hint">{msgCount} messages sent</span>
          </div>
          <div className="rel-track">
            <div className="rel-fill" style={{ width: `${relPct}%`, background: `linear-gradient(90deg, ${c1}, ${c2})` }} />
          </div>
          <div className="rel-levels">
            {char.relationshipLevels.map((l, i) => (
              <span key={l} className={"rel-step" + (i <= relIndex ? " done" : "")}>{l}</span>
            ))}
          </div>
        </div>

        {/* Backstory */}
        <div className="profile-section">
          <h3><BookOpen size={16} /> Backstory</h3>
          <p className="profile-text">{char.backstory}</p>
        </div>

        {/* Personality stats */}
        <div className="profile-section">
          <h3><Sparkle size={16} /> Personality</h3>
          <div className="stats-grid">
            {char.stats.map((s) => (
              <div key={s.name} className="stat-row">
                <span className="stat-name">{s.name}</span>
                <div className="stat-track">
                  <div className="stat-fill" style={{ width: `${s.value}%`, background: `linear-gradient(90deg, ${c1}, ${c2})` }} />
                </div>
                <span className="stat-val">{s.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function ChatView({ char, onBack }) {
  const storageKey = `chat-${char.id}`;
  const [messages, setMessages] = useState(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) return JSON.parse(saved);
    } catch {}
    return [{ role: "assistant", text: `Hi! I'm ${char.name}. ${char.description.split(".")[0]}. What would you like to talk about?` }];
  });
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const bottomRef = useRef(null);
  const [c1, c2] = char.gradient;

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);
  useEffect(() => {
    try { localStorage.setItem(storageKey, JSON.stringify(messages.slice(-60))); } catch {}
  }, [messages, storageKey]);

  const send = async () => {
    const text = input.trim();
    if (!text || busy) return;
    setInput("");
    const next = [...messages, { role: "user", text }];
    setMessages(next);
    setBusy(true);
    try {
      // Use Ollama via nginx proxy if running on the server, else OpenRouter
      const useOllama = import.meta.env.VITE_OLLAMA_PROXY === "true";
      const endpoint = useOllama
        ? "/ollama/api/chat"
        : "https://openrouter.ai/api/v1/chat/completions";

      let body, headers;
      if (useOllama) {
        body = JSON.stringify({
          model: import.meta.env.VITE_OLLAMA_MODEL || "mistral:7b",
          stream: false,
          messages: [
            { role: "system", content: char.systemPrompt },
            ...next.map((m) => ({ role: m.role, content: m.text })),
          ],
        });
        headers = { "Content-Type": "application/json" };
      } else {
        body = JSON.stringify({
          model: import.meta.env.VITE_OPENROUTER_MODEL || "google/gemini-2.0-flash-exp:free",
          max_tokens: 512,
          messages: [
            { role: "system", content: char.systemPrompt },
            ...next.map((m) => ({ role: m.role, content: m.text })),
          ],
        });
        headers = {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${import.meta.env.VITE_OPENROUTER_KEY || ""}`,
          "HTTP-Referer": window.location.origin,
          "X-Title": "Gf.ai",
        };
      }

      const res = await fetch(endpoint, { method: "POST", headers, body });
      if (!res.ok) throw new Error("API " + res.status);
      const data = await res.json();
      const text = useOllama
        ? data.message?.content
        : data.choices?.[0]?.message?.content;
      setMessages((prev) => [...prev, { role: "assistant", text }]);
    } catch {
      // No API key or rate limited — use personality-matched fallback
      const replies = {
        Caring: `That means a lot to me. I'm here for you no matter what. ✨`,
        Flirty: `Oh, you just made my heart skip a beat 💫`,
        Mysterious: `*smiles enigmatically* There's more to that than meets the eye...`,
        Playful: `Haha, okay okay, you got me there! 😄`,
        Wise: `That's a profound thought. Let's explore it further.`,
        Bold: `I like how you think. No hesitation — that's strength.`,
        Shy: `*blushes slightly* Oh, um... thank you, I think...`,
        Funny: `Okay that's hilarious, I can't even — 😂`,
      };
      const tag = char.tags[0];
      setMessages((prev) => [...prev, { role: "assistant", text: replies[tag] || `*${char.name} smiles warmly* Tell me more...` }]);
    }
    setBusy(false);
  };

  const onKey = (e) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); }
  };

  return (
    <div className="chat-view">
      <header className="chat-header">
        <button className="back-btn" onClick={onBack}><ArrowLeft size={20} /> Back</button>
        <div className="chat-avatar" style={{ background: `linear-gradient(135deg, ${c1}, ${c2})` }}>
          {char.photo
            ? <img src={char.photo} alt={char.name} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "center 10%", borderRadius: "50%" }} />
            : char.initials}
        </div>
        <div className="chat-header-info">
          <h2>{char.name}</h2>
          <p>{char.category} · {char.tags.join(", ")}</p>
        </div>
        <span className="online-dot" title="Active" />
      </header>

      <div className="chat-messages">
        {messages.map((m, i) => (
          <div key={i} className={"msg " + (m.role === "user" ? "user" : "char")}>
            {m.role !== "user" && (
              <div className="msg-avatar" style={{ background: `linear-gradient(135deg, ${c1}, ${c2})`, overflow: "hidden" }}>
                {char.photo
                  ? <img src={char.photo} alt={char.name} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "center 10%" }} />
                  : char.initials}
              </div>
            )}
            <div className="bubble">{m.text}</div>
            {m.role === "user" && (
              <div className="msg-avatar" style={{ background: "var(--surface2)" }}>
                <User size={14} />
              </div>
            )}
          </div>
        ))}
        {busy && (
          <div className="msg char">
            <div className="msg-avatar" style={{ background: `linear-gradient(135deg, ${c1}, ${c2})` }}>{char.initials}</div>
            <div className="typing-bubble">
              <span className="dot" /><span className="dot" /><span className="dot" />
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <div className="chat-input-row">
        <textarea
          className="chat-textarea"
          rows={1}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={onKey}
          placeholder={`Message ${char.name}…`}
          disabled={busy}
          autoFocus
        />
        <button className="send-btn" onClick={send} disabled={!input.trim() || busy}>
          <PaperPlaneTilt size={20} weight="fill" />
        </button>
      </div>
    </div>
  );
}

function Sidebar({ onCreate, onUpgrade }) {
  const nav = [
    { icon: <House size={20} weight="fill" />, label: "Home" },
    { icon: <ChatDots size={20} />, label: "Chat" },
    { icon: <FolderOpen size={20} />, label: "Collection" },
    { icon: <Plus size={20} />, label: "Create", action: onCreate },
    { icon: <Star size={20} />, label: "My AI" },
  ];
  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <Star size={22} weight="fill" />
        <span>Gf.ai</span>
      </div>
      <nav className="sidebar-nav">
        {nav.map(({ icon, label, action }) => (
          <button key={label} className="sidebar-item" onClick={action}>
            {icon}<span>{label}</span>
          </button>
        ))}
      </nav>
      <div className="sidebar-bottom">
        <button className="sidebar-premium" onClick={onUpgrade}>
          <Crown size={16} weight="fill" /> Premium
        </button>
      </div>
    </aside>
  );
}

export function App() {
  const [search, setSearch] = useState("");
  const [genderTab, setGenderTab] = useState("Girls");
  const [chip, setChip] = useState("All");
  const [profileChar, setProfileChar] = useState(null);
  const [activeChar, setActiveChar] = useState(null);
  const [showCreate, setShowCreate] = useState(false);
  const [showUpgrade, setShowUpgrade] = useState(false);
  const [custom, setCustom] = useState([]);
  const allChars = [...custom, ...CHARACTERS];
  const trial = useTrial();

  const guardedChat = (char) => {
    if (!trial.isActive) { setShowUpgrade(true); return; }
    setActiveChar(char);
  };

  const visible = useMemo(() => allChars.filter((c) => {
    const q = search.trim().toLowerCase();
    if (q && !(c.name + " " + c.description + " " + c.tags.join(" ")).toLowerCase().includes(q)) return false;
    if (genderTab === "Anime" && c.gender !== "Anime") return false;
    if (genderTab === "Girls" && c.gender === "Guys") return false;
    if (genderTab === "Guys" && c.gender !== "Guys") return false;
    if (chip !== "All" && c.style !== chip) return false;
    return true;
  }), [allChars, search, genderTab, chip]);

  if (activeChar) return <ChatView char={activeChar} onBack={() => setActiveChar(null)} />;
  if (profileChar) return (
    <ProfileView
      char={profileChar}
      onBack={() => setProfileChar(null)}
      onChat={() => { guardedChat(profileChar); setProfileChar(null); }}
    />
  );

  return (
    <div className="app-shell">
      <Sidebar onCreate={() => setShowCreate(true)} onUpgrade={() => setShowUpgrade(true)} />

      <div className="main-col">
        {trial.isActive && <TrialBanner daysLeft={trial.daysLeft} />}
        {showUpgrade && <UpgradeModal onClose={() => setShowUpgrade(false)} />}

        {/* Top bar */}
        <header className="topbar">
          <div className="gender-tabs">
            {GENDER_TABS.map((g) => (
              <button key={g} className={"gender-tab" + (genderTab === g ? " active" : "")} onClick={() => setGenderTab(g)}>
                {g === "Girls" ? <GenderFemale size={15} /> : g === "Guys" ? <GenderMale size={15} /> : <Ghost size={15} />}
                {g}
              </button>
            ))}
          </div>
          <div className="search-wrap">
            <MagnifyingGlass size={16} className="search-icon" />
            <input
              className="search-input"
              placeholder="Search companions…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {search && <button className="clear-btn" onClick={() => setSearch("")}><X size={14} /></button>}
          </div>
          <div className="topbar-actions">
            <button className="btn-ghost">Sign in</button>
            <button className="btn-primary" onClick={() => setShowCreate(true)}><Plus size={16} />Create</button>
          </div>
        </header>

        {/* Filter chips */}
        <div className="chip-bar">
          {FILTER_CHIPS.map((f) => (
            <button key={f} className={"chip" + (chip === f ? " active" : "")} onClick={() => setChip(f)}>{f}</button>
          ))}
        </div>

        {/* Section header */}
        <div className="section-label">
          <h2><Star size={18} weight="fill" /> Explore Featured Characters</h2>
          <span>{visible.length} companions</span>
        </div>

        {/* Portrait card grid */}
        {visible.length === 0 ? (
          <div className="empty">
            <Star size={48} />
            <h3>No companions found</h3>
            <p>Try a different filter</p>
            <button className="btn-primary" onClick={() => { setSearch(""); setChip("All"); }}>Clear filters</button>
          </div>
        ) : (
          <div className="char-grid">
            {visible.map((c, i) => (
              <PortraitCard
                key={c.id}
                char={c}
                onSelect={setProfileChar}
                isNew={i < 3}
                isHot={c.chats > 100000}
              />
            ))}
          </div>
        )}

      </div>
    </div>
  );
}

export default App;
