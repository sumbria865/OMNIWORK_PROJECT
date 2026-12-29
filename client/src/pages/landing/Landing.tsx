import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";

// ─── Particle Canvas (FIXED) ──────────────────────────────────────────────────
function ParticleCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId: number;
    let destroyed = false;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    const COUNT = 90;
    const particles = Array.from({ length: COUNT }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      r: Math.random() * 1.6 + 0.3,
      vx: (Math.random() - 0.5) * 0.35,
      vy: (Math.random() - 0.5) * 0.35,
      opacity: Math.random() * 0.45 + 0.08,
      pulse: Math.random() * Math.PI * 2,
    }));

    const shapes = Array.from({ length: 7 }, (_, i) => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      size: Math.random() * 55 + 18,
      vx: (Math.random() - 0.5) * 0.12,
      vy: (Math.random() - 0.5) * 0.12,
      rotation: 0,
      rotSpeed: (Math.random() - 0.5) * 0.004,
      type: i % 3,
      hue: [250, 165, 340, 195, 275, 145, 220][i],
    }));

    let t = 0;

    const draw = () => {
      if (destroyed) return;
      animId = requestAnimationFrame(draw);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      t += 0.007;

      // Connections
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const dx = particles[i].x - particles[j].x;
          const dy = particles[i].y - particles[j].y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 110) {
            ctx.beginPath();
            ctx.strokeStyle = `rgba(99,91,255,${0.10 * (1 - dist / 110)})`;
            ctx.lineWidth = 0.5;
            ctx.moveTo(particles[i].x, particles[i].y);
            ctx.lineTo(particles[j].x, particles[j].y);
            ctx.stroke();
          }
        }
      }

      // Particles
      particles.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.pulse += 0.018;
        if (p.x < 0) p.x = canvas.width;
        if (p.x > canvas.width) p.x = 0;
        if (p.y < 0) p.y = canvas.height;
        if (p.y > canvas.height) p.y = 0;
        const op = p.opacity * (0.55 + 0.45 * Math.sin(p.pulse));
        ctx.beginPath();
        const radius = Math.max(0, p.r + Math.sin(p.pulse) * 0.4);
        ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(99,91,255,${op})`;
        ctx.fill();
      });

      // Geometric shapes
      shapes.forEach((s) => {
        s.x += s.vx;
        s.y += s.vy;
        s.rotation += s.rotSpeed;
        if (s.x < -120) s.x = canvas.width + 120;
        if (s.x > canvas.width + 120) s.x = -120;
        if (s.y < -120) s.y = canvas.height + 120;
        if (s.y > canvas.height + 120) s.y = -120;
        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.rotate(s.rotation);
        ctx.strokeStyle = `hsla(${s.hue},65%,68%,0.09)`;
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        if (s.type === 0) {
          ctx.moveTo(0, -s.size);
          ctx.lineTo(s.size * 0.866, s.size * 0.5);
          ctx.lineTo(-s.size * 0.866, s.size * 0.5);
          ctx.closePath();
        } else if (s.type === 1) {
          for (let k = 0; k < 6; k++) {
            const angle = (k * Math.PI) / 3;
            k === 0
              ? ctx.moveTo(Math.cos(angle) * s.size, Math.sin(angle) * s.size)
              : ctx.lineTo(Math.cos(angle) * s.size, Math.sin(angle) * s.size);
          }
          ctx.closePath();
        } else {
          ctx.rect(-s.size / 2, -s.size / 2, s.size, s.size);
        }
        ctx.stroke();
        ctx.restore();
      });

      // Wave lines
      for (let w = 0; w < 3; w++) {
        ctx.beginPath();
        ctx.strokeStyle = `rgba(0,195,160,${0.035 - w * 0.009})`;
        ctx.lineWidth = 0.8;
        for (let x = 0; x <= canvas.width; x += 3) {
          const y =
            canvas.height * 0.72 +
            Math.sin(x * 0.007 + t + w * 1.4) * (28 + w * 18) +
            Math.sin(x * 0.003 + t * 0.65) * 13;
          x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    };

    draw();

    return () => {
      destroyed = true;
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        width: "100%",
        height: "100%",
        pointerEvents: "none",
        zIndex: 0,
      }}
    />
  );
}

// ─── Typewriter ───────────────────────────────────────────────────────────────
function Typewriter({ words }: { words: string[] }) {
  const [idx, setIdx] = useState(0);
  const [text, setText] = useState("");
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const current = words[idx];
    const timeout = setTimeout(
      () => {
        if (!deleting) {
          setText(current.slice(0, text.length + 1));
          if (text.length + 1 === current.length) setTimeout(() => setDeleting(true), 2000);
        } else {
          setText(current.slice(0, text.length - 1));
          if (text.length - 1 === 0) {
            setDeleting(false);
            setIdx((i) => (i + 1) % words.length);
          }
        }
      },
      deleting ? 35 : 75
    );
    return () => clearTimeout(timeout);
  }, [text, deleting, idx, words]);

  return (
    <span style={{ color: "#635BFF" }}>
      {text}
      <span
        style={{
          display: "inline-block",
          width: 3,
          height: "0.8em",
          background: "#635BFF",
          marginLeft: 4,
          verticalAlign: "middle",
          animation: "blink 1s step-end infinite",
          borderRadius: 1,
        }}
      />
    </span>
  );
}

// ─── InView ───────────────────────────────────────────────────────────────────
function useInView(threshold = 0.1) {
  const ref = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const obs = new IntersectionObserver(([e]) => { if (e.isIntersecting) setInView(true); }, { threshold });
    if (ref.current) obs.observe(ref.current);
    return () => obs.disconnect();
  }, [threshold]);
  return { ref, inView };
}

// ─── Counter ─────────────────────────────────────────────────────────────────
function Counter({ end, suffix, start }: { end: number; suffix: string; start: boolean }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!start) return;
    let s: number | null = null;
    const step = (ts: number) => {
      if (!s) s = ts;
      const p = Math.min((ts - s) / 2000, 1);
      const ease = 1 - Math.pow(1 - p, 3);
      setN(Math.floor(ease * end));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, [start, end]);
  return <>{n}{suffix}</>;
}

// ─── Data ─────────────────────────────────────────────────────────────────────
const FEATURES = [
  {
    icon: "◈",
    title: "Project Management",
    desc: "Kanban, Agile sprints, Gantt charts, task dependencies — everything to ship faster and smarter.",
    color: "#635BFF",
    rgb: "99,91,255",
    tag: "Core",
  },
  {
    icon: "◉",
    title: "HR & ERP",
    desc: "Attendance, leave approvals, expense reimbursements, and performance reviews, unified in one flow.",
    color: "#00C3A0",
    rgb: "0,195,160",
    tag: "Operations",
  },
  {
    icon: "◎",
    title: "Real-Time Chat",
    desc: "Socket.io-powered channels, DMs, file sharing, typing indicators, and presence detection.",
    color: "#F97066",
    rgb: "249,112,102",
    tag: "Communication",
  },
  {
    icon: "◆",
    title: "AI Intelligence",
    desc: "5 ML models predict priorities, delays, productivity scores, and leave patterns automatically.",
    color: "#FFA940",
    rgb: "255,169,64",
    tag: "AI-Powered",
  },
  {
    icon: "◐",
    title: "Analytics",
    desc: "Live charts for project trends, attendance, expenses, and team productivity — all in real time.",
    color: "#36CFD1",
    rgb: "54,207,209",
    tag: "Insights",
  },
  {
    icon: "◑",
    title: "Secure & Scalable",
    desc: "JWT RBAC, Docker, Kubernetes, rate limiting, and audit logs — production-ready from day one.",
    color: "#A78BFA",
    rgb: "167,139,250",
    tag: "Infrastructure",
  },
];

const STEPS = [
  { num: "01", title: "Sign up in seconds", desc: "Create your org, invite your team, assign roles — Admin, Manager, or Employee.", color: "#635BFF" },
  { num: "02", title: "Configure workspace", desc: "Create projects, assign tasks, set HR policies, connect your payment plan.", color: "#00C3A0" },
  { num: "03", title: "Let AI guide you", desc: "ML models flag risks, suggest priorities, and score team productivity automatically.", color: "#FFA940" },
  { num: "04", title: "Ship & scale", desc: "Track progress live, approve expenses on mobile, and grow with zero friction.", color: "#F97066" },
];

const PLANS = [
  {
    name: "Starter",
    price: "₹999",
    period: "/mo",
    desc: "Perfect for small teams getting started.",
    features: ["5 projects", "10 members", "Basic analytics", "Chat & notifications", "Expense management"],
    highlight: false,
    cta: "Get started",
  },
  {
    name: "Pro",
    price: "₹2,999",
    period: "/mo",
    desc: "Everything your growing team needs.",
    features: ["Unlimited projects", "50 members", "Advanced analytics", "Sprint management", "AI predictions", "Resume parser"],
    highlight: true,
    cta: "Start free trial",
  },
  {
    name: "Enterprise",
    price: "₹7,999",
    period: "/mo",
    desc: "For organizations that demand the best.",
    features: ["Everything in Pro", "Unlimited members", "Custom integrations", "Dedicated support", "SLA guarantee", "On-premise option"],
    highlight: false,
    cta: "Contact sales",
  },
];

const STATS = [
  { end: 93, suffix: "%", label: "ML task priority accuracy" },
  { end: 5, suffix: "×", label: "Faster expense processing" },
  { end: 88, suffix: "%", label: "Project delay prediction" },
  { end: 40, suffix: "%", label: "Less tool-switching overhead" },
];

const TESTIMONIALS = [
  {
    name: "Ananya Sharma",
    role: "Engineering Lead, Finstack",
    avatar: "AS",
    color: "#635BFF",
    text: "OmniWork replaced Jira, Slack, and our HR tool. The AI priority queue alone saved us hours every sprint.",
  },
  {
    name: "Rohan Mehta",
    role: "CTO, Kira Labs",
    avatar: "RM",
    color: "#00C3A0",
    text: "The real-time analytics and ML delay predictions gave us visibility we never had before. Genuinely impressed.",
  },
  {
    name: "Priya Nair",
    role: "Operations Head, Vaultx",
    avatar: "PN",
    color: "#FFA940",
    text: "Expense reimbursements used to take two weeks. Now it's under 24 hours. The HR module is exceptional.",
  },
];

// ─── Main Component ───────────────────────────────────────────────────────────
export default function Landing() {
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);
  const [hoveredFeat, setHoveredFeat] = useState<number | null>(null);
  const [hoveredStep, setHoveredStep] = useState<number | null>(null);
  const [hoveredPlan, setHoveredPlan] = useState<number | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { ref: statsRef, inView: statsInView } = useInView();
  const { ref: featRef, inView: featInView } = useInView();
  const { ref: stepsRef, inView: stepsInView } = useInView();
  const { ref: testimonialsRef, inView: testimonialsInView } = useInView();

  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", fn);
    return () => window.removeEventListener("scroll", fn);
  }, []);

  const scrollTo = (id: string) =>
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });

  return (
    <div
      style={{
        fontFamily: "'Sora', 'DM Sans', system-ui, sans-serif",
        background: "#05050F",
        color: "#E2E2F0",
        overflowX: "hidden",
        minHeight: "100vh",
      }}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Sora:wght@300;400;500;600;700;800&family=Cabinet+Grotesk:wght@700;800;900&display=swap');

        @keyframes blink { 50% { opacity: 0; } }
        @keyframes fadeUp { from { opacity: 0; transform: translateY(28px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes floatY { 0%,100%{ transform:translateY(0); } 50%{ transform:translateY(-16px); } }
        @keyframes spinSlow { from{ transform:rotate(0deg); } to{ transform:rotate(360deg); } }
        @keyframes spinSlowR { from{ transform:rotate(0deg); } to{ transform:rotate(-360deg); } }
        @keyframes pulseRing { 0%,100%{ box-shadow:0 0 0 0 rgba(99,91,255,0.4); } 50%{ box-shadow:0 0 0 8px rgba(99,91,255,0); } }
        @keyframes scaleIn { from{ opacity:0; transform:scale(0.90) translateY(20px); } to{ opacity:1; transform:scale(1) translateY(0); } }
        @keyframes marqueeLine { from{ transform:translateX(0); } to{ transform:translateX(-50%); } }
        @keyframes shimmer { 0%,100%{ opacity:0.3; } 50%{ opacity:0.9; } }
        @keyframes gradShift { 0%{ background-position:0% 50%; } 50%{ background-position:100% 50%; } 100%{ background-position:0% 50%; } }
        @keyframes borderGlow { 0%,100%{ border-color: rgba(99,91,255,0.25); } 50%{ border-color: rgba(99,91,255,0.55); } }

        * { box-sizing: border-box; margin: 0; padding: 0; }

        .feat-card { transition: transform .35s cubic-bezier(.34,1.56,.64,1), border-color .3s, box-shadow .3s, background .3s; cursor: default; }
        .feat-card:hover { transform: translateY(-12px) scale(1.018); }

        .step-card { transition: transform .35s cubic-bezier(.34,1.56,.64,1), background .3s, border-color .3s, box-shadow .3s; }
        .step-card:hover { transform: translateY(-10px) scale(1.01); }

        .plan-card { transition: transform .3s cubic-bezier(.34,1.56,.64,1), box-shadow .3s, border-color .3s; }
        .plan-card:hover { transform: translateY(-10px); }

        .testi-card { transition: transform .3s, box-shadow .3s; }
        .testi-card:hover { transform: translateY(-6px); }

        .nav-lnk { transition: color .2s, background .2s; }
        .nav-lnk:hover { color: #fff !important; background: rgba(255,255,255,0.06) !important; }

        .btn-primary {
          transition: transform .18s, box-shadow .18s, background .2s;
          background: linear-gradient(135deg, #635BFF 0%, #4F46E5 100%);
          position: relative; overflow: hidden;
        }
        .btn-primary::before {
          content: '';
          position: absolute; inset: 0;
          background: linear-gradient(135deg, #7B74FF, #635BFF);
          opacity: 0; transition: opacity .2s;
        }
        .btn-primary:hover::before { opacity: 1; }
        .btn-primary:hover { transform: translateY(-2px); box-shadow: 0 16px 48px rgba(99,91,255,0.5) !important; }

        .btn-ghost { transition: border-color .2s, color .2s, background .2s; }
        .btn-ghost:hover { border-color: rgba(255,255,255,0.35) !important; color: #fff !important; background: rgba(255,255,255,0.04) !important; }

        .flink { transition: color .2s; }
        .flink:hover { color: #fff !important; }

        .stat-card { animation: borderGlow 4s ease-in-out infinite; }

        ::-webkit-scrollbar { width: 3px; }
        ::-webkit-scrollbar-track { background: #05050F; }
        ::-webkit-scrollbar-thumb { background: #635BFF; border-radius: 10px; }

        .noise-overlay {
          position: fixed; inset: 0; z-index: 1; pointer-events: none;
          background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)' opacity='0.04'/%3E%3C/svg%3E");
          background-size: 200px 200px;
          opacity: 0.35;
        }

        .gradient-text {
          background: linear-gradient(135deg, #fff 30%, #A09BFF 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
        }

        .accent-text {
          background: linear-gradient(135deg, #635BFF, #00C3A0);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
        }

        .hero-glow {
          position: absolute;
          border-radius: 50%;
          filter: blur(80px);
          pointer-events: none;
        }

        .grid-bg {
          background-image:
            linear-gradient(rgba(99,91,255,0.04) 1px, transparent 1px),
            linear-gradient(90deg, rgba(99,91,255,0.04) 1px, transparent 1px);
          background-size: 60px 60px;
        }

        .divider {
          height: 1px;
          background: linear-gradient(90deg, transparent, rgba(99,91,255,0.3), transparent);
        }

        .tag-pill {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          padding: 3px 10px;
          border-radius: 20px;
          font-size: 10px;
          font-weight: 700;
          letter-spacing: 0.06em;
          text-transform: uppercase;
        }
      `}</style>

      {/* Noise overlay for texture */}
      <div className="noise-overlay" />

      {/* Particle canvas (fixed) */}
      <ParticleCanvas />

      {/* Grid background */}
      <div className="grid-bg" style={{ position: "fixed", inset: 0, zIndex: 0, opacity: 0.6 }} />

      {/* ── Navbar ─────────────────────────────────────────────────── */}
      <nav
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          right: 0,
          zIndex: 200,
          background: scrolled ? "rgba(5,5,15,0.85)" : "transparent",
          backdropFilter: scrolled ? "blur(24px) saturate(180%)" : "none",
          borderBottom: scrolled
            ? "1px solid rgba(99,91,255,0.15)"
            : "1px solid transparent",
          transition: "all .4s ease",
        }}
      >
        <div
          style={{
            maxWidth: 1320,
            margin: "0 auto",
            padding: "0 48px",
            height: 72,
            display: "flex",
            alignItems: "center",
            gap: 40,
          }}
        >
          {/* Logo */}
          <div
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 11,
              cursor: "pointer",
              userSelect: "none",
              flexShrink: 0,
            }}
          >
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: 12,
                background: "linear-gradient(135deg, #635BFF 0%, #00C3A0 100%)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 18,
                color: "#fff",
                fontWeight: 900,
                animation: "pulseRing 3s ease-in-out infinite",
                flexShrink: 0,
              }}
            >
              ◈
            </div>
            <span
              style={{
                fontSize: 20,
                fontWeight: 800,
                color: "#fff",
                fontFamily: "'Cabinet Grotesk', 'Sora', sans-serif",
                letterSpacing: "-0.5px",
                lineHeight: 1,
              }}
            >
              Omni<span style={{ color: "#635BFF" }}>Work</span>
            </span>
          </div>

          {/* Nav links */}
          <div style={{ display: "flex", gap: 2, flex: 1, justifyContent: "center" }}>
            {[
              { label: "Features", id: "features" },
              { label: "How it works", id: "how-it-works" },
              { label: "Pricing", id: "pricing" },
            ].map((l) => (
              <button
                key={l.label}
                className="nav-lnk"
                onClick={() => scrollTo(l.id)}
                style={{
                  background: "none",
                  border: "none",
                  color: "rgba(226,226,240,0.48)",
                  fontSize: 14,
                  fontWeight: 500,
                  padding: "8px 18px",
                  borderRadius: 10,
                  cursor: "pointer",
                  fontFamily: "inherit",
                  letterSpacing: "0.01em",
                }}
              >
                {l.label}
              </button>
            ))}
          </div>

          {/* CTA buttons */}
          <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
            <button
              className="btn-ghost"
              onClick={() => navigate("/login")}
              style={{
                background: "transparent",
                color: "rgba(226,226,240,0.65)",
                border: "1px solid rgba(255,255,255,0.1)",
                padding: "9px 24px",
                borderRadius: 11,
                fontSize: 14,
                fontWeight: 500,
                cursor: "pointer",
                fontFamily: "inherit",
              }}
            >
              Sign in
            </button>
            <button
              className="btn-primary"
              onClick={() => navigate("/register")}
              style={{
                color: "#fff",
                border: "none",
                padding: "9px 24px",
                borderRadius: 11,
                fontSize: 14,
                fontWeight: 700,
                cursor: "pointer",
                fontFamily: "inherit",
                boxShadow: "0 4px 24px rgba(99,91,255,0.38)",
              }}
            >
              <span style={{ position: "relative", zIndex: 1 }}>Get started →</span>
            </button>
          </div>
        </div>
      </nav>

      {/* ── Hero ─────────────────────────────────────────────────── */}
      <section
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          position: "relative",
          zIndex: 2,
          padding: "120px 48px 80px",
        }}
      >
        {/* Glow blobs */}
        <div
          className="hero-glow"
          style={{
            width: 700,
            height: 700,
            top: "5%",
            left: "50%",
            transform: "translateX(-50%)",
            background: "radial-gradient(circle, rgba(99,91,255,0.12) 0%, transparent 65%)",
          }}
        />
        <div
          className="hero-glow"
          style={{
            width: 400,
            height: 400,
            bottom: "10%",
            left: "10%",
            background: "radial-gradient(circle, rgba(0,195,160,0.08) 0%, transparent 65%)",
            animation: "floatY 8s ease-in-out infinite",
          }}
        />
        <div
          className="hero-glow"
          style={{
            width: 300,
            height: 300,
            top: "20%",
            right: "8%",
            background: "radial-gradient(circle, rgba(249,112,102,0.07) 0%, transparent 65%)",
            animation: "floatY 10s ease-in-out infinite reverse",
          }}
        />

        <div
          style={{
            maxWidth: 920,
            width: "100%",
            textAlign: "center",
            animation: "fadeUp 1s ease both",
          }}
        >
          {/* Badge */}
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              background: "rgba(99,91,255,0.1)",
              border: "1px solid rgba(99,91,255,0.28)",
              borderRadius: 30,
              padding: "6px 18px",
              fontSize: 12,
              fontWeight: 600,
              color: "#9E99FF",
              marginBottom: 36,
              animation: "fadeIn 1s .15s both",
              letterSpacing: "0.03em",
            }}
          >
            <span
              style={{
                width: 6,
                height: 6,
                borderRadius: "50%",
                background: "#635BFF",
                display: "inline-block",
                boxShadow: "0 0 8px #635BFF",
                animation: "blink 1.8s infinite",
              }}
            />
            Jira · Concur · Slack — unified in one platform
          </div>

          {/* Headline */}
          <h1
            style={{
              fontFamily: "'Cabinet Grotesk', 'Sora', sans-serif",
              fontSize: "clamp(46px,6.8vw,84px)",
              fontWeight: 900,
              lineHeight: 1.03,
              letterSpacing: "-3.5px",
              marginBottom: 30,
              animation: "fadeUp 1s .08s both",
            }}
          >
            <span className="gradient-text">The workspace</span>
            <br />
            <span style={{ color: "rgba(226,226,240,0.55)", fontWeight: 700 }}>your team </span>
            <Typewriter
              words={["always needed", "ships faster with", "actually enjoys", "scales with", "never outgrows"]}
            />
          </h1>

          {/* Sub */}
          <p
            style={{
              fontSize: "clamp(16px,1.9vw,19px)",
              color: "rgba(226,226,240,0.48)",
              lineHeight: 1.85,
              maxWidth: 580,
              margin: "0 auto 50px",
              animation: "fadeUp 1s .16s both",
              fontWeight: 400,
            }}
          >
            OmniWork unifies project management, HR, real-time chat, expense
            tracking, and AI-powered insights — so your team stops switching
            tools and starts shipping.
          </p>

          {/* Buttons */}
          <div
            style={{
              display: "flex",
              gap: 14,
              justifyContent: "center",
              flexWrap: "wrap",
              marginBottom: 24,
              animation: "fadeUp 1s .24s both",
            }}
          >
            <button
              className="btn-primary"
              onClick={() => navigate("/register")}
              style={{
                color: "#fff",
                border: "none",
                padding: "17px 44px",
                borderRadius: 14,
                fontSize: 16,
                fontWeight: 700,
                cursor: "pointer",
                fontFamily: "inherit",
                boxShadow: "0 8px 36px rgba(99,91,255,0.45)",
                display: "flex",
                alignItems: "center",
                gap: 10,
                letterSpacing: "-0.2px",
              }}
            >
              <span style={{ position: "relative", zIndex: 1 }}>
                Start for free — no card needed <span style={{ fontSize: 18 }}>→</span>
              </span>
            </button>
            <button
              className="btn-ghost"
              onClick={() => scrollTo("features")}
              style={{
                background: "transparent",
                color: "rgba(226,226,240,0.7)",
                border: "1px solid rgba(255,255,255,0.12)",
                padding: "17px 36px",
                borderRadius: 14,
                fontSize: 16,
                fontWeight: 500,
                cursor: "pointer",
                fontFamily: "inherit",
              }}
            >
              Explore features
            </button>
          </div>

          <p
            style={{
              fontSize: 12,
              color: "rgba(226,226,240,0.22)",
              animation: "fadeIn 1s .45s both",
              letterSpacing: "0.02em",
            }}
          >
            Trusted by teams building real products · Powered by MERN + AI
          </p>

          {/* Dashboard Preview */}
          <div
            style={{
              marginTop: 72,
              borderRadius: 24,
              overflow: "hidden",
              border: "1px solid rgba(99,91,255,0.18)",
              boxShadow:
                "0 80px 140px rgba(0,0,0,0.8), 0 0 0 1px rgba(99,91,255,0.07), inset 0 1px 0 rgba(255,255,255,0.05)",
              animation: "scaleIn 1.1s .35s both",
              background: "rgba(12,12,28,0.9)",
              backdropFilter: "blur(20px)",
            }}
          >
            {/* Window chrome */}
            <div
              style={{
                background: "rgba(255,255,255,0.03)",
                borderBottom: "1px solid rgba(255,255,255,0.05)",
                padding: "13px 24px",
                display: "flex",
                alignItems: "center",
                gap: 18,
              }}
            >
              <div style={{ display: "flex", gap: 7 }}>
                {["#FF5F57", "#FFBD2E", "#28CA41"].map((c) => (
                  <span
                    key={c}
                    style={{
                      width: 11,
                      height: 11,
                      borderRadius: "50%",
                      background: c,
                      display: "inline-block",
                      opacity: 0.85,
                    }}
                  />
                ))}
              </div>
              <div
                style={{
                  flex: 1,
                  textAlign: "center",
                  fontSize: 12,
                  color: "rgba(226,226,240,0.22)",
                  fontWeight: 500,
                  letterSpacing: "0.02em",
                }}
              >
                omniwork.app/dashboard
              </div>
              <div style={{ width: 80 }} />
            </div>

            {/* Dashboard content */}
            <div style={{ display: "flex", height: 340 }}>
              {/* Sidebar */}
              <div
                style={{
                  width: 160,
                  borderRight: "1px solid rgba(255,255,255,0.04)",
                  padding: "20px 12px",
                  display: "flex",
                  flexDirection: "column",
                  gap: 2,
                  background: "rgba(0,0,0,0.2)",
                }}
              >
                <div
                  style={{
                    fontSize: 10,
                    fontWeight: 700,
                    color: "rgba(226,226,240,0.2)",
                    letterSpacing: "0.1em",
                    textTransform: "uppercase",
                    padding: "6px 10px 10px",
                  }}
                >
                  Workspace
                </div>
                {[
                  { l: "Dashboard", a: true, icon: "◈" },
                  { l: "Projects", a: false, icon: "◉" },
                  { l: "Tasks", a: false, icon: "◎" },
                  { l: "HR & Leave", a: false, icon: "◐" },
                  { l: "Chat", a: false, icon: "◑" },
                  { l: "Analytics", a: false, icon: "◆" },
                  { l: "Expenses", a: false, icon: "◇" },
                ].map((item) => (
                  <div
                    key={item.l}
                    style={{
                      fontSize: 12,
                      padding: "8px 10px",
                      borderRadius: 8,
                      fontWeight: item.a ? 600 : 400,
                      background: item.a
                        ? "rgba(99,91,255,0.18)"
                        : "transparent",
                      color: item.a
                        ? "#9E99FF"
                        : "rgba(226,226,240,0.3)",
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                      transition: "background .2s",
                    }}
                  >
                    <span style={{ fontSize: 13, opacity: item.a ? 1 : 0.6 }}>
                      {item.icon}
                    </span>
                    {item.l}
                  </div>
                ))}
              </div>

              {/* Main area */}
              <div
                style={{
                  flex: 1,
                  padding: "22px 24px",
                  display: "flex",
                  flexDirection: "column",
                  gap: 16,
                  overflowY: "hidden",
                }}
              >
                {/* Stats row */}
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(4,1fr)",
                    gap: 12,
                  }}
                >
                  {[
                    { l: "Active Projects", v: "12", c: "#635BFF", t: "↑ 3 this week" },
                    { l: "Tasks Today", v: "47", c: "#00C3A0", t: "↑ 8 added" },
                    { l: "Team Online", v: "8", c: "#FFA940", t: "● live now" },
                    { l: "AI Alerts", v: "2", c: "#F97066", t: "⚠ review" },
                  ].map((s) => (
                    <div
                      key={s.l}
                      style={{
                        background: "rgba(255,255,255,0.03)",
                        border: "1px solid rgba(255,255,255,0.06)",
                        borderRadius: 12,
                        padding: "14px 16px",
                      }}
                    >
                      <div
                        style={{
                          fontSize: 26,
                          fontWeight: 800,
                          color: s.c,
                          lineHeight: 1,
                          fontFamily: "'Cabinet Grotesk', sans-serif",
                        }}
                      >
                        {s.v}
                      </div>
                      <div
                        style={{
                          fontSize: 9,
                          color: "rgba(226,226,240,0.35)",
                          marginTop: 4,
                          fontWeight: 500,
                          letterSpacing: "0.03em",
                        }}
                      >
                        {s.l}
                      </div>
                      <div
                        style={{
                          fontSize: 9,
                          color: s.c,
                          marginTop: 5,
                          opacity: 0.8,
                        }}
                      >
                        {s.t}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Charts row */}
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "3fr 2fr",
                    gap: 12,
                    flex: 1,
                  }}
                >
                  {/* Sprint velocity bar chart */}
                  <div
                    style={{
                      background: "rgba(255,255,255,0.025)",
                      border: "1px solid rgba(255,255,255,0.05)",
                      borderRadius: 12,
                      padding: "16px 16px 12px",
                    }}
                  >
                    <div
                      style={{
                        fontSize: 10,
                        fontWeight: 600,
                        color: "rgba(226,226,240,0.35)",
                        marginBottom: 14,
                        letterSpacing: "0.05em",
                        textTransform: "uppercase",
                      }}
                    >
                      Sprint Velocity
                    </div>
                    <div
                      style={{
                        display: "flex",
                        gap: 5,
                        alignItems: "flex-end",
                        height: 90,
                      }}
                    >
                      {[52, 68, 45, 82, 60, 88, 67, 75, 91, 62].map(
                        (h, i) => (
                          <div
                            key={i}
                            style={{
                              flex: 1,
                              borderRadius: "3px 3px 0 0",
                              height: `${h}%`,
                              background:
                                i === 9
                                  ? "linear-gradient(to top, #635BFF, #9E99FF)"
                                  : i > 6
                                  ? "rgba(99,91,255,0.45)"
                                  : "rgba(99,91,255,0.18)",
                              transition: "height .3s",
                            }}
                          />
                        )
                      )}
                    </div>
                  </div>

                  {/* AI Priority Queue */}
                  <div
                    style={{
                      background: "rgba(255,255,255,0.025)",
                      border: "1px solid rgba(255,255,255,0.05)",
                      borderRadius: 12,
                      padding: 16,
                    }}
                  >
                    <div
                      style={{
                        fontSize: 10,
                        fontWeight: 600,
                        color: "rgba(226,226,240,0.35)",
                        marginBottom: 12,
                        letterSpacing: "0.05em",
                        textTransform: "uppercase",
                      }}
                    >
                      AI Priority Queue
                    </div>
                    {[
                      { t: "Fix auth bug", p: "CRITICAL", c: "#F97066" },
                      { t: "API integration", p: "HIGH", c: "#FFA940" },
                      { t: "Write tests", p: "MEDIUM", c: "#635BFF" },
                      { t: "Update docs", p: "LOW", c: "#36CFD1" },
                    ].map((item) => (
                      <div
                        key={item.t}
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          padding: "6px 0",
                          borderBottom: "1px solid rgba(255,255,255,0.04)",
                        }}
                      >
                        <span
                          style={{
                            fontSize: 10,
                            color: "rgba(226,226,240,0.55)",
                          }}
                        >
                          {item.t}
                        </span>
                        <span
                          style={{
                            fontSize: 8,
                            fontWeight: 700,
                            color: item.c,
                            border: `1px solid ${item.c}40`,
                            borderRadius: 4,
                            padding: "2px 6px",
                            background: `${item.c}12`,
                          }}
                        >
                          {item.p}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Marquee ────────────────────────────────────────────────── */}
      <div className="divider" />
      <div
        style={{
          overflow: "hidden",
          padding: "18px 0",
          background: "rgba(99,91,255,0.03)",
          position: "relative",
          zIndex: 2,
        }}
      >
        <div
          style={{
            display: "flex",
            animation: "marqueeLine 22s linear infinite",
            whiteSpace: "nowrap",
          }}
        >
          {[0, 1].map((d) => (
            <div key={d} style={{ display: "flex", gap: 52, paddingRight: 52 }}>
              {[
                "Project Management",
                "Agile Sprints",
                "HR & Payroll",
                "Real-Time Chat",
                "AI Predictions",
                "Expense Tracking",
                "Kanban Boards",
                "Analytics Dashboard",
                "Socket.io",
                "JWT Auth",
                "Kubernetes",
                "MongoDB Atlas",
              ].map((t) => (
                <span
                  key={t}
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    color: "rgba(226,226,240,0.22)",
                    letterSpacing: "0.12em",
                    textTransform: "uppercase",
                  }}
                >
                  {t}{" "}
                  <span style={{ color: "#635BFF", marginLeft: 22 }}>✦</span>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
      <div className="divider" />

      {/* ── Stats ──────────────────────────────────────────────────── */}
      <section
        style={{ padding: "90px 48px", position: "relative", zIndex: 2 }}
        ref={statsRef}
      >
        <div
          style={{
            maxWidth: 1100,
            margin: "0 auto",
            display: "grid",
            gridTemplateColumns: "repeat(4,1fr)",
            gap: 20,
          }}
        >
          {STATS.map((s, i) => (
            <div
              key={s.label}
              className="stat-card"
              style={{
                textAlign: "center",
                padding: "36px 28px",
                background: "rgba(255,255,255,0.02)",
                border: "1px solid rgba(99,91,255,0.18)",
                borderRadius: 20,
                animation: statsInView
                  ? `fadeUp .6s ${i * 0.1}s both`
                  : "none",
                opacity: statsInView ? 1 : 0,
                position: "relative",
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  background:
                    "radial-gradient(ellipse at top, rgba(99,91,255,0.05), transparent 70%)",
                  pointerEvents: "none",
                }}
              />
              <div
                style={{
                  fontSize: "clamp(44px,4.2vw,60px)",
                  fontWeight: 900,
                  lineHeight: 1,
                  fontFamily: "'Cabinet Grotesk', 'Sora', sans-serif",
                  marginBottom: 10,
                  background: "linear-gradient(135deg, #635BFF, #00C3A0)",
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                  backgroundClip: "text",
                  position: "relative",
                }}
              >
                <Counter end={s.end} suffix={s.suffix} start={statsInView} />
              </div>
              <div
                style={{
                  fontSize: 13,
                  color: "rgba(226,226,240,0.4)",
                  lineHeight: 1.55,
                  fontWeight: 400,
                  position: "relative",
                }}
              >
                {s.label}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── Features ───────────────────────────────────────────────── */}
      <section
        id="features"
        style={{ padding: "100px 48px", position: "relative", zIndex: 2 }}
        ref={featRef}
      >
        <div style={{ maxWidth: 1320, margin: "0 auto" }}>
          <div style={{ textAlign: "center", marginBottom: 72 }}>
            <span
              style={{
                fontSize: 11,
                fontWeight: 700,
                letterSpacing: "0.16em",
                textTransform: "uppercase",
                color: "#635BFF",
                display: "block",
                marginBottom: 16,
              }}
            >
              Platform Features
            </span>
            <h2
              style={{
                fontFamily: "'Cabinet Grotesk', 'Sora', sans-serif",
                fontSize: "clamp(32px,4vw,54px)",
                fontWeight: 900,
                letterSpacing: "-2.5px",
                color: "#fff",
                marginBottom: 18,
                lineHeight: 1.08,
              }}
            >
              Everything your team needs,
              <br />
              <span className="accent-text">nothing it doesn't</span>
            </h2>
            <p
              style={{
                fontSize: 16,
                color: "rgba(226,226,240,0.42)",
                maxWidth: 480,
                margin: "0 auto",
                lineHeight: 1.85,
              }}
            >
              One platform that replaces Jira, Concur, Slack, and Confluence
              for teams that move fast.
            </p>
          </div>

          {/* Feature grid — seamless borders */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(3,1fr)",
              border: "1px solid rgba(255,255,255,0.06)",
              borderRadius: 28,
              overflow: "hidden",
              background: "rgba(255,255,255,0.01)",
            }}
          >
            {FEATURES.map((f, i) => (
              <div
                key={f.title}
                className="feat-card"
                onMouseEnter={() => setHoveredFeat(i)}
                onMouseLeave={() => setHoveredFeat(null)}
                style={{
                  padding: "48px 44px",
                  background:
                    hoveredFeat === i
                      ? `rgba(${f.rgb},0.06)`
                      : "transparent",
                  borderRight:
                    i % 3 !== 2
                      ? "1px solid rgba(255,255,255,0.06)"
                      : "none",
                  borderBottom:
                    i < 3 ? "1px solid rgba(255,255,255,0.06)" : "none",
                  boxShadow:
                    hoveredFeat === i
                      ? `inset 0 0 80px rgba(${f.rgb},0.05)`
                      : "none",
                  animation: featInView
                    ? `fadeUp .65s ${i * 0.08}s both`
                    : "none",
                  opacity: featInView ? 1 : 0,
                  position: "relative",
                  overflow: "hidden",
                }}
              >
                {/* Top accent line */}
                {hoveredFeat === i && (
                  <div
                    style={{
                      position: "absolute",
                      top: 0,
                      left: 0,
                      right: 0,
                      height: 2,
                      background: `linear-gradient(90deg, transparent, rgba(${f.rgb},0.8), transparent)`,
                      borderRadius: "0 0 2px 2px",
                    }}
                  />
                )}

                {/* Tag */}
                <div
                  className="tag-pill"
                  style={{
                    background: `rgba(${f.rgb},0.1)`,
                    border: `1px solid rgba(${f.rgb},0.2)`,
                    color: f.color,
                    marginBottom: 24,
                  }}
                >
                  <span style={{ fontSize: 11 }}>{f.icon}</span>
                  {f.tag}
                </div>

                {/* Icon */}
                <div
                  style={{
                    width: 56,
                    height: 56,
                    borderRadius: 16,
                    background: `rgba(${f.rgb},0.12)`,
                    border: `1px solid rgba(${f.rgb},0.22)`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 26,
                    color: f.color,
                    marginBottom: 24,
                    transition:
                      "transform .35s cubic-bezier(.34,1.56,.64,1), box-shadow .3s",
                    transform:
                      hoveredFeat === i
                        ? "scale(1.14) rotate(10deg)"
                        : "scale(1)",
                    boxShadow:
                      hoveredFeat === i
                        ? `0 0 32px rgba(${f.rgb},0.4)`
                        : "none",
                  }}
                >
                  {f.icon}
                </div>

                <h3
                  style={{
                    fontSize: 18,
                    fontWeight: 700,
                    color: hoveredFeat === i ? f.color : "#fff",
                    marginBottom: 12,
                    transition: "color .3s",
                    letterSpacing: "-0.4px",
                    lineHeight: 1.3,
                  }}
                >
                  {f.title}
                </h3>
                <p
                  style={{
                    fontSize: 14,
                    color: "rgba(226,226,240,0.46)",
                    lineHeight: 1.8,
                  }}
                >
                  {f.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── How it Works ───────────────────────────────────────────── */}
      <section
        id="how-it-works"
        style={{
          padding: "100px 48px",
          position: "relative",
          zIndex: 2,
          background: "rgba(99,91,255,0.025)",
        }}
        ref={stepsRef}
      >
        {/* Decorative rings */}
        <div
          style={{
            position: "absolute",
            right: "3%",
            top: "6%",
            width: 320,
            height: 320,
            border: "1px solid rgba(99,91,255,0.06)",
            borderRadius: "50%",
            animation: "spinSlow 35s linear infinite",
            pointerEvents: "none",
          }}
        >
          <div
            style={{
              position: "absolute",
              top: "6%",
              left: "50%",
              width: 8,
              height: 8,
              borderRadius: "50%",
              background: "#635BFF",
              transform: "translateX(-50%)",
              boxShadow: "0 0 14px #635BFF",
            }}
          />
        </div>
        <div
          style={{
            position: "absolute",
            right: "3%",
            top: "6%",
            width: 240,
            height: 240,
            margin: "40px",
            border: "1px solid rgba(99,91,255,0.04)",
            borderRadius: "50%",
            animation: "spinSlowR 25s linear infinite",
            pointerEvents: "none",
          }}
        >
          <div
            style={{
              position: "absolute",
              bottom: "8%",
              left: "50%",
              width: 6,
              height: 6,
              borderRadius: "50%",
              background: "#00C3A0",
              transform: "translateX(-50%)",
              boxShadow: "0 0 10px #00C3A0",
            }}
          />
        </div>

        <div style={{ maxWidth: 1320, margin: "0 auto" }}>
          <div style={{ textAlign: "center", marginBottom: 72 }}>
            <span
              style={{
                fontSize: 11,
                fontWeight: 700,
                letterSpacing: "0.16em",
                textTransform: "uppercase",
                color: "#635BFF",
                display: "block",
                marginBottom: 16,
              }}
            >
              How it works
            </span>
            <h2
              style={{
                fontFamily: "'Cabinet Grotesk', 'Sora', sans-serif",
                fontSize: "clamp(32px,4vw,54px)",
                fontWeight: 900,
                letterSpacing: "-2.5px",
                color: "#fff",
                lineHeight: 1.08,
              }}
            >
              Up and running
              <br />
              <span className="gradient-text">in minutes, not days</span>
            </h2>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(4,1fr)",
              gap: 18,
            }}
          >
            {STEPS.map((s, i) => (
              <div
                key={s.num}
                className="step-card"
                onMouseEnter={() => setHoveredStep(i)}
                onMouseLeave={() => setHoveredStep(null)}
                style={{
                  padding: "44px 32px 40px",
                  background:
                    hoveredStep === i
                      ? `${s.color}0A`
                      : "rgba(255,255,255,0.02)",
                  border: `1px solid ${
                    hoveredStep === i
                      ? `${s.color}35`
                      : "rgba(255,255,255,0.06)"
                  }`,
                  borderRadius: 24,
                  boxShadow:
                    hoveredStep === i
                      ? `0 28px 80px ${s.color}1A`
                      : "none",
                  animation: stepsInView
                    ? `fadeUp .65s ${i * 0.1}s both`
                    : "none",
                  opacity: stepsInView ? 1 : 0,
                  position: "relative",
                  overflow: "hidden",
                }}
              >
                {/* Top accent */}
                {hoveredStep === i && (
                  <div
                    style={{
                      position: "absolute",
                      top: 0,
                      left: 0,
                      right: 0,
                      height: 2,
                      background: `linear-gradient(90deg, transparent, ${s.color}, transparent)`,
                    }}
                  />
                )}

                {/* Step number watermark */}
                <div
                  style={{
                    position: "absolute",
                    right: 16,
                    top: 10,
                    fontSize: 80,
                    fontWeight: 900,
                    color: `${s.color}08`,
                    fontFamily: "'Cabinet Grotesk', sans-serif",
                    lineHeight: 1,
                    pointerEvents: "none",
                    userSelect: "none",
                    transition: "transform .35s",
                    transform:
                      hoveredStep === i ? "scale(1.1)" : "scale(1)",
                  }}
                >
                  {s.num}
                </div>

                {/* Step number badge */}
                <div
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    width: 32,
                    height: 32,
                    borderRadius: 10,
                    background: `${s.color}15`,
                    border: `1px solid ${s.color}30`,
                    fontSize: 12,
                    fontWeight: 800,
                    color: s.color,
                    marginBottom: 20,
                    fontFamily: "'Cabinet Grotesk', sans-serif",
                    letterSpacing: "-0.5px",
                  }}
                >
                  {s.num}
                </div>

                <h3
                  style={{
                    fontSize: 17,
                    fontWeight: 700,
                    color: hoveredStep === i ? s.color : "#fff",
                    marginBottom: 12,
                    transition: "color .3s",
                    letterSpacing: "-0.4px",
                    lineHeight: 1.3,
                  }}
                >
                  {s.title}
                </h3>
                <p
                  style={{
                    fontSize: 13.5,
                    color: "rgba(226,226,240,0.45)",
                    lineHeight: 1.8,
                  }}
                >
                  {s.desc}
                </p>

                {i < STEPS.length - 1 && (
                  <div
                    style={{
                      position: "absolute",
                      right: -12,
                      top: "45%",
                      zIndex: 2,
                      fontSize: 16,
                      color: "rgba(99,91,255,0.25)",
                      animation: "shimmer 2.5s infinite",
                    }}
                  >
                    →
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Testimonials ───────────────────────────────────────────── */}
      <section
        style={{ padding: "100px 48px", position: "relative", zIndex: 2 }}
        ref={testimonialsRef}
      >
        <div style={{ maxWidth: 1100, margin: "0 auto" }}>
          <div style={{ textAlign: "center", marginBottom: 64 }}>
            <span
              style={{
                fontSize: 11,
                fontWeight: 700,
                letterSpacing: "0.16em",
                textTransform: "uppercase",
                color: "#635BFF",
                display: "block",
                marginBottom: 16,
              }}
            >
              What teams say
            </span>
            <h2
              style={{
                fontFamily: "'Cabinet Grotesk', 'Sora', sans-serif",
                fontSize: "clamp(30px,3.8vw,50px)",
                fontWeight: 900,
                letterSpacing: "-2px",
                color: "#fff",
                lineHeight: 1.1,
              }}
            >
              Loved by teams
              <br />
              <span className="accent-text">building real things</span>
            </h2>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(3,1fr)",
              gap: 20,
            }}
          >
            {TESTIMONIALS.map((t, i) => (
              <div
                key={t.name}
                className="testi-card"
                style={{
                  padding: "36px 32px",
                  background: "rgba(255,255,255,0.025)",
                  border: "1px solid rgba(255,255,255,0.07)",
                  borderRadius: 22,
                  animation: testimonialsInView
                    ? `fadeUp .65s ${i * 0.1}s both`
                    : "none",
                  opacity: testimonialsInView ? 1 : 0,
                  position: "relative",
                  overflow: "hidden",
                }}
              >
                {/* Quote mark */}
                <div
                  style={{
                    fontSize: 64,
                    lineHeight: 1,
                    color: `${t.color}20`,
                    fontFamily: "Georgia, serif",
                    fontWeight: 900,
                    marginBottom: -16,
                    marginTop: -8,
                  }}
                >
                  "
                </div>

                <p
                  style={{
                    fontSize: 15,
                    color: "rgba(226,226,240,0.7)",
                    lineHeight: 1.8,
                    marginBottom: 28,
                    fontWeight: 400,
                  }}
                >
                  {t.text}
                </p>

                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <div
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 12,
                      background: `${t.color}20`,
                      border: `1px solid ${t.color}35`,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: 12,
                      fontWeight: 800,
                      color: t.color,
                      letterSpacing: "-0.5px",
                    }}
                  >
                    {t.avatar}
                  </div>
                  <div>
                    <div
                      style={{
                        fontSize: 14,
                        fontWeight: 700,
                        color: "#fff",
                        lineHeight: 1.2,
                        letterSpacing: "-0.3px",
                      }}
                    >
                      {t.name}
                    </div>
                    <div
                      style={{
                        fontSize: 12,
                        color: "rgba(226,226,240,0.35)",
                        marginTop: 2,
                      }}
                    >
                      {t.role}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Pricing ────────────────────────────────────────────────── */}
      <section
        id="pricing"
        style={{
          padding: "100px 48px",
          position: "relative",
          zIndex: 2,
          background: "rgba(99,91,255,0.02)",
        }}
      >
        <div style={{ maxWidth: 1100, margin: "0 auto" }}>
          <div style={{ textAlign: "center", marginBottom: 72 }}>
            <span
              style={{
                fontSize: 11,
                fontWeight: 700,
                letterSpacing: "0.16em",
                textTransform: "uppercase",
                color: "#635BFF",
                display: "block",
                marginBottom: 16,
              }}
            >
              Pricing
            </span>
            <h2
              style={{
                fontFamily: "'Cabinet Grotesk', 'Sora', sans-serif",
                fontSize: "clamp(32px,4vw,54px)",
                fontWeight: 900,
                letterSpacing: "-2.5px",
                color: "#fff",
                marginBottom: 18,
                lineHeight: 1.08,
              }}
            >
              Simple, transparent pricing
            </h2>
            <p
              style={{
                fontSize: 16,
                color: "rgba(226,226,240,0.42)",
                lineHeight: 1.8,
              }}
            >
              All plans include a 14-day free trial. No credit card required.
            </p>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(3,1fr)",
              gap: 20,
              alignItems: "stretch",
            }}
          >
            {PLANS.map((p, i) => (
              <div
                key={p.name}
                className="plan-card"
                onMouseEnter={() => setHoveredPlan(i)}
                onMouseLeave={() => setHoveredPlan(null)}
                style={{
                  padding: "40px 34px 36px",
                  background: p.highlight
                    ? "rgba(99,91,255,0.07)"
                    : "rgba(255,255,255,0.02)",
                  border: p.highlight
                    ? "1.5px solid rgba(99,91,255,0.4)"
                    : "1px solid rgba(255,255,255,0.07)",
                  borderRadius: 26,
                  position: "relative",
                  boxShadow: p.highlight
                    ? "0 0 80px rgba(99,91,255,0.12)"
                    : hoveredPlan === i
                    ? "0 30px 80px rgba(0,0,0,0.4)"
                    : "none",
                  display: "flex",
                  flexDirection: "column",
                  transition: "transform .3s cubic-bezier(.34,1.56,.64,1), box-shadow .3s, border-color .3s",
                }}
              >
                {/* Popular badge */}
                {p.highlight && (
                  <div
                    style={{
                      position: "absolute",
                      top: -14,
                      left: "50%",
                      transform: "translateX(-50%)",
                      background:
                        "linear-gradient(135deg, #635BFF, #4F46E5)",
                      color: "#fff",
                      fontSize: 11,
                      fontWeight: 700,
                      padding: "5px 20px",
                      borderRadius: 20,
                      whiteSpace: "nowrap",
                      letterSpacing: "0.06em",
                      boxShadow: "0 6px 24px rgba(99,91,255,0.5)",
                    }}
                  >
                    ⭐ Most popular
                  </div>
                )}

                {/* Plan header */}
                <div style={{ marginBottom: 28 }}>
                  <div
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      color: "rgba(226,226,240,0.35)",
                      textTransform: "uppercase",
                      letterSpacing: "0.12em",
                      marginBottom: 8,
                    }}
                  >
                    {p.name}
                  </div>
                  <div
                    style={{
                      fontFamily: "'Cabinet Grotesk', 'Sora', sans-serif",
                      fontSize: 48,
                      fontWeight: 900,
                      color: "#fff",
                      letterSpacing: "-2.5px",
                      lineHeight: 1,
                      marginBottom: 8,
                    }}
                  >
                    {p.price}
                    <span
                      style={{
                        fontSize: 15,
                        fontWeight: 400,
                        color: "rgba(226,226,240,0.35)",
                        letterSpacing: 0,
                        fontFamily: "'Sora', sans-serif",
                      }}
                    >
                      {p.period}
                    </span>
                  </div>
                  <p
                    style={{
                      fontSize: 13,
                      color: "rgba(226,226,240,0.4)",
                      lineHeight: 1.5,
                    }}
                  >
                    {p.desc}
                  </p>
                </div>

                {/* Divider */}
                <div className="divider" style={{ marginBottom: 24 }} />

                {/* Features */}
                <ul
                  style={{
                    listStyle: "none",
                    marginBottom: 32,
                    display: "flex",
                    flexDirection: "column",
                    gap: 13,
                    flex: 1,
                  }}
                >
                  {p.features.map((f) => (
                    <li
                      key={f}
                      style={{
                        fontSize: 14,
                        color: "rgba(226,226,240,0.6)",
                        display: "flex",
                        alignItems: "center",
                        gap: 10,
                      }}
                    >
                      <span
                        style={{
                          color: "#00C3A0",
                          fontWeight: 800,
                          fontSize: 15,
                          flexShrink: 0,
                        }}
                      >
                        ✓
                      </span>
                      {f}
                    </li>
                  ))}
                </ul>

                {/* CTA */}
                <button
                  className={p.highlight ? "btn-primary" : "btn-ghost"}
                  onClick={() => navigate("/register")}
                  style={
                    p.highlight
                      ? {
                          color: "#fff",
                          border: "none",
                          padding: "15px 0",
                          borderRadius: 12,
                          fontSize: 15,
                          fontWeight: 700,
                          cursor: "pointer",
                          width: "100%",
                          fontFamily: "inherit",
                          boxShadow: "0 6px 28px rgba(99,91,255,0.4)",
                          letterSpacing: "-0.2px",
                        }
                      : {
                          background: "transparent",
                          color: "rgba(226,226,240,0.6)",
                          border: "1px solid rgba(255,255,255,0.1)",
                          padding: "15px 0",
                          borderRadius: 12,
                          fontSize: 15,
                          fontWeight: 500,
                          cursor: "pointer",
                          width: "100%",
                          fontFamily: "inherit",
                        }
                  }
                >
                  <span style={{ position: "relative", zIndex: 1 }}>
                    {p.cta}
                  </span>
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ────────────────────────────────────────────────────── */}
      <section
        style={{
          padding: "120px 48px",
          position: "relative",
          zIndex: 2,
          textAlign: "center",
          overflow: "hidden",
        }}
      >
        {/* Glow blobs */}
        <div
          className="hero-glow"
          style={{
            width: 500,
            height: 500,
            top: "10%",
            left: "20%",
            background:
              "radial-gradient(circle, rgba(99,91,255,0.12), transparent 70%)",
            animation: "floatY 7s ease-in-out infinite",
          }}
        />
        <div
          className="hero-glow"
          style={{
            width: 380,
            height: 380,
            bottom: "5%",
            right: "15%",
            background:
              "radial-gradient(circle, rgba(0,195,160,0.1), transparent 70%)",
            animation: "floatY 9s ease-in-out infinite reverse",
          }}
        />

        {/* CTA card */}
        <div
          style={{
            maxWidth: 760,
            margin: "0 auto",
            position: "relative",
            zIndex: 1,
            background: "rgba(255,255,255,0.02)",
            border: "1px solid rgba(99,91,255,0.2)",
            borderRadius: 32,
            padding: "72px 80px",
            backdropFilter: "blur(20px)",
            boxShadow:
              "0 0 0 1px rgba(99,91,255,0.06), 0 60px 120px rgba(0,0,0,0.5)",
          }}
        >
          {/* Decorative top line */}
          <div
            style={{
              position: "absolute",
              top: 0,
              left: "20%",
              right: "20%",
              height: 2,
              background:
                "linear-gradient(90deg, transparent, #635BFF, transparent)",
              borderRadius: "0 0 2px 2px",
            }}
          />

          <span
            style={{
              fontSize: 11,
              fontWeight: 700,
              letterSpacing: "0.16em",
              textTransform: "uppercase",
              color: "#635BFF",
              display: "block",
              marginBottom: 20,
            }}
          >
            Get started today
          </span>
          <h2
            style={{
              fontFamily: "'Cabinet Grotesk', 'Sora', sans-serif",
              fontSize: "clamp(36px,5vw,62px)",
              fontWeight: 900,
              letterSpacing: "-3px",
              color: "#fff",
              marginBottom: 20,
              lineHeight: 1.05,
            }}
          >
            Ready to unify
            <br />
            <span className="gradient-text">your entire team?</span>
          </h2>
          <p
            style={{
              fontSize: 17,
              color: "rgba(226,226,240,0.45)",
              marginBottom: 50,
              lineHeight: 1.85,
              maxWidth: 480,
              margin: "0 auto 50px",
            }}
          >
            Join teams already using OmniWork to move faster, smarter, and
            with far less chaos.
          </p>

          <div
            style={{
              display: "flex",
              gap: 14,
              justifyContent: "center",
              flexWrap: "wrap",
            }}
          >
            <button
              className="btn-primary"
              onClick={() => navigate("/register")}
              style={{
                color: "#fff",
                border: "none",
                padding: "18px 52px",
                borderRadius: 14,
                fontSize: 17,
                fontWeight: 700,
                cursor: "pointer",
                fontFamily: "inherit",
                boxShadow: "0 10px 44px rgba(99,91,255,0.48)",
                display: "flex",
                alignItems: "center",
                gap: 12,
                letterSpacing: "-0.3px",
              }}
            >
              <span style={{ position: "relative", zIndex: 1 }}>
                Create free account →
              </span>
            </button>
            <button
              className="btn-ghost"
              onClick={() => navigate("/login")}
              style={{
                background: "transparent",
                color: "rgba(226,226,240,0.65)",
                border: "1px solid rgba(255,255,255,0.12)",
                padding: "18px 44px",
                borderRadius: 14,
                fontSize: 17,
                fontWeight: 500,
                cursor: "pointer",
                fontFamily: "inherit",
              }}
            >
              Sign in instead
            </button>
          </div>

          <p
            style={{
              fontSize: 12,
              color: "rgba(226,226,240,0.2)",
              marginTop: 28,
              letterSpacing: "0.02em",
            }}
          >
            No credit card · Free 14-day trial · Cancel anytime
          </p>
        </div>
      </section>

      {/* ── Footer ─────────────────────────────────────────────────── */}
      <footer
        style={{
          borderTop: "1px solid rgba(255,255,255,0.05)",
          padding: "72px 48px 36px",
          position: "relative",
          zIndex: 2,
          background: "rgba(0,0,0,0.5)",
        }}
      >
        <div style={{ maxWidth: 1320, margin: "0 auto" }}>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "2.4fr 1fr 1fr 1fr",
              gap: 60,
              marginBottom: 60,
            }}
          >
            {/* Brand col */}
            <div>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 11,
                  marginBottom: 20,
                }}
              >
                <div
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 11,
                    background:
                      "linear-gradient(135deg, #635BFF, #00C3A0)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 18,
                    color: "#fff",
                  }}
                >
                  ◈
                </div>
                <span
                  style={{
                    fontSize: 20,
                    fontWeight: 800,
                    color: "#fff",
                    fontFamily: "'Cabinet Grotesk', 'Sora', sans-serif",
                    letterSpacing: "-0.5px",
                  }}
                >
                  Omni<span style={{ color: "#635BFF" }}>Work</span>
                </span>
              </div>
              <p
                style={{
                  fontSize: 13.5,
                  color: "rgba(226,226,240,0.32)",
                  lineHeight: 1.85,
                  maxWidth: 280,
                  marginBottom: 24,
                }}
              >
                The unified ERP & project management platform for modern teams.
                Built on MERN + AI.
              </p>
              <div style={{ display: "flex", gap: 7, flexWrap: "wrap" }}>
                {[
                  "Razorpay",
                  "Cloudinary",
                  "MongoDB",
                  "Socket.io",
                  "Docker",
                  "Kubernetes",
                ].map((t) => (
                  <span
                    key={t}
                    style={{
                      fontSize: 10,
                      fontWeight: 600,
                      padding: "4px 10px",
                      borderRadius: 20,
                      background: "rgba(255,255,255,0.03)",
                      border: "1px solid rgba(255,255,255,0.07)",
                      color: "rgba(226,226,240,0.3)",
                      letterSpacing: "0.04em",
                    }}
                  >
                    {t}
                  </span>
                ))}
              </div>
            </div>

            {[
              { head: "Product", links: ["Features", "Pricing", "Changelog", "Roadmap"] },
              { head: "Company", links: ["About", "Blog", "Careers", "Press"] },
              { head: "Legal", links: ["Privacy", "Terms", "Security", "Cookies"] },
            ].map((col) => (
              <div key={col.head}>
                <div
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    color: "rgba(226,226,240,0.4)",
                    textTransform: "uppercase",
                    letterSpacing: "0.12em",
                    marginBottom: 22,
                  }}
                >
                  {col.head}
                </div>
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: 14,
                  }}
                >
                  {col.links.map((l) => (
                    <span
                      key={l}
                      className="flink"
                      style={{
                        fontSize: 14,
                        color: "rgba(226,226,240,0.32)",
                        cursor: "pointer",
                        transition: "color .2s",
                        letterSpacing: "0.01em",
                      }}
                    >
                      {l}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* Bottom bar */}
          <div className="divider" style={{ marginBottom: 24 }} />
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 12,
            }}
          >
            <span
              style={{
                fontSize: 12,
                color: "rgba(226,226,240,0.18)",
                letterSpacing: "0.01em",
              }}
            >
              © 2025 OmniWork. All rights reserved. Built with ♥ on MERN.
            </span>
            <div style={{ display: "flex", gap: 28 }}>
              {["Privacy", "Terms", "Contact"].map((l) => (
                <span
                  key={l}
                  className="flink"
                  style={{
                    fontSize: 12,
                    color: "rgba(226,226,240,0.2)",
                    cursor: "pointer",
                    transition: "color .2s",
                  }}
                >
                  {l}
                </span>
              ))}
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
