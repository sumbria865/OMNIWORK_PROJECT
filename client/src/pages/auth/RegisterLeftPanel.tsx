// RegisterLeftPanel.tsx
// A completely different left panel for the Register page.
// Shows an animated live workspace preview (Overview / Sprint / Chat tabs)
// instead of the static module diagram used on the Login page.

import { useState, useEffect, useRef } from 'react'

// ── Animated workspace showcase ───────────────────────────────────────────────
function WorkspaceShowcase() {
  const [activeTab, setActiveTab] = useState(0)
  const [tick, setTick] = useState(0)
  const [typedText, setTypedText] = useState('')
  const [chatMessages, setChatMessages] = useState([
    { from: 'AI',  text: 'Sprint 12 is at risk — 3 tasks unassigned.', time: '9:41 AM' },
    { from: 'You', text: 'Assign to Riya and Arjun please.',            time: '9:42 AM' },
  ])
  const chatTyped = useRef(false)

  // Auto-rotate tabs every 4 s
  useEffect(() => {
    const id = setInterval(() => setActiveTab(t => (t + 1) % 3), 4000)
    return () => clearInterval(id)
  }, [])

  // Ticker for live numbers
  useEffect(() => {
    const id = setInterval(() => setTick(t => t + 1), 1100)
    return () => clearInterval(id)
  }, [])

  // Simulate AI typing when Chat tab opens
  useEffect(() => {
    if (activeTab !== 2 || chatTyped.current) return
    chatTyped.current = true
    const full = 'Done! Tasks reassigned. Sprint health: 92%.'
    let i = 0
    const id = setInterval(() => {
      i++
      setTypedText(full.slice(0, i))
      if (i >= full.length) {
        clearInterval(id)
        setTimeout(() => {
          setChatMessages(m => [...m, { from: 'AI', text: full, time: 'just now' }])
          setTypedText('')
        }, 300)
      }
    }, 36)
    return () => clearInterval(id)
  }, [activeTab])

  const TABS = ['Overview', 'Sprint', 'Chat']

  const stats = [
    { label: 'Tasks done',   value: 24 + (tick % 3 === 0 ? 1 : 0), suffix: '',  color: '#6366f1' },
    { label: 'Sprint health',value: 88,                              suffix: '%', color: '#00c3a0' },
    { label: 'Team online',  value: 6  + (tick % 5 === 0 ? 1 : 0), suffix: '',  color: '#f59e0b' },
  ]

  const tasks = [
    { name: 'Auth module',   owner: 'RS', pct: 92, color: '#6366f1' },
    { name: 'Payment API',   owner: 'AK', pct: 67, color: '#00c3a0' },
    { name: 'Dashboard UI',  owner: 'PM', pct: 44, color: '#f59e0b' },
    { name: 'Unit tests',    owner: 'RN', pct: 18, color: '#f97066' },
  ]

  return (
    <div style={{ width: '100%' }}>
      {/* Tab bar */}
      <div style={{ display: 'flex', gap: 4, marginBottom: 18, background: 'rgba(255,255,255,0.04)', borderRadius: 12, padding: 4 }}>
        {TABS.map((t, i) => (
          <button
            key={t}
            onClick={() => setActiveTab(i)}
            style={{
              flex: 1,
              padding: '7px 0',
              borderRadius: 9,
              border: 'none',
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer',
              fontFamily: 'inherit',
              transition: 'all .25s',
              background: activeTab === i ? 'rgba(99,102,241,0.22)' : 'transparent',
              color: activeTab === i ? '#a5b4fc' : 'rgba(226,226,240,0.35)',
            }}
          >
            {t}
          </button>
        ))}
      </div>

      {/* ── Overview ── */}
      {activeTab === 0 && (
        <div style={{ animation: 'rlpFadeUp .35s ease both' }}>
          {/* Stat cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 8, marginBottom: 14 }}>
            {stats.map(s => (
              <div key={s.label} style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 12, padding: '12px 10px', textAlign: 'center' }}>
                <div style={{ fontSize: 24, fontWeight: 800, color: s.color, lineHeight: 1 }}>
                  {s.value}{s.suffix}
                </div>
                <div style={{ fontSize: 10, color: 'rgba(226,226,240,0.32)', marginTop: 5, fontWeight: 500 }}>
                  {s.label}
                </div>
              </div>
            ))}
          </div>

          {/* Velocity bars */}
          <div style={{ background: 'rgba(255,255,255,0.025)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 12, padding: '14px 14px 10px', marginBottom: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
              <span style={{ fontSize: 10, fontWeight: 700, color: 'rgba(226,226,240,0.35)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Sprint Velocity</span>
              <span style={{ fontSize: 10, color: '#00c3a0', fontWeight: 600 }}>↑ 12% this week</span>
            </div>
            <div style={{ display: 'flex', gap: 4, alignItems: 'flex-end', height: 48 }}>
              {[38,55,42,70,58,80,64,76,90,72].map((h, i) => (
                <div key={i} style={{
                  flex: 1,
                  borderRadius: '3px 3px 0 0',
                  height: `${h}%`,
                  background: i === 9
                    ? 'linear-gradient(to top,#6366f1,#a5b4fc)'
                    : i >= 7 ? 'rgba(99,102,241,0.38)' : 'rgba(99,102,241,0.14)',
                }} />
              ))}
            </div>
          </div>

          {/* Activity */}
          <div style={{ background: 'rgba(255,255,255,0.025)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 12, padding: '10px 12px' }}>
            <div style={{ fontSize: 10, fontWeight: 700, color: 'rgba(226,226,240,0.35)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 8 }}>Live activity</div>
            {[
              { av: 'RS', color: '#6366f1', msg: 'Closed PR #48 — Auth refactor',       ago: '2m' },
              { av: 'AK', color: '#00c3a0', msg: 'Expense ₹4,200 approved',             ago: '7m' },
              { av: '✦', color: '#f59e0b', msg: 'Sprint risk detected on task #12',     ago: '12m' },
            ].map((row, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 9, padding: '6px 0', borderBottom: i < 2 ? '1px solid rgba(255,255,255,0.04)' : 'none' }}>
                <div style={{ width: 26, height: 26, borderRadius: 8, background: `${row.color}20`, border: `1px solid ${row.color}30`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 9, fontWeight: 800, color: row.color, flexShrink: 0 }}>{row.av}</div>
                <span style={{ fontSize: 11, color: 'rgba(226,226,240,0.5)', flex: 1, lineHeight: 1.4 }}>{row.msg}</span>
                <span style={{ fontSize: 9, color: 'rgba(226,226,240,0.2)', flexShrink: 0 }}>{row.ago}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Sprint ── */}
      {activeTab === 1 && (
        <div style={{ animation: 'rlpFadeUp .35s ease both' }}>
          <div style={{ background: 'rgba(255,255,255,0.025)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 12, padding: '14px', marginBottom: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: 'rgba(226,226,240,0.5)' }}>Sprint 12 — Week 3 of 4</span>
              <span style={{ fontSize: 10, fontWeight: 700, color: '#f59e0b', background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.2)', borderRadius: 6, padding: '2px 8px' }}>AT RISK</span>
            </div>
            {/* Overall */}
            <div style={{ marginBottom: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
                <span style={{ fontSize: 10, color: 'rgba(226,226,240,0.32)' }}>Overall completion</span>
                <span style={{ fontSize: 10, color: '#6366f1', fontWeight: 700 }}>61%</span>
              </div>
              <div style={{ height: 5, background: 'rgba(255,255,255,0.06)', borderRadius: 3, overflow: 'hidden' }}>
                <div style={{ height: '100%', width: '61%', background: 'linear-gradient(90deg,#6366f1,#a5b4fc)', borderRadius: 3 }} />
              </div>
            </div>
            {/* Per-task */}
            {tasks.map(t => (
              <div key={t.name} style={{ marginBottom: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                    <div style={{ width: 20, height: 20, borderRadius: 6, background: `${t.color}18`, border: `1px solid ${t.color}30`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 8, fontWeight: 800, color: t.color }}>{t.owner}</div>
                    <span style={{ fontSize: 11, color: 'rgba(226,226,240,0.55)' }}>{t.name}</span>
                  </div>
                  <span style={{ fontSize: 10, fontWeight: 700, color: t.color }}>{t.pct}%</span>
                </div>
                <div style={{ height: 3, background: 'rgba(255,255,255,0.05)', borderRadius: 2, overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${t.pct}%`, background: t.color, borderRadius: 2, opacity: 0.85 }} />
                </div>
              </div>
            ))}
          </div>
          {/* AI suggestion */}
          <div style={{ background: 'rgba(99,102,241,0.07)', border: '1px solid rgba(99,102,241,0.2)', borderRadius: 12, padding: '11px 13px', display: 'flex', gap: 10 }}>
            <div style={{ width: 26, height: 26, borderRadius: 8, background: 'rgba(99,102,241,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, flexShrink: 0 }}>✦</div>
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, color: '#a5b4fc', marginBottom: 3 }}>AI Suggestion</div>
              <div style={{ fontSize: 11, color: 'rgba(226,226,240,0.45)', lineHeight: 1.6 }}>Reassign "Unit tests" to free capacity. Sprint completes 2 days early.</div>
            </div>
          </div>
        </div>
      )}

      {/* ── Chat ── */}
      {activeTab === 2 && (
        <div style={{ animation: 'rlpFadeUp .35s ease both' }}>
          <div style={{ background: 'rgba(255,255,255,0.025)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 12, padding: '12px', marginBottom: 10 }}>
            {/* Channel header */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12, paddingBottom: 10, borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
              <div style={{ width: 22, height: 22, borderRadius: 6, background: 'rgba(99,102,241,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10 }}>◈</div>
              <span style={{ fontSize: 12, fontWeight: 700, color: 'rgba(226,226,240,0.55)' }}>#engineering</span>
              <span style={{ marginLeft: 'auto', fontSize: 9, fontWeight: 600, color: '#00c3a0', background: 'rgba(0,195,160,0.1)', border: '1px solid rgba(0,195,160,0.2)', borderRadius: 5, padding: '2px 7px' }}>● 6 online</span>
            </div>

            {/* Messages */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {chatMessages.map((m, i) => (
                <div key={i} style={{ display: 'flex', gap: 8, flexDirection: m.from === 'You' ? 'row-reverse' : 'row' }}>
                  <div style={{
                    width: 24, height: 24, borderRadius: 7, flexShrink: 0,
                    background: m.from === 'AI' ? 'rgba(99,102,241,0.2)' : 'rgba(0,195,160,0.2)',
                    border: m.from === 'AI' ? '1px solid rgba(99,102,241,0.3)' : '1px solid rgba(0,195,160,0.3)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 9, fontWeight: 800,
                    color: m.from === 'AI' ? '#a5b4fc' : '#00c3a0',
                  }}>
                    {m.from === 'AI' ? '✦' : 'Me'}
                  </div>
                  <div style={{ maxWidth: '75%' }}>
                    <div style={{
                      fontSize: 11, lineHeight: 1.6, padding: '7px 10px', borderRadius: 9,
                      background: m.from === 'You' ? 'rgba(99,102,241,0.18)' : 'rgba(255,255,255,0.04)',
                      border: m.from === 'You' ? '1px solid rgba(99,102,241,0.22)' : '1px solid rgba(255,255,255,0.06)',
                      color: 'rgba(226,226,240,0.65)',
                    }}>
                      {m.text}
                    </div>
                    <div style={{ fontSize: 9, color: 'rgba(226,226,240,0.18)', marginTop: 3, textAlign: m.from === 'You' ? 'right' : 'left', paddingInline: 3 }}>{m.time}</div>
                  </div>
                </div>
              ))}

              {/* Typing */}
              {typedText && (
                <div style={{ display: 'flex', gap: 8 }}>
                  <div style={{ width: 24, height: 24, borderRadius: 7, flexShrink: 0, background: 'rgba(99,102,241,0.2)', border: '1px solid rgba(99,102,241,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 9, fontWeight: 800, color: '#a5b4fc' }}>✦</div>
                  <div style={{ maxWidth: '75%' }}>
                    <div style={{ fontSize: 11, lineHeight: 1.6, padding: '7px 10px', borderRadius: 9, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.06)', color: 'rgba(226,226,240,0.65)' }}>
                      {typedText}
                      <span style={{ display: 'inline-block', width: 2, height: '0.8em', background: '#a5b4fc', marginLeft: 2, verticalAlign: 'middle', animation: 'rlpBlink 1s step-end infinite', borderRadius: 1 }} />
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Input bar (decorative) */}
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', background: 'rgba(255,255,255,0.025)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 10, padding: '8px 12px' }}>
            <span style={{ fontSize: 11, color: 'rgba(226,226,240,0.18)', flex: 1 }}>Message #engineering…</span>
            <div style={{ width: 24, height: 24, borderRadius: 7, background: 'rgba(99,102,241,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, color: '#a5b4fc' }}>↑</div>
          </div>
        </div>
      )}
    </div>
  )
}

// ── Main export ───────────────────────────────────────────────────────────────
export default function RegisterLeftPanel() {
  return (
    <div
      className="hidden lg:flex flex-1 flex-col justify-between relative overflow-hidden"
      style={{
        background: 'linear-gradient(160deg, #06060f 0%, #0c0c1e 60%, #07070f 100%)',
        borderRight: '1px solid rgba(99,102,241,0.12)',
      }}
    >
      <style>{`
        @keyframes rlpFadeUp  { from{opacity:0;transform:translateY(12px)} to{opacity:1;transform:translateY(0)} }
        @keyframes rlpFloat   { 0%,100%{transform:translateY(0) scale(1)} 50%{transform:translateY(-16px) scale(1.03)} }
        @keyframes rlpSpin    { from{transform:rotate(0deg)} to{transform:rotate(360deg)} }
        @keyframes rlpPulse   { 0%,100%{opacity:.45} 50%{opacity:1} }
        @keyframes rlpBlink   { 50%{opacity:0} }

        .rlp-a0 { animation: rlpFadeUp .55s .00s ease both; }
        .rlp-a1 { animation: rlpFadeUp .55s .10s ease both; }
        .rlp-a2 { animation: rlpFadeUp .55s .20s ease both; }
        .rlp-a3 { animation: rlpFadeUp .55s .30s ease both; }
      `}</style>

      {/* Grid bg */}
      <div style={{
        position: 'absolute', inset: 0,
        backgroundImage: 'linear-gradient(rgba(99,102,241,0.06) 1px,transparent 1px),linear-gradient(90deg,rgba(99,102,241,0.06) 1px,transparent 1px)',
        backgroundSize: '44px 44px',
        pointerEvents: 'none',
      }} />

      {/* Glow blobs */}
      <div style={{ position: 'absolute', top: '10%', left: '15%', width: 300, height: 300, borderRadius: '50%', background: 'radial-gradient(circle,rgba(99,102,241,0.13) 0%,transparent 70%)', animation: 'rlpFloat 7s ease-in-out infinite', pointerEvents: 'none' }} />
      <div style={{ position: 'absolute', bottom: '15%', right: '8%', width: 220, height: 220, borderRadius: '50%', background: 'radial-gradient(circle,rgba(0,195,160,0.09) 0%,transparent 70%)', animation: 'rlpFloat 9s ease-in-out infinite reverse', pointerEvents: 'none' }} />

      {/* Spinning ring */}
      <div style={{ position: 'absolute', top: '20%', right: '6%', width: 150, height: 150, borderRadius: '50%', border: '1px solid rgba(99,102,241,0.1)', animation: 'rlpSpin 22s linear infinite', pointerEvents: 'none' }}>
        <div style={{ position: 'absolute', top: '4%', left: '50%', width: 7, height: 7, borderRadius: '50%', background: '#6366f1', transform: 'translateX(-50%)', boxShadow: '0 0 8px #6366f1', animation: 'rlpPulse 2s ease-in-out infinite' }} />
      </div>

      {/* ── Logo ── */}
      <div className="rlp-a0" style={{ position: 'relative', zIndex: 10, padding: '36px 40px 0', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 36, height: 36, borderRadius: 10, background: 'linear-gradient(135deg,#6366f1,#00c3a0)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 900, fontSize: 16, boxShadow: '0 4px 18px rgba(99,102,241,0.35)' }}>◈</div>
          <span style={{ fontWeight: 800, fontSize: 18, letterSpacing: '-0.4px', color: '#f1f5f9' }}>
            Omni<span style={{ color: '#6366f1' }}>Work</span>
          </span>
        </div>
        <div style={{ background: 'rgba(0,195,160,0.1)', border: '1px solid rgba(0,195,160,0.25)', borderRadius: 20, padding: '4px 12px', fontSize: 11, color: '#00c3a0', fontWeight: 600 }}>
          Free forever
        </div>
      </div>

      {/* ── Headline + showcase ── */}
      <div className="rlp-a1" style={{ position: 'relative', zIndex: 10, padding: '0 40px', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
        {/* Live badge */}
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.22)', borderRadius: 20, padding: '4px 12px', fontSize: 11, fontWeight: 600, color: '#a5b4fc', marginBottom: 14, alignSelf: 'flex-start' }}>
          <span style={{ width: 5, height: 5, borderRadius: '50%', background: '#6366f1', display: 'inline-block', animation: 'rlpPulse 1.8s infinite' }} />
          Live workspace preview
        </div>

        <h1 style={{ margin: '0 0 10px', fontSize: 'clamp(26px,2.6vw,36px)', fontWeight: 900, lineHeight: 1.1, letterSpacing: '-1px', color: '#f1f5f9' }}>
          Built for teams<br />that move
          <span style={{ background: 'linear-gradient(135deg,#6366f1,#00c3a0)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}> fast.</span>
        </h1>
        <p style={{ margin: '0 0 24px', fontSize: 13, color: '#2d3560', lineHeight: 1.7, maxWidth: 340 }}>
          Manage projects, chat with your team, and let AI handle the rest — all in one workspace.
        </p>

        {/* The animated tabs */}
        <WorkspaceShowcase />
      </div>

      {/* ── Feature pills ── */}
      <div className="rlp-a2" style={{ position: 'relative', zIndex: 10, padding: '0 40px 12px' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
          {[
            { icon: '⊞', color: '#6366f1', label: 'Kanban + Gantt' },
            { icon: '⚡', color: '#a855f7', label: 'Real-time chat' },
            { icon: '◎', color: '#00c3a0', label: 'HR & attendance' },
            { icon: '▲', color: '#f59e0b', label: 'Live analytics' },
          ].map(f => (
            <div key={f.label} style={{ background: '#0f1120', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 8, padding: '5px 10px', fontSize: 11, color: '#2d3560', display: 'flex', alignItems: 'center', gap: 5 }}>
              <span style={{ color: f.color, fontSize: 12 }}>{f.icon}</span> {f.label}
            </div>
          ))}
        </div>
      </div>

      {/* ── Footer ── */}
      <div className="rlp-a3" style={{ position: 'relative', zIndex: 10, padding: '0 40px 32px' }}>
        <div style={{ height: 1, background: 'linear-gradient(90deg,transparent,rgba(99,102,241,0.25),transparent)', marginBottom: 14 }} />
        <p style={{ margin: 0, fontSize: 11, color: '#1a2040' }}>
          <span style={{ color: '#242c52' }}>Built with </span>
          <span style={{ color: '#2d3860' }}>MERN · Socket.io · Prisma · Docker</span>
        </p>
      </div>
    </div>
  )
}