import { useEffect, useRef, type RefObject } from "react";
import { makeOrbs, step, type Orb, type Point } from "../lib/orbPhysics";
import { useTheme } from "../theme/ThemeContext";

// The front page's one showpiece (F30): frosted glass orbs that move away from the cursor or a
// finger and spring back. One <canvas>, no libraries. It is decoration only: aria-hidden, no
// focus, no pointer events of its own (the hero listens instead, so buttons stay clickable).
// Reduced motion: one still frame (F28). If anything here fails, the CSS gradient remains (F34).

type RGB = [number, number, number];
interface Palette {
  body: RGB;
  accent: RGB;
  highlight: string;
  rim: string;
  shadow: string;
  bodyAlpha: [number, number];
}

/** Any CSS colour (including oklch) -> sRGB bytes, via a 1x1 canvas. */
function toRgb(css: string, fallback: RGB): RGB {
  try {
    const c = document.createElement("canvas");
    c.width = c.height = 1;
    const ctx = c.getContext("2d", { willReadFrequently: true });
    if (!ctx) return fallback;
    ctx.fillStyle = `rgb(${fallback.join(",")})`;
    ctx.fillStyle = css;
    ctx.fillRect(0, 0, 1, 1);
    const d = ctx.getImageData(0, 0, 1, 1).data;
    return [d[0], d[1], d[2]];
  } catch {
    return fallback;
  }
}

function readPalette(dark: boolean): Palette {
  const cs = getComputedStyle(document.documentElement);
  const navy = toRgb(cs.getPropertyValue("--c-navy").trim(), [20, 35, 61]);
  const oxblood = toRgb(cs.getPropertyValue("--c-oxblood").trim(), [122, 34, 48]);
  return dark
    ? {
        body: navy, // the dark theme's navy is light, so orbs read as lighter surfaces (F5)
        accent: oxblood,
        highlight: "rgba(255,255,255,0.42)",
        rim: "rgba(255,255,255,0.26)",
        shadow: "rgba(0,0,0,0.45)",
        bodyAlpha: [0.16, 0.34],
      }
    : {
        body: navy,
        accent: oxblood,
        highlight: "rgba(255,255,255,0.9)",
        rim: "rgba(255,255,255,0.75)",
        shadow: `rgba(${navy.join(",")},0.18)`, // tinted, not grey (F4)
        bodyAlpha: [0.1, 0.32], // a clearer navy tint, so the orbs read as glass, not grey
      };
}

const rgba = (c: RGB, a: number) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

function draw(ctx: CanvasRenderingContext2D, orbs: Orb[], p: Palette, w: number, h: number) {
  ctx.clearRect(0, 0, w, h);
  for (const o of orbs) {
    const base = o.accent ? p.accent : p.body;
    const [a0, a1] = o.accent ? [p.bodyAlpha[0] + 0.25, p.bodyAlpha[1] + 0.35] : p.bodyAlpha;
    ctx.save();
    ctx.shadowColor = p.shadow;
    ctx.shadowBlur = o.r * 0.6;
    ctx.shadowOffsetY = o.r * 0.18;
    const g = ctx.createRadialGradient(o.x - o.r * 0.35, o.y - o.r * 0.4, o.r * 0.05, o.x, o.y, o.r);
    g.addColorStop(0, p.highlight);
    g.addColorStop(0.28, rgba(base, a0));
    g.addColorStop(0.75, rgba(base, (a0 + a1) / 2));
    g.addColorStop(1, rgba(base, a1));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // 1 px semi-transparent rim (F6)
    ctx.strokeStyle = p.rim;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(o.x, o.y, o.r - 0.5, 0, Math.PI * 2);
    ctx.stroke();
  }
}

export function OrbField({ host }: { host: RefObject<HTMLElement | null> }) {
  const { theme } = useTheme();
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    const hostEl = host.current;
    const ctx = canvas?.getContext("2d");
    if (!wrap || !canvas || !ctx) return;

    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    const palette = readPalette(theme === "dark");
    let w = 0;
    let h = 0;
    let orbs: Orb[] = [];
    let pointer: Point | null = null;
    let frame = 0;
    let last = 0;
    let onScreen = true;
    let running = false;

    const resize = () => {
      const rect = wrap.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = Math.max(1, Math.round(rect.width));
      h = Math.max(1, Math.round(rect.height));
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      orbs = makeOrbs(w, h);
      draw(ctx, orbs, palette, w, h);
    };

    const tick = (now: number) => {
      const dt = last ? now - last : 16.7;
      last = now;
      step(orbs, pointer, dt, now);
      draw(ctx, orbs, palette, w, h);
      frame = requestAnimationFrame(tick);
    };

    const start = () => {
      if (reduce || running || !onScreen || document.visibilityState !== "visible") return;
      running = true;
      last = 0;
      frame = requestAnimationFrame(tick);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(frame);
    };
    const sync = () => (onScreen && document.visibilityState === "visible" ? start() : stop());

    const ro = new ResizeObserver(resize);
    ro.observe(wrap);
    resize();
    if (reduce) {
      return () => ro.disconnect(); // still frame only, no loop, no pointer reaction
    }

    const io = new IntersectionObserver((entries) => {
      onScreen = entries.some((e) => e.isIntersecting);
      sync();
    });
    io.observe(wrap);
    document.addEventListener("visibilitychange", sync);

    // Mouse and pen: the whole hero listens; positions are taken relative to the canvas.
    const toLocal = (clientX: number, clientY: number): Point => {
      const r = canvas.getBoundingClientRect();
      return { x: clientX - r.left, y: clientY - r.top };
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      pointer = toLocal(e.clientX, e.clientY);
    };
    const onLeave = () => {
      pointer = null;
    };
    // Touch: only drags that start on the orb area count; the page still scrolls (touch-action: pan-y).
    let touching = false;
    const onTouchStart = (e: TouchEvent) => {
      touching = true;
      const t = e.touches[0];
      if (t) pointer = toLocal(t.clientX, t.clientY);
    };
    const onTouchMove = (e: TouchEvent) => {
      if (!touching) return;
      const t = e.touches[0];
      if (t) pointer = toLocal(t.clientX, t.clientY);
    };
    const onTouchEnd = () => {
      touching = false;
      pointer = null;
    };

    const target = hostEl ?? wrap;
    target.addEventListener("pointermove", onMove, { passive: true });
    target.addEventListener("pointerleave", onLeave, { passive: true });
    wrap.addEventListener("touchstart", onTouchStart, { passive: true });
    wrap.addEventListener("touchmove", onTouchMove, { passive: true });
    wrap.addEventListener("touchend", onTouchEnd, { passive: true });
    wrap.addEventListener("touchcancel", onTouchEnd, { passive: true });

    return () => {
      stop();
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", sync);
      target.removeEventListener("pointermove", onMove);
      target.removeEventListener("pointerleave", onLeave);
      wrap.removeEventListener("touchstart", onTouchStart);
      wrap.removeEventListener("touchmove", onTouchMove);
      wrap.removeEventListener("touchend", onTouchEnd);
      wrap.removeEventListener("touchcancel", onTouchEnd);
    };
  }, [theme, host]);

  return (
    <div className="orbs" ref={wrapRef} aria-hidden="true">
      <canvas className="orbs__canvas" ref={canvasRef} tabIndex={-1} />
    </div>
  );
}
