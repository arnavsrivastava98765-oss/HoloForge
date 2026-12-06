import {
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { motion, useReducedMotion } from "motion/react";
import { CursorSwarmCanvas } from "./CursorSwarmCanvas";
import { PerimeterComputerHud } from "./PerimeterComputerHud";

interface CinematicIntroProps {
  onComplete: () => void;
}

const STUDIO_CALM_EASE = [0.22, 1, 0.36, 1] as const;
const TOTAL_INTRO_MS = 50000;

/**
 * 50-second slow-motion monochrome atelier showcase:
 * Pure #000000 black void -> 1 lone white cursor -> 3,600 small white pointers weaving
 * path trails, forming scattered monochrome engineering HUDs + HOLOFORGE + long-cursive "Made by Arnav".
 */
export function CinematicIntro({ onComplete }: CinematicIntroProps) {
  const prefersReduced = Boolean(useReducedMotion());
  const stageRef = useRef<HTMLDivElement | null>(null);
  const completedRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const [vp, setVp] = useState(() => ({
    w: typeof window !== "undefined" ? window.innerWidth : 1440,
    h: typeof window !== "undefined" ? window.innerHeight : 900,
  }));
  const [progressPct, setProgressPct] = useState(prefersReduced ? 100 : 0);
  const [elapsedSec, setElapsedSec] = useState(prefersReduced ? 50 : 0);

  const triggerFinish = (): void => {
    if (completedRef.current) {
      return;
    }
    completedRef.current = true;
    setProgressPct(100);
    setElapsedSec(50);
    onCompleteRef.current();
  };

  useEffect(() => {
    const onResize = (): void => {
      setVp({ w: window.innerWidth, h: window.innerHeight });
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    if (prefersReduced) {
      const t = window.setTimeout(triggerFinish, 950);
      return () => window.clearTimeout(t);
    }

    const startTime = performance.now();
    const fillSpan = TOTAL_INTRO_MS - 1800;
    let raf = 0;

    const tick = (now: number): void => {
      const elapsed = now - startTime;
      setElapsedSec(elapsed / 1000);
      const ratio = Math.min(1, elapsed / fillSpan);
      setProgressPct(Math.round(ratio * 100));
      if (elapsed < TOTAL_INTRO_MS && !completedRef.current) {
        raf = requestAnimationFrame(tick);
      }
    };
    raf = requestAnimationFrame(tick);

    const finishTimer = window.setTimeout(triggerFinish, TOTAL_INTRO_MS);

    const handleKey = (e: KeyboardEvent): void => {
      if (e.key === "Escape" || e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        triggerFinish();
      }
    };
    window.addEventListener("keydown", handleKey);

    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(finishTimer);
      window.removeEventListener("keydown", handleKey);
    };
  }, [prefersReduced]);

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>): void => {
    const el = stageRef.current;
    if (!el) {
      return;
    }
    el.style.setProperty("--ix", `${e.clientX}px`);
    el.style.setProperty("--iy", `${e.clientY}px`);
  };

  return (
    <motion.section
      ref={stageRef}
      role="dialog"
      aria-label="HoloForge Opening Showcase"
      onClick={triggerFinish}
      onPointerMove={handlePointerMove}
      data-cursor="intro"
      initial={{ clipPath: "inset(0% 0% 0% 0%)", opacity: 1 }}
      exit={
        prefersReduced
          ? { opacity: 0 }
          : { clipPath: "inset(50% 0% 50% 0%)", opacity: 0 }
      }
      transition={{
        duration: prefersReduced ? 0.2 : 1.35,
        ease: [0.76, 0, 0.24, 1],
      }}
      className="fixed inset-0 z-50 overflow-hidden bg-black select-none"
    >
      {/* Ultra-restrained neutral white-mist spotlight over pure #000000 black (Zero AI colors) */}
      <motion.div
        initial={{ opacity: prefersReduced ? 1 : 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 4.5, delay: prefersReduced ? 0 : 8.5 }}
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(560px circle at var(--ix, 50%) var(--iy, 47%), rgba(255, 255, 255, 0.045), rgba(10, 10, 12, 0.45) 52%, #000000 88%)",
        }}
      />
      <motion.div
        initial={{ opacity: prefersReduced ? 0.28 : 0 }}
        animate={{ opacity: 0.25 }}
        transition={{ duration: 4.0, delay: prefersReduced ? 0 : 12.0 }}
        className="pointer-events-none absolute inset-0 studio-dot-matrix"
      />
      <div className="pointer-events-none absolute inset-0 studio-grain" />

      {/* Scattered Monochrome Swiss Computer Panels */}
      <PerimeterComputerHud
        vw={vp.w}
        vh={vp.h}
        reducedMotion={prefersReduced}
        progressPct={progressPct}
        elapsedSec={elapsedSec}
      />

      {/* High-DPI 3,600 Micro White-Cursor Swarm Engine */}
      <CursorSwarmCanvas reducedMotion={prefersReduced} />

      {/* Pure White/Platinum Light Fill Inside Micro-Cursor Silhouettes (t = 44s+) */}
      <div className="pointer-events-none fixed inset-0 z-30">
        {/* Upper Title: HOLOFORGE synced cleanly with Canvas (top: 40.5%) */}
        <div
          className="absolute inset-x-0 -translate-y-1/2 text-center"
          style={{ top: "40.5%" }}
        >
          <motion.h1
            aria-label="HOLOFORGE"
            initial={{
              opacity: prefersReduced ? 1 : 0,
              filter: prefersReduced ? "blur(0px)" : "blur(12px)",
            }}
            animate={{ opacity: 0.96, filter: "blur(0px)" }}
            transition={{
              duration: 2.8,
              delay: prefersReduced ? 0 : 44.2,
              ease: STUDIO_CALM_EASE,
            }}
            className="font-hero whitespace-nowrap font-extrabold leading-none tracking-normal text-transparent bg-clip-text bg-gradient-to-b from-white via-zinc-100 to-zinc-400 drop-shadow-[0_0_26px_rgba(255,255,255,0.18)]"
            style={{ fontSize: "clamp(36px, 8.4vw, 92px)" }}
          >
            HOLOFORGE
          </motion.h1>
        </div>

        {/* Center Architectural Hairline Divider */}
        <div
          className="absolute inset-x-0 -translate-y-1/2 flex justify-center"
          style={{ top: "49.5%" }}
        >
          <motion.div
            initial={{ scaleX: prefersReduced ? 1 : 0, opacity: prefersReduced ? 1 : 0 }}
            animate={{ scaleX: 1, opacity: 1 }}
            transition={{
              duration: 2.8,
              delay: prefersReduced ? 0 : 42.5,
              ease: STUDIO_CALM_EASE,
            }}
            className="h-px w-64 sm:w-[440px] origin-center bg-gradient-to-r from-transparent via-white/45 to-transparent"
          />
        </div>

        {/* Lower Signature: Made by Arnav in flowing long cursive (top: 58.5%) */}
        <div
          className="absolute inset-x-0 -translate-y-1/2 flex justify-center text-center"
          style={{ top: "58.5%" }}
        >
          <div className="relative inline-flex flex-col items-center">
            <motion.div
              initial={{
                clipPath: prefersReduced
                  ? "inset(0% 0% 0% 0%)"
                  : "inset(0% 100% 0% 0%)",
                opacity: prefersReduced ? 1 : 0,
              }}
              animate={{
                clipPath: "inset(0% 0% 0% 0%)",
                opacity: 1,
              }}
              transition={{
                duration: 2.8,
                delay: prefersReduced ? 0 : 45.0,
                ease: [0.25, 0.08, 0.25, 1],
              }}
              className="relative whitespace-nowrap px-4 font-script leading-none text-white drop-shadow-[0_0_24px_rgba(255,255,255,0.28)]"
              style={{ fontSize: "clamp(34px, 7.2vw, 80px)" }}
            >
              Made by Arnav
              {!prefersReduced && (
                <span
                  aria-hidden="true"
                  className="studio-shimmer-bar pointer-events-none absolute inset-y-0 w-16 bg-gradient-to-r from-transparent via-white/25 to-transparent"
                />
              )}
            </motion.div>

            {/* Monochrome Calligraphic Swash Stroke */}
            <svg
              viewBox="0 0 380 34"
              className="pointer-events-none absolute top-full mt-1 w-64 sm:w-96 overflow-visible"
              aria-hidden="true"
            >
              <motion.path
                d="M 16 17 C 110 31, 240 4, 364 15"
                fill="none"
                stroke="url(#monoSwashGrad)"
                strokeWidth="1.25"
                strokeLinecap="round"
                initial={{ pathLength: prefersReduced ? 1 : 0, opacity: prefersReduced ? 1 : 0 }}
                animate={{ pathLength: 1, opacity: 0.85 }}
                transition={{
                  duration: 2.2,
                  delay: prefersReduced ? 0 : 45.8,
                  ease: STUDIO_CALM_EASE,
                }}
              />
              <defs>
                <linearGradient id="monoSwashGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="rgba(255,255,255,0)" />
                  <stop offset="35%" stopColor="rgba(255,255,255,0.75)" />
                  <stop offset="75%" stopColor="rgba(212,212,216,0.7)" />
                  <stop offset="100%" stopColor="rgba(255,255,255,0)" />
                </linearGradient>
              </defs>
            </svg>
          </div>
        </div>
      </div>
    </motion.section>
  );
}
