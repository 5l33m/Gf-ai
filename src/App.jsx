import { useState, useMemo, useRef, useEffect } from "react";
import {
  MagnifyingGlass, Funnel, X, ChatCircle, Heart, Plus,
  ArrowLeft, PaperPlaneTilt, Sparkle, Robot, User,
} from "@phosphor-icons/react";
import { CHARACTERS, CATEGORIES } from "./data.js";
import "./styles.css";

function fmt(n) {
  if (n >= 1000000) return (n / 1000000).toFixed(1) + "M";
  if (n >= 1000) return (n / 1000).toFixed(0) + "K";
  return String(n);
}

function Avatar({ char, size = 80 }) {
  const [c1, c2] = char.gradient;
  return (
    <div style={{
      width: size, height: size, borderRadius: "50%",
      background: `linear-gradient(135deg, ${c1}, ${c2})`,
      display: "flex", alignItems: "center", justifyContent: "center",
      fontSize: size * 0.32, fontWeight: 700, color: "#fff",
      flexShrink: 0, letterSpacing: 1,
    }}>
      {char.initials}
    </div>
  );
}

function CharacterCard({ char, onSelect }) {
  const [liked, setLiked] = useState(false);
  return (
    <article className="char-card" onClick={() => onSelect(char)} tabIndex={0} onKeyDown={(e) => e.key === "Enter" && onSelect(char)}>
      <div className="card-top">
        <Avatar char={char} size={72} />
        <button className={"like-btn" + (liked ? " liked" : "")} onClick={(e) => { e.stopPropagation(); setLiked((v) => !v); }} aria-label={liked ? "Unlike" : "Like"}>
          <Heart size={18} weight={liked ? "fill" : "regular"} />
        </button>
      </div>
      <div className="card-body">
        <h3>{char.name}</h3>
        <p className="card-desc">{char.description}</p>
        <div className="card-tags">
          {char.tags.map((t) => <span key={t} className="tag">{t}</span>)}
          <span className="tag tag-cat">{char.category}</span>
        </div>
      </div>
      <div className="card-footer">
        <span className="chat-count"><ChatCircle size={14} />{fmt(char.chats)} chats</span>
        <button className="chat-btn" onClick={(e) => { e.stopPropagation(); onSelect(char); }}>Chat</button>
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
  const cats = CATEGORIES.slice(1);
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
          <h2><Sparkle size={20} />Create character</h2>
          <button className="icon-btn" onClick={onClose}><X size={20} /></button>
        </div>
        <form onSubmit={submit} className="create-form">
          <label>Name<input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Luna" required /></label>
          <label>Short description<textarea rows={3} value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Who is this character?" required /></label>
          <label>Category
            <select value={category} onChange={(e) => setCategory(e.target.value)}>
              {cats.map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
          <div className="form-row">
            <label>Tag 1<select value={tag1} onChange={(e) => setTag1(e.target.value)}>{tags.map((t) => <option key={t}>{t}</option>)}</select></label>
            <label>Tag 2<select value={tag2} onChange={(e) => setTag2(e.target.value)}>{tags.map((t) => <option key={t}>{t}</option>)}</select></label>
          </div>
          <label>System prompt <span className="optional">(auto-generated if blank)</span>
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

function ChatView({ char, onBack }) {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState([
    { role: "assistant", text: `Hi! I'm ${char.name}. ${char.description.split(".")[0]}. What would you like to talk about?` },
  ]);
  const [busy, setBusy] = useState(false);
  const bottomRef = useRef(null);
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  const send = async (e) => {
    e.preventDefault();
    const text = input.trim();
    if (!text || busy) return;
    setInput("");
    const next = [...messages, { role: "user", text }];
    setMessages(next);
    setBusy(true);
    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": import.meta.env.VITE_ANTHROPIC_KEY || "",
          "anthropic-version": "2023-06-01",
          "anthropic-dangerous-direct-browser-access": "true",
        },
        body: JSON.stringify({
          model: "claude-haiku-4-5",
          max_tokens: 512,
          system: char.systemPrompt,
          messages: next.map((m) => ({ role: m.role, content: m.text })),
        }),
      });
      if (!res.ok) throw new Error("API " + res.status);
      const data = await res.json();
      setMessages((prev) => [...prev, { role: "assistant", text: data.content[0].text }]);
    } catch {
      setMessages((prev) => [...prev, {
        role: "assistant",
        text: `[Live chat needs VITE_ANTHROPIC_KEY in .env. For now, picture ${char.name} responding warmly to you.]`,
      }]);
    }
    setBusy(false);
  };

  return (
    <div className="chat-view">
      <header className="chat-header">
        <button className="icon-btn back-btn" onClick={onBack}><ArrowLeft size={20} /></button>
        <Avatar char={char} size={40} />
        <div className="chat-header-info">
          <strong>{char.name}</strong>
          <small>{char.category} · {char.tags.join(", ")}</small>
        </div>
        <span className="online-dot" title="Active" />
      </header>
      <div className="chat-banner">
        <p className="char-bio">{char.description}</p>
      </div>
      <div className="chat-messages">
        {messages.map((m, i) => (
          <div key={i} className={"msg " + m.role}>
            {m.role === "assistant" && <Avatar char={char} size={30} />}
            <div className="bubble">{m.text}</div>
            {m.role === "user" && <div className="user-avatar"><User size={16} /></div>}
          </div>
        ))}
        {busy && (
          <div className="msg assistant">
            <Avatar char={char} size={30} />
            <div className="bubble typing"><span /><span /><span /></div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>
      <form className="chat-input-row" onSubmit={send}>
        <input value={input} onChange={(e) => setInput(e.target.value)} placeholder={`Message ${char.name}…`} disabled={busy} autoFocus />
        <button type="submit" disabled={!input.trim() || busy} className="send-btn"><PaperPlaneTilt size={20} weight="fill" /></button>
      </form>
    </div>
  );
}

export function App() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [selectedTag, setSelectedTag] = useState(null);
  const [activeChar, setActiveChar] = useState(null);
  const [showCreate, setShowCreate] = useState(false);
  const [custom, setCustom] = useState([]);
  const allChars = [...custom, ...CHARACTERS];
  const tags = ["Caring", "Flirty", "Mysterious", "Playful", "Wise", "Bold", "Shy", "Funny"];

  const visible = useMemo(() => allChars.filter((c) => {
    const q = search.trim().toLowerCase();
    if (q && !(c.name + " " + c.description + " " + c.tags.join(" ")).toLowerCase().includes(q)) return false;
    if (category !== "All" && c.category !== category) return false;
    if (selectedTag && !c.tags.includes(selectedTag)) return false;
    return true;
  }), [allChars, search, category, selectedTag]);

  if (activeChar) return <ChatView char={activeChar} onBack={() => setActiveChar(null)} />;

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand"><Robot size={26} weight="fill" /><span>CharacterAI</span></div>
        <div className="search-wrap">
          <MagnifyingGlass size={16} className="search-icon" />
          <input className="search-input" placeholder="Search characters…" value={search} onChange={(e) => setSearch(e.target.value)} />
          {search && <button className="clear-btn" onClick={() => setSearch("")}><X size={14} /></button>}
        </div>
        <button className="btn-primary create-btn" onClick={() => setShowCreate(true)}><Plus size={16} />Create</button>
      </header>

      <div className="layout">
        <aside className="sidebar">
          <nav className="cat-nav">
            {CATEGORIES.map((c) => (
              <button key={c} className={"cat-link" + (category === c ? " active" : "")} onClick={() => setCategory(c)}>{c}</button>
            ))}
          </nav>
          <div className="sidebar-section">
            <strong>Personality</strong>
            <div className="tag-filter-list">
              {tags.map((t) => (
                <button key={t} className={"tag-filter" + (selectedTag === t ? " active" : "")} onClick={() => setSelectedTag(selectedTag === t ? null : t)}>{t}</button>
              ))}
            </div>
          </div>
        </aside>

        <main className="main">
          <div className="main-head">
            <h1>{category === "All" ? "All Characters" : category}<span className="count">{visible.length}</span></h1>
            <button className="filter-toggle" onClick={() => setFiltersOpen(!filtersOpen)}><Funnel size={16} />Filters</button>
          </div>
          {filtersOpen && (
            <div className="filter-bar">
              <div className="filter-tags">
                {tags.map((t) => (
                  <button key={t} className={"tag-filter" + (selectedTag === t ? " active" : "")} onClick={() => setSelectedTag(selectedTag === t ? null : t)}>{t}</button>
                ))}
              </div>
            </div>
          )}
          {visible.length === 0 ? (
            <div className="empty"><Robot size={48} /><p>No characters match.</p><button className="btn-primary" onClick={() => { setSearch(""); setCategory("All"); setSelectedTag(null); }}>Clear filters</button></div>
          ) : (
            <div className="char-grid">
              {visible.map((c) => <CharacterCard key={c.id} char={c} onSelect={setActiveChar} />)}
            </div>
          )}
        </main>
      </div>

      {showCreate && (
        <CreateModal
          onClose={() => setShowCreate(false)}
          onCreate={(c) => { setCustom((prev) => [c, ...prev]); setShowCreate(false); setActiveChar(c); }}
        />
      )}
    </div>
  );
}

export default App;
