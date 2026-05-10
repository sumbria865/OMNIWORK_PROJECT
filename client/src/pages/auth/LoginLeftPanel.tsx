// LoginLeftPanel.tsx
// Drop-in replacement for the left panel in your Login.tsx
// Usage: replace the entire "Left Panel" <div> with <LoginLeftPanel />

import { useEffect, useRef } from 'react'

export default function LoginLeftPanel() {
  const canvasRef = useRef<HTMLDivElement>(null)

  return (
    <div
      className="hidden lg:flex flex-1 flex-col justify-between relative overflow-hidden"
      style={{
        background: '#0a0b0f',
        borderRight: '1px solid rgba(99,102,241,0.15)',
      }}
    >
      {/* ── Grid background ── */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage:
            'linear-gradient(rgba(99,102,241,0.07) 1px, transparent 1px), linear-gradient(90deg, rgba(99,102,241,0.07) 1px, transparent 1px)',
          backgroundSize: '36px 36px',
          pointerEvents: 'none',
        }}
      />

      {/* ── Ambient glow blobs ── */}
      <div
        style={{
          position: 'absolute',
          top: '-80px',
          left: '-60px',
          width: '360px',
          height: '360px',
          background: 'radial-gradient(circle, rgba(99,102,241,0.18) 0%, transparent 70%)',
          pointerEvents: 'none',
        }}
      />
      <div
        style={{
          position: 'absolute',
          bottom: '-60px',
          right: '-40px',
          width: '280px',
          height: '280px',
          background: 'radial-gradient(circle, rgba(168,85,247,0.14) 0%, transparent 70%)',
          pointerEvents: 'none',
        }}
      />
      <div
        style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          width: '200px',
          height: '200px',
          background: 'radial-gradient(circle, rgba(99,102,241,0.08) 0%, transparent 70%)',
          pointerEvents: 'none',
        }}
      />

      {/* ── Inline keyframes ── */}
      <style>{`
        @keyframes lpFloat1  { 0%,100%{transform:translateY(0)}   50%{transform:translateY(-10px)} }
        @keyframes lpFloat2  { 0%,100%{transform:translateY(0)}   50%{transform:translateY(-7px)}  }
        @keyframes lpFloat3  { 0%,100%{transform:translateY(0)}   50%{transform:translateY(-13px)} }
        @keyframes lpPulse   { 0%{opacity:.5;transform:scale(1)}  100%{opacity:0;transform:scale(1.7)} }
        @keyframes lpFadeUp  { from{opacity:0;transform:translateY(18px)} to{opacity:1;transform:translateY(0)} }
        @keyframes lpSpin    { from{transform:rotate(0deg)} to{transform:rotate(360deg)} }
        @keyframes lpDot     { 0%,100%{opacity:.4} 50%{opacity:1} }

        .lp-fadeup-0 { animation: lpFadeUp .65s .0s ease both; }
        .lp-fadeup-1 { animation: lpFadeUp .65s .12s ease both; }
        .lp-fadeup-2 { animation: lpFadeUp .65s .24s ease both; }
        .lp-fadeup-3 { animation: lpFadeUp .65s .36s ease both; }

        .lp-float-1 { animation: lpFloat1 4s ease-in-out infinite; }
        .lp-float-2 { animation: lpFloat2 3.6s .5s ease-in-out infinite; }
        .lp-float-3 { animation: lpFloat3 4.8s .3s ease-in-out infinite; }
        .lp-float-4 { animation: lpFloat1 5.2s .8s ease-in-out infinite; }
        .lp-float-5 { animation: lpFloat2 4s 1.1s ease-in-out infinite; }
        .lp-float-6 { animation: lpFloat3 3.8s .6s ease-in-out infinite; }

        .lp-pulse-ring {
          animation: lpPulse 2.2s ease-out infinite;
        }
        .lp-pulse-ring-delay {
          animation: lpPulse 2.2s .75s ease-out infinite;
        }
        .lp-live-dot {
          animation: lpDot 1.4s ease-in-out infinite;
        }
      `}</style>

      {/* ══════════════════════════════════════
          LOGO / TOP BAR
      ══════════════════════════════════════ */}
      <div
        className="lp-fadeup-0"
        style={{
          position: 'relative',
          zIndex: 10,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '36px 40px 0',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div
            style={{
              width: 38,
              height: 38,
              background: 'linear-gradient(135deg, #6366f1, #a855f7)',
              borderRadius: 10,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 700,
              fontSize: 18,
              color: '#fff',
              letterSpacing: '-1px',
              flexShrink: 0,
            }}
          >
            O
          </div>
          <span
            style={{
              fontWeight: 600,
              fontSize: 18,
              color: '#f1f5f9',
              letterSpacing: '-0.3px',
            }}
          >
            mniWork
          </span>
        </div>
        <div
          style={{
            background: 'rgba(99,102,241,0.12)',
            border: '1px solid rgba(99,102,241,0.28)',
            borderRadius: 20,
            padding: '5px 14px',
            fontSize: 11,
            color: '#818cf8',
            fontWeight: 500,
            letterSpacing: '0.4px',
          }}
        >
          v2.0 Beta
        </div>
      </div>

      {/* ══════════════════════════════════════
          CENTRAL SVG DIAGRAM
      ══════════════════════════════════════ */}
      <div
        className="lp-fadeup-1"
        style={{ position: 'relative', zIndex: 10, padding: '0 24px' }}
      >
        <svg
          width="100%"
          viewBox="0 0 560 230"
          style={{ display: 'block', margin: '0 auto' }}
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="lpG1" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#6366f1" />
              <stop offset="100%" stopColor="#a855f7" />
            </linearGradient>
            <linearGradient id="lpG2" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#06b6d4" />
              <stop offset="100%" stopColor="#6366f1" />
            </linearGradient>
            <linearGradient id="lpG3" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#a855f7" />
              <stop offset="100%" stopColor="#ec4899" />
            </linearGradient>
            <filter id="lpBlur">
              <feGaussianBlur stdDeviation="4" />
            </filter>
          </defs>

          {/* Connector lines */}
          {[
            { x2: 100, y2: 58 },
            { x2: 460, y2: 58 },
            { x2: 100, y2: 178 },
            { x2: 460, y2: 178 },
            { x2: 44,  y2: 115 },
            { x2: 516, y2: 115 },
          ].map((p, i) => (
            <line
              key={i}
              x1="280" y1="115"
              x2={p.x2} y2={p.y2}
              stroke={['#6366f1','#a855f7','#06b6d4','#ec4899','#818cf8','#818cf8'][i]}
              strokeWidth="0.8"
              strokeOpacity="0.3"
              strokeDasharray="4 4"
            />
          ))}

          {/* Glow under center */}
          <ellipse cx="280" cy="124" rx="55" ry="16" fill="#6366f1" opacity="0.12" filter="url(#lpBlur)" />

          {/* Pulse rings */}
          <circle cx="280" cy="115" r="46" fill="none" stroke="#6366f1" strokeWidth="1" opacity="0.15"
            style={{ animation: 'lpPulse 2.2s ease-out infinite' }} />
          <circle cx="280" cy="115" r="46" fill="none" stroke="#6366f1" strokeWidth="1" opacity="0.08"
            style={{ animation: 'lpPulse 2.2s .75s ease-out infinite' }} />

          {/* Center core */}
          <circle cx="280" cy="115" r="38" fill="#0d0f1a" stroke="url(#lpG1)" strokeWidth="1.5" />
          <text x="280" y="111" textAnchor="middle" fontSize="22" fill="url(#lpG1)">◈</text>
          <text x="280" y="127" textAnchor="middle" fontSize="8.5" fill="#818cf8" fontWeight="500" letterSpacing="1.2">OMNIWORK</text>

          {/* ── Satellite: Projects (top-left) ── */}
          <g className="lp-float-1">
            <rect x="46" y="35" width="108" height="48" rx="10" fill="#12141f" stroke="#6366f1" strokeWidth="1" strokeOpacity="0.6" />
            <rect x="56" y="45" width="18" height="18" rx="5" fill="url(#lpG1)" opacity="0.9" />
            <text x="82" y="57" fontSize="10.5" fill="#c7d2fe" fontWeight="600">Projects</text>
            <text x="82" y="70" fontSize="9" fill="#4a5280">Kanban · Gantt</text>
          </g>

          {/* ── Satellite: Live Chat (top-right) ── */}
          <g className="lp-float-2">
            <rect x="406" y="35" width="108" height="48" rx="10" fill="#12141f" stroke="#a855f7" strokeWidth="1" strokeOpacity="0.6" />
            <rect x="416" y="45" width="18" height="18" rx="5" fill="url(#lpG3)" opacity="0.9" />
            <text x="442" y="57" fontSize="10.5" fill="#e9d5ff" fontWeight="600">Live Chat</text>
            <text x="442" y="70" fontSize="9" fill="#4a5280">Socket.io</text>
          </g>

          {/* ── Satellite: HR (bottom-left) ── */}
          <g className="lp-float-3">
            <rect x="46" y="152" width="108" height="48" rx="10" fill="#12141f" stroke="#06b6d4" strokeWidth="1" strokeOpacity="0.6" />
            <rect x="56" y="162" width="18" height="18" rx="5" fill="url(#lpG2)" opacity="0.9" />
            <text x="82" y="174" fontSize="10.5" fill="#a5f3fc" fontWeight="600">HR Suite</text>
            <text x="82" y="187" fontSize="9" fill="#4a5280">People · Leaves</text>
          </g>

          {/* ── Satellite: Analytics (bottom-right) ── */}
          <g className="lp-float-4">
            <rect x="406" y="152" width="108" height="48" rx="10" fill="#12141f" stroke="#ec4899" strokeWidth="1" strokeOpacity="0.6" />
            <rect x="416" y="162" width="18" height="18" rx="5" fill="url(#lpG3)" opacity="0.9" />
            <text x="442" y="174" fontSize="10.5" fill="#fbcfe8" fontWeight="600">Analytics</text>
            <text x="442" y="187" fontSize="9" fill="#4a5280">Live · Reports</text>
          </g>

          {/* ── Satellite: Docs (left) ── */}
          <g className="lp-float-5">
            <rect x="0" y="97" width="86" height="36" rx="8" fill="#12141f" stroke="#818cf8" strokeWidth="0.8" strokeOpacity="0.45" />
            <text x="43" y="118" textAnchor="middle" fontSize="9" fill="#818cf8">Docs · Wiki</text>
          </g>

          {/* ── Satellite: APIs (right) ── */}
          <g className="lp-float-6">
            <rect x="474" y="97" width="86" height="36" rx="8" fill="#12141f" stroke="#818cf8" strokeWidth="0.8" strokeOpacity="0.45" />
            <text x="517" y="118" textAnchor="middle" fontSize="9" fill="#818cf8">50+ APIs</text>
          </g>
        </svg>
      </div>

      {/* ══════════════════════════════════════
          HEADLINE
      ══════════════════════════════════════ */}
      <div
        className="lp-fadeup-2"
        style={{
          position: 'relative',
          zIndex: 10,
          padding: '0 40px',
        }}
      >
        <h1
          style={{
            margin: '0 0 10px',
            fontSize: 'clamp(22px, 2.4vw, 30px)',
            fontWeight: 700,
            lineHeight: 1.22,
            color: '#f1f5f9',
            letterSpacing: '-0.7px',
          }}
        >
          Everything your team needs,{' '}
          <span
            style={{
              background: 'linear-gradient(90deg,#6366f1,#a855f7,#ec4899)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text',
            }}
          >
            in one place.
          </span>
        </h1>
        <p
          style={{
            margin: 0,
            fontSize: 13,
            color: '#4b5563',
            lineHeight: 1.6,
            maxWidth: 380,
          }}
        >
          Project management, HR, real-time chat and analytics — unified for modern teams.
        </p>
      </div>

      {/* ══════════════════════════════════════
          BOTTOM: STATS + FEATURES + FOOTER
      ══════════════════════════════════════ */}
      <div
        className="lp-fadeup-3"
        style={{
          position: 'relative',
          zIndex: 10,
          padding: '0 40px 36px',
        }}
      >
        {/* Stat pills */}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
          {[
            { label: '5 Modules',  color: '#6366f1', text: '#818cf8',  bg: 'rgba(99,102,241,0.1)',  border: 'rgba(99,102,241,0.25)' },
            { label: '50+ APIs',   color: '#a855f7', text: '#c084fc',  bg: 'rgba(168,85,247,0.1)',  border: 'rgba(168,85,247,0.25)' },
            { label: 'Live Collab',color: '#06b6d4', text: '#67e8f9',  bg: 'rgba(6,182,212,0.1)',   border: 'rgba(6,182,212,0.25)', live: true },
          ].map((s) => (
            <div
              key={s.label}
              style={{
                background: s.bg,
                border: `1px solid ${s.border}`,
                borderRadius: 20,
                padding: '5px 13px',
                display: 'flex',
                alignItems: 'center',
                gap: 7,
              }}
            >
              <span
                className={s.live ? 'lp-live-dot' : ''}
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: '50%',
                  background: s.color,
                  boxShadow: `0 0 7px ${s.color}`,
                  display: 'inline-block',
                  flexShrink: 0,
                }}
              />
              <span style={{ fontSize: 11.5, color: s.text, fontWeight: 500 }}>{s.label}</span>
            </div>
          ))}
        </div>

        {/* Feature chips */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7, marginBottom: 22 }}>
          {[
            { icon: '⊞', color: '#6366f1', label: 'Kanban + Gantt' },
            { icon: '⚡', color: '#a855f7', label: 'Real-time chat' },
            { icon: '◎', color: '#06b6d4', label: 'HR & attendance' },
            { icon: '▲', color: '#ec4899', label: 'Live analytics' },
          ].map((f) => (
            <div
              key={f.label}
              style={{
                background: '#0f1120',
                border: '1px solid rgba(255,255,255,0.07)',
                borderRadius: 8,
                padding: '6px 11px',
                fontSize: 11,
                color: '#475569',
                display: 'flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <span style={{ color: f.color, fontSize: 13 }}>{f.icon}</span>
              {f.label}
            </div>
          ))}
        </div>

        {/* Gradient divider */}
        <div
          style={{
            height: 1,
            background: 'linear-gradient(90deg, transparent, rgba(99,102,241,0.3), transparent)',
            marginBottom: 14,
          }}
        />

        {/* Tech stack footer */}
        <p style={{ margin: 0, fontSize: 11, color: '#1e2540', letterSpacing: '0.4px' }}>
          <span style={{ color: '#2d3560' }}>Built with </span>
          <span style={{ color: '#3d4880' }}>MERN · Socket.io · Prisma · Docker</span>
        </p>
      </div>
    </div>
  )
}