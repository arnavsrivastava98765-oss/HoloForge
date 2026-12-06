import { useEffect, useRef, useState } from "react";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "motion/react";
import type { InteractionMode, SculptTool } from "../../types";

interface StudioCursorProps {
  activeTool: SculptTool;
  brushRadius: number;
  interactionMode: InteractionMode;
  introActive: boolean;
}

type CursorZone = "default" | "interactive" | "viewport" | "intro";
type PressMode = "none" | "sculpt" | "orbit";

interface Ripple {
  id: number;
  x: number;
  y: number;
  accent: string;
}

const DESKTOP_FINE_QUERY = "(any-hover: hover) and (any-pointer: fine)";
const MAX_RIPPLES = 4;

export function StudioCursor({
  activeTool,
  brushRadius,
  interactionMode,
  introActive,
}: StudioCursorProps) {
  const prefersReduced = Boolean(useReducedMotion());
  const [finePointer, setFinePointer] = useState(false);
  const [visible, setVisible] = useState(false);
  const [zone, setZone] = useState<CursorZone>("default");
  const [pressMode, setPressMode] = useState<PressMode>("none");
  const [ripples, setRipples] = useState<Ripple[]>([]);

  const enabled = finePointer && !prefersReduced && interactionMode === "mouse";

  const dotX = useMotionValue(-100);
  const dotY = useMotionValue(-100);

  const ringX = useSpring(dotX, { stiffness: 460, damping: 34, mass: 0.42 });
  const ringY = useSpring(dotY, { stiffness: 460, damping: 34, mass: 0.42 });
  const ringScale = useSpring(1, { stiffness: 480, damping: 32 });
  const ringRotate = useSpring(0, { stiffness: 320, damping: 28 });

  const coordRef = useRef<HTMLSpanElement | null>(null);
  const lastPosRef = useRef({ x: 0, y: 0, t: performance.now() });
  const zoneRef = useRef<CursorZone>("default");
  const pressRef = useRef<PressMode>("none");
  const rippleIdRef = useRef(0);
  const toolRef = useRef(activeTool);
  const radiusRef = useRef(brushRadius);
  const introRef = useRef(introActive);

  toolRef.current = activeTool;
  radiusRef.current = brushRadius;
  introRef.current = introActive;

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) {
      return;
    }
    const mq = window.matchMedia(DESKTOP_FINE_QUERY);
    const sync = (): void => setFinePointer(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    const html = document.documentElement;
    if (enabled) {
      html.setAttribute("data-studio-cursor", "active");
    } else {
      html.removeAttribute("data-studio-cursor");
    }
    return () => {
      html.removeAttribute("data-studio-cursor");
    };
  }, [enabled]);

  useEffect(() => {
    if (!enabled) {
      return;
    }

    let rafId = 0;

    const formatTag = (nx: number, ny: number): string => {
      const toolUpper = toolRef.current.toUpperCase();
      if (introRef.current || zoneRef.current === "intro") {
        return `init::x=${nx.toFixed(2)} y=${ny.toFixed(2)}`;
      }
      if (pressRef.current === "orbit") {
        return `cam::ORBIT`;
      }
      if (pressRef.current === "sculpt") {
        return `mesh.${toolRef.current}(${radiusRef.current.toFixed(2)})`;
      }
      if (zoneRef.current === "viewport") {
        return `ray::${toolUpper} r=${radiusRef.current.toFixed(2)}`;
      }
      return `${nx.toFixed(2)},${ny.toFixed(2)}`;
    };

    const detectZone = (target: EventTarget | null): CursorZone => {
      if (introRef.current) {
        return "intro";
      }
      if (!(target instanceof Element)) {
        return "default";
      }
      if (
        target.closest(
          'button, a, input, select, textarea, [role="button"], [data-cursor="interactive"]',
        )
      ) {
        return "interactive";
      }
      if (target.closest('[aria-label="HoloForge 3D Viewport"]')) {
        return "viewport";
      }
      return "default";
    };

    const onMove = (e: PointerEvent): void => {
      if (e.pointerType === "touch") {
        return;
      }
      const x = e.clientX;
      const y = e.clientY;
      dotX.set(x);
      dotY.set(y);
      setVisible(true);

      const nextZone = detectZone(e.target);
      if (nextZone !== zoneRef.current) {
        zoneRef.current = nextZone;
        setZone(nextZone);
      }

      if (rafId) {
        return;
      }

      rafId = requestAnimationFrame(() => {
        rafId = 0;
        const now = performance.now();
        const dt = Math.max(8, now - lastPosRef.current.t);
        const dx = x - lastPosRef.current.x;
        const dy = y - lastPosRef.current.y;
        const speed = Math.hypot(dx, dy) / dt;

        lastPosRef.current = { x, y, t: now };

        const targetScale =
          pressRef.current !== "none"
            ? 0.84
            : zoneRef.current === "interactive"
              ? 1.32
              : zoneRef.current === "viewport"
                ? 1.18
                : Math.min(1.22, 1 + speed * 0.08);
        ringScale.set(targetScale);

        if (speed > 0.25) {
          const tilt = Math.max(-22, Math.min(22, dx * 0.65));
          ringRotate.set(tilt);
        } else {
          ringRotate.set(0);
        }

        if (coordRef.current) {
          const nx = (x / Math.max(1, window.innerWidth)) * 2 - 1;
          const ny = -((y / Math.max(1, window.innerHeight)) * 2 - 1);
          coordRef.current.textContent = formatTag(nx, ny);
        }
      });
    };

    const onDown = (e: PointerEvent): void => {
      if (e.pointerType === "touch") {
        return;
      }
      const isOrbit = e.button === 2 || (e.button === 0 && e.altKey);
      const nextPress: PressMode = isOrbit ? "orbit" : "sculpt";
      pressRef.current = nextPress;
      setPressMode(nextPress);
      ringScale.set(0.78);

      const id = ++rippleIdRef.current;
      const accent = introRef.current
        ? "rgba(255, 255, 255, 0.72)"
        : isOrbit
          ? "rgba(185, 59, 82, 0.78)"
          : "rgba(226, 163, 150, 0.8)";
      setRipples((prev) => [
        ...prev.slice(-(MAX_RIPPLES - 1)),
        { id, x: e.clientX, y: e.clientY, accent },
      ]);
      window.setTimeout(() => {
        setRipples((prev) => prev.filter((item) => item.id !== id));
      }, 520);
    };

    const onUp = (): void => {
      pressRef.current = "none";
      setPressMode("none");
      ringScale.set(zoneRef.current === "interactive" ? 1.32 : 1);
    };

    const onLeave = (): void => setVisible(false);

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { capture: true, passive: true });
    window.addEventListener("pointerup", onUp, { capture: true, passive: true });
    document.addEventListener("pointerleave", onLeave);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown, { capture: true });
      window.removeEventListener("pointerup", onUp, { capture: true });
      document.removeEventListener("pointerleave", onLeave);
    };
  }, [enabled, dotX, dotY, ringScale, ringRotate]);

  if (!enabled) {
    return null;
  }

  const isViewport = zone === "viewport";
  const isInteractive = zone === "interactive";
  const showTag = visible && (isViewport || zone === "intro");

  return (
    <div
      className="pointer-events-none fixed inset-0 z-[90] overflow-hidden"
      aria-hidden="true"
    >
      {/* Click / Sculpt Impulse Ripples */}
      {ripples.map((r) => (
        <span
          key={r.id}
          className="studio-click-ripple absolute h-7 w-7 rounded-full border"
          style={{
            left: r.x,
            top: r.y,
            borderColor: r.accent,
            boxShadow: `0 0 14px ${r.accent}`,
          }}
        />
      ))}

      {/* Trailing Physics-Spring Reticle Ring */}
      <motion.div
        style={{
          x: ringX,
          y: ringY,
          translateX: "-50%",
          translateY: "-50%",
          scale: ringScale,
          rotate: ringRotate,
          opacity: visible ? 1 : 0,
        }}
        className={`fixed top-0 left-0 flex items-center justify-center rounded-full transition-colors duration-150 ${
          introActive
            ? pressMode !== "none"
              ? "h-7 w-7 border border-white bg-white/10"
              : "h-6 w-6 border border-white/60"
            : pressMode === "orbit"
              ? "h-8 w-8 border border-dashed border-[#e56e83]/85 bg-[#b93b52]/14 shadow-[0_0_16px_rgba(185,59,82,0.3)]"
              : pressMode === "sculpt"
                ? "h-8 w-8 border border-[#f0c8bf] bg-[#e2a396]/14 shadow-[0_0_20px_rgba(226,163,150,0.38)]"
                : isInteractive
                  ? "h-7 w-7 border border-[#e2a396]/85 bg-[#e2a396]/[0.08]"
                  : isViewport
                    ? "h-7 w-7 border border-[#e2a396]/65"
                    : "h-6 w-6 border border-white/35"
        }`}
      >
        {/* Precision CAD Corner Ticks over 3D Canvas */}
        {isViewport && (
          <>
            <span className="absolute -top-1 h-1.5 w-[1px] bg-[#e2a396]/85" />
            <span className="absolute -bottom-1 h-1.5 w-[1px] bg-[#e2a396]/85" />
            <span className="absolute -left-1 h-[1px] w-1.5 bg-[#e2a396]/85" />
            <span className="absolute -right-1 h-[1px] w-1.5 bg-[#e2a396]/85" />
          </>
        )}
      </motion.div>

      {/* Instant Center Precision Pip + Micro Code Readout */}
      <motion.div
        style={{
          x: dotX,
          y: dotY,
          translateX: "-50%",
          translateY: "-50%",
          opacity: visible ? 1 : 0,
        }}
        className="fixed top-0 left-0"
      >
        <div
          className={`h-1 w-1 rounded-full transition-colors duration-100 ${
            introActive
              ? "bg-white shadow-[0_0_6px_rgba(255,255,255,0.65)]"
              : pressMode === "orbit"
                ? "bg-[#e56e83] shadow-[0_0_8px_#b93b52]"
                : "bg-[#f0c8bf] shadow-[0_0_8px_#e2a396]"
          }`}
        />

        <div
          className={`absolute left-4 top-3.5 flex items-center gap-1 rounded-md border px-1.5 py-[2px] backdrop-blur-md transition-opacity duration-150 ${
            introActive
              ? "border-white/15 bg-black/80"
              : "border-[#e2a396]/25 bg-black/85"
          } ${showTag ? "opacity-100" : "opacity-0"}`}
        >
          <span
            ref={coordRef}
            className={`whitespace-nowrap font-mono text-[9px] tracking-tight tabular-nums ${
              introActive ? "text-zinc-200" : "text-[#f0c8bf]"
            }`}
          >
            ray::READY
          </span>
          <span
            className={`studio-cursor-blink font-mono text-[9px] ${
              introActive ? "text-white" : "text-[#e2a396]"
            }`}
          >
            ▌
          </span>
        </div>
      </motion.div>
    </div>
  );
}
