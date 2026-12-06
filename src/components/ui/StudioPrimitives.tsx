import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { motion, useReducedMotion, type HTMLMotionProps } from "motion/react";

export const STUDIO_EASE = [0.22, 1, 0.36, 1] as const;

export const STUDIO_SPRING = {
  type: "spring",
  stiffness: 440,
  damping: 34,
  mass: 0.78,
} as const;

/**
 * 1px GPU-composited light beam orbiting around the element perimeter.
 */
export function OrbitalBorderBeam({
  size = 56,
  duration = 5.5,
  colorFrom = "#f0c8bf",
  colorTo = "#b93b52",
  borderWidth = 1,
  radius = 12,
}: {
  size?: number;
  duration?: number;
  colorFrom?: string;
  colorTo?: string;
  borderWidth?: number;
  radius?: number;
}) {
  const prefersReduced = useReducedMotion();
  if (prefersReduced) {
    return null;
  }

  return (
    <div
      className="pointer-events-none absolute inset-0 rounded-[inherit]"
      style={{
        padding: `${borderWidth}px`,
        WebkitMask:
          "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
        WebkitMaskComposite: "xor",
        maskComposite: "exclude",
      }}
      aria-hidden="true"
    >
      <motion.div
        className="absolute aspect-square rounded-full"
        style={{
          width: size,
          offsetPath: `rect(0 auto auto 0 round ${radius}px)`,
          background: `linear-gradient(90deg, transparent, ${colorFrom}, ${colorTo})`,
        }}
        initial={{ offsetDistance: "0%" }}
        animate={{ offsetDistance: ["0%", "100%"] }}
        transition={{
          repeat: Infinity,
          ease: "linear",
          duration,
        }}
      />
    </div>
  );
}

/**
 * Pointer-reactive smoked obsidian panel with GPU CSS spotlight rim.
 * Never triggers React re-renders during pointer hover.
 */
interface SpotlightPanelProps extends HTMLMotionProps<"div"> {
  children: ReactNode;
  className?: string;
  beam?: boolean;
  beamColorFrom?: string;
  beamColorTo?: string;
}

export function SpotlightPanel({
  children,
  className = "",
  beam = false,
  beamColorFrom = "#e2a396",
  beamColorTo = "#b93b52",
  onPointerMove,
  ...rest
}: SpotlightPanelProps) {
  const ref = useRef<HTMLDivElement | null>(null);

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>): void => {
    const node = ref.current;
    if (node) {
      const rect = node.getBoundingClientRect();
      node.style.setProperty("--mx", `${event.clientX - rect.left}px`);
      node.style.setProperty("--my", `${event.clientY - rect.top}px`);
    }
    onPointerMove?.(event);
  };

  return (
    <motion.div
      ref={ref}
      onPointerMove={handlePointerMove}
      className={`studio-glass ${className}`}
      {...rest}
    >
      {beam && (
        <OrbitalBorderBeam
          size={72}
          duration={6}
          colorFrom={beamColorFrom}
          colorTo={beamColorTo}
        />
      )}
      {children}
    </motion.div>
  );
}

const SCRAMBLE_GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/-";

/**
 * Crisp character scramble decode transition when text/codes update.
 */
export function KineticDecode({
  text,
  className = "",
  durationMs = 340,
}: {
  text: string;
  className?: string;
  durationMs?: number;
}) {
  const prefersReduced = useReducedMotion();
  const [rendered, setRendered] = useState(text);

  useEffect(() => {
    if (prefersReduced) {
      setRendered(text);
      return;
    }

    let raf = 0;
    const start = performance.now();
    const length = text.length;

    const tick = (now: number): void => {
      const progress = Math.min(1, (now - start) / durationMs);
      const locked = Math.floor(progress * length);

      let next = "";
      for (let i = 0; i < length; i += 1) {
        const ch = text[i];
        if (ch === " " || ch === "-" || i <= locked) {
          next += ch;
        } else {
          next +=
            SCRAMBLE_GLYPHS[
              Math.floor((now * 0.1 + i * 7) % SCRAMBLE_GLYPHS.length)
            ];
        }
      }
      setRendered(next);

      if (progress < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        setRendered(text);
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [text, durationMs, prefersReduced]);

  return <span className={className}>{rendered}</span>;
}

/**
 * Machined range slider computing exact active fill percentage CSS variable.
 */
interface StudioSliderProps {
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (value: number) => void;
  ariaLabel: string;
  accentColor?: string;
}

export function StudioSlider({
  min,
  max,
  step,
  value,
  onChange,
  ariaLabel,
  accentColor,
}: StudioSliderProps) {
  const pct = max > min ? ((value - min) / (max - min)) * 100 : 0;
  const style: CSSProperties = {
    ["--slider-pct" as string]: `${Math.min(100, Math.max(0, pct))}%`,
    ...(accentColor
      ? {
          background: `linear-gradient(90deg, ${accentColor} 0%, ${accentColor} ${pct}%, rgba(255, 255, 255, 0.12) ${pct}%, rgba(255, 255, 255, 0.12) 100%)`,
        }
      : {}),
  };

  return (
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      style={style}
      className="w-full stark-slider"
      aria-label={ariaLabel}
    />
  );
}

/**
 * Non-blocking one-shot boot optical calibration beam + corner framing brackets.
 */
export function CockpitCalibrationLayer() {
  const prefersReduced = useReducedMotion();

  return (
    <div
      className="pointer-events-none absolute inset-0 z-10 overflow-hidden"
      aria-hidden="true"
    >
      <motion.div
        initial={prefersReduced ? false : { opacity: 0, scale: 1.02 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.7, ease: STUDIO_EASE, delay: 0.15 }}
        className="absolute inset-0"
      >
        <div className="hidden lg:block absolute left-[256px] 2xl:left-[288px] top-[76px] h-5 w-5 border-l border-t border-[#e2a396]/25" />
        <div className="hidden lg:block absolute right-[256px] 2xl:right-[288px] top-[76px] h-5 w-5 border-r border-t border-[#e2a396]/25" />
        <div className="hidden lg:block absolute left-[256px] 2xl:left-[288px] bottom-[56px] h-5 w-5 border-l border-b border-[#e2a396]/20" />
        <div className="hidden lg:block absolute right-[256px] 2xl:right-[288px] bottom-[56px] h-5 w-5 border-r border-b border-[#e2a396]/20" />
      </motion.div>

      {/* Initial one-shot laser calibration sweep on mount */}
      {!prefersReduced && (
        <motion.div
          initial={{ y: "-8vh", opacity: 0 }}
          animate={{ y: ["-8vh", "105vh"], opacity: [0, 0.8, 0.65, 0] }}
          transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1], delay: 0.08 }}
          className="absolute inset-x-0 top-0 h-[2px]"
          style={{
            background:
              "linear-gradient(90deg, transparent 0%, rgba(185,59,82,0.2) 18%, rgba(240,200,191,0.85) 50%, rgba(185,59,82,0.2) 82%, transparent 100%)",
            boxShadow: "0 0 24px 2px rgba(226, 163, 150, 0.3)",
          }}
        />
      )}
    </div>
  );
}
