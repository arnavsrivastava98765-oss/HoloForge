import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { getScatteredSurroundingRects } from "./CursorSwarmCanvas";

interface PerimeterComputerHudProps {
  vw: number;
  vh: number;
  reducedMotion: boolean;
  progressPct: number;
  elapsedSec: number;
}

const STUDIO_EASE = [0.22, 1, 0.36, 1] as const;

const SHADER_CODE_LINES = [
  "float ndotv = dot(normal, view);",
  "float fresnel = pow(1. - ndotv, 2.2);",
  "float iso = fract(pos.y * 12.0);",
  "vec3 tone = mix(vec3(.08), vec3(1.), iso);",
  "gl_FragColor = vec4(tone, alpha);",
] as const;

const KERNEL_TASKS = [
  { label: "void.init()", status: "OK", delayMs: 18500 },
  { label: "pointers.alloc(3600)", status: "RUN", delayMs: 21500 },
  { label: 'loft("HOLOFORGE")', status: "SYNC", delayMs: 25200 },
  { label: 'ink("Made by Arnav")', status: "WAIT", delayMs: 29200 },
] as const;

const HEX_FRAMES = [
  ["0x7F3A", "0xA91C", "0xC04E"],
  ["0x81B2", "0xD40F", "0x3E7A"],
  ["0x54E1", "0x0F98", "0xB23D"],
] as const;

const EQUALIZER_WEIGHTS = [
  0.38, 0.72, 0.52, 0.88, 0.64, 0.8, 0.44, 0.85, 0.58, 0.7, 0.92, 0.5,
] as const;

function TracedBorderFrame({
  delay,
  reduced,
  stroke = "rgba(255, 255, 255, 0.22)",
}: {
  delay: number;
  reduced: boolean;
  stroke?: string;
}) {
  return (
    <svg
      className="pointer-events-none absolute inset-0 h-full w-full"
      aria-hidden="true"
    >
      <motion.rect
        x="0.5"
        y="0.5"
        width="calc(100% - 1px)"
        height="calc(100% - 1px)"
        rx="8"
        ry="8"
        fill="none"
        stroke={stroke}
        strokeWidth="1"
        initial={{ pathLength: reduced ? 1 : 0, opacity: reduced ? 1 : 0 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{
          duration: 3.2,
          delay: reduced ? 0 : delay,
          ease: STUDIO_EASE,
        }}
      />
    </svg>
  );
}

function SequentialTypedCode({
  lines,
  baseDelayMs,
  reduced,
}: {
  lines: readonly string[];
  baseDelayMs: number;
  reduced: boolean;
}) {
  const fullText = lines.join("\n");
  const [charCount, setCharCount] = useState(reduced ? fullText.length : 0);

  useEffect(() => {
    if (reduced) {
      setCharCount(fullText.length);
      return;
    }

    let iv: number | undefined;
    const startTimer = window.setTimeout(() => {
      let c = 0;
      iv = window.setInterval(() => {
        c += 1;
        if (c >= fullText.length) {
          setCharCount(fullText.length);
          if (iv) window.clearInterval(iv);
        } else {
          setCharCount(c);
        }
      }, 68);
    }, baseDelayMs);

    return () => {
      window.clearTimeout(startTimer);
      if (iv) window.clearInterval(iv);
    };
  }, [fullText, baseDelayMs, reduced]);

  const visibleSlice = fullText.slice(0, charCount).split("\n");

  return (
    <div className="space-y-0.5 font-mono text-[9px] xl:text-[9.5px] leading-[14px] text-zinc-300/90">
      {lines.map((_, rowIdx) => {
        const lineText = visibleSlice[rowIdx] ?? "";
        const isActiveRow =
          rowIdx === visibleSlice.length - 1 && charCount < fullText.length;
        const isLastComplete =
          rowIdx === lines.length - 1 && charCount >= fullText.length;

        return (
          <div key={rowIdx} className="flex items-center gap-1.5 whitespace-nowrap">
            <span className="w-3.5 text-right text-[8px] text-zinc-600 tabular-nums">
              {String(rowIdx + 1).padStart(2, "0")}
            </span>
            <span className="truncate">
              <span className="text-zinc-100">{lineText}</span>
              {(isActiveRow || isLastComplete) && (
                <span className="studio-cursor-blink ml-0.5 inline-block text-white">
                  █
                </span>
              )}
            </span>
          </div>
        );
      })}
    </div>
  );
}

function TaskLine({
  label,
  status,
  delayMs,
  reduced,
}: {
  label: string;
  status: string;
  delayMs: number;
  reduced: boolean;
}) {
  const [count, setCount] = useState(reduced ? label.length : 0);
  const [visible, setVisible] = useState(reduced);

  useEffect(() => {
    if (reduced) {
      setVisible(true);
      setCount(label.length);
      return;
    }

    let iv: number | undefined;
    const t = window.setTimeout(() => {
      setVisible(true);
      let idx = 0;
      iv = window.setInterval(() => {
        idx += 1;
        if (idx >= label.length) {
          setCount(label.length);
          if (iv) window.clearInterval(iv);
        } else {
          setCount(idx);
        }
      }, 62);
    }, delayMs);

    return () => {
      window.clearTimeout(t);
      if (iv) window.clearInterval(iv);
    };
  }, [label, delayMs, reduced]);

  if (!visible) {
    return <div className="h-[14px]" />;
  }

  const done = count >= label.length;

  return (
    <div className="flex items-center justify-between gap-2 font-mono text-[9px] leading-[14px]">
      <span className="truncate text-zinc-300">
        <span className="mr-1 text-zinc-500">&gt;</span>
        {label.slice(0, count)}
        {!done && <span className="studio-cursor-blink ml-0.5 text-white">█</span>}
      </span>
      <span
        className={`shrink-0 text-[8px] tracking-widest transition-opacity duration-300 ${
          done ? "text-white opacity-90" : "opacity-0"
        }`}
      >
        [{status}]
      </span>
    </div>
  );
}

/**
 * Pure monochrome black-white-silver scattered engineering panels (zero AI colors).
 */
export function PerimeterComputerHud({
  vw,
  vh,
  reducedMotion,
  progressPct,
  elapsedSec,
}: PerimeterComputerHudProps) {
  const [hexTick, setHexTick] = useState(0);

  useEffect(() => {
    if (reducedMotion) return;
    const iv = window.setInterval(() => {
      setHexTick((v) => (v + 1) % HEX_FRAMES.length);
    }, 450);
    return () => window.clearInterval(iv);
  }, [reducedMotion]);

  if (vw < 768) {
    return null;
  }

  const rects = getScatteredSurroundingRects(vw, vh);
  const clampedSec = Math.min(50, Math.floor(elapsedSec));

  return (
    <div
      className="pointer-events-none fixed inset-0 z-10 overflow-hidden"
      aria-hidden="true"
    >
      {/* Top & Bottom Hairline Perimeter Rails */}
      <motion.div
        initial={{ opacity: reducedMotion ? 1 : 0, scaleX: reducedMotion ? 1 : 0.3 }}
        animate={{ opacity: 0.72, scaleX: 1 }}
        transition={{ duration: 2.4, delay: reducedMotion ? 0 : 14.5, ease: STUDIO_EASE }}
        className="absolute top-2.5 inset-x-6 flex items-center justify-between border-b border-white/[0.08] pb-1 font-mono text-[8.5px] uppercase tracking-[0.26em] text-zinc-500"
      >
        <span className="flex items-center gap-1.5">
          <span className="h-1 w-1 rounded-full bg-white" />
          ATELIER // 3600 MICRO-CURSORS · MONOCHROME
        </span>
        <span className="hidden lg:inline text-zinc-400">AUTHOR // ARNAV</span>
        <span className="tabular-nums text-zinc-300">
          00:{String(clampedSec).padStart(2, "0")} / 00:50 · {progressPct}%
        </span>
      </motion.div>

      <motion.div
        initial={{ opacity: reducedMotion ? 1 : 0, scaleX: reducedMotion ? 1 : 0.3 }}
        animate={{ opacity: 0.68, scaleX: 1 }}
        transition={{ duration: 2.4, delay: reducedMotion ? 0 : 15.0, ease: STUDIO_EASE }}
        className="absolute bottom-2.5 inset-x-6 flex items-center justify-between border-t border-white/[0.08] pt-1 font-mono text-[8.5px] uppercase tracking-[0.24em] text-zinc-500"
      >
        <span>SYNE + GREAT VIBES CURSIVE ARCHITECTURE</span>
        <span className="text-zinc-400">CLICK OR ESC TO ENTER</span>
      </motion.div>

      {/* Node 0: Staggered Upper-Left Monochrome Shader Code Editor */}
      <motion.div
        data-hud-node="0"
        initial={{ opacity: reducedMotion ? 1 : 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1.8, delay: reducedMotion ? 0 : 15.5 }}
        style={{
          left: rects[0].x,
          top: rects[0].y,
          width: rects[0].w,
          height: rects[0].h,
        }}
        className="absolute rounded-[8px] bg-[#060608]/82 px-3 py-2 backdrop-blur-md"
      >
        <TracedBorderFrame delay={15.5} reduced={reducedMotion} />
        <div className="mb-1 flex items-center justify-between border-b border-white/[0.08] pb-1 font-mono text-[8px] uppercase tracking-[0.2em] text-zinc-400">
          <span className="text-zinc-100">SHADER // SOURCE</span>
          <span>60HZ</span>
        </div>
        <SequentialTypedCode
          lines={SHADER_CODE_LINES}
          baseDelayMs={16500}
          reduced={reducedMotion}
        />
      </motion.div>

      {/* Node 1: Upper-Center-Right Spec Chip */}
      <motion.div
        data-hud-node="1"
        initial={{ opacity: reducedMotion ? 1 : 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1.6, delay: reducedMotion ? 0 : 16.8 }}
        style={{
          left: rects[1].x,
          top: rects[1].y,
          width: rects[1].w,
          height: rects[1].h,
        }}
        className="absolute flex flex-col justify-between rounded-[8px] bg-[#060608]/82 px-3 py-2 backdrop-blur-md"
      >
        <TracedBorderFrame
          delay={16.8}
          reduced={reducedMotion}
          stroke="rgba(255, 255, 255, 0.16)"
        />
        <div className="flex items-center justify-between font-mono text-[8px] uppercase tracking-[0.2em] text-zinc-400">
          <span className="text-zinc-100">COMPUTE // NODES</span>
          <span>16/16</span>
        </div>
        <div className="flex items-center justify-between font-mono text-[9px] text-zinc-300 tabular-nums">
          <span>32,256 TRIS</span>
          <span className="text-white">READY</span>
        </div>
      </motion.div>

      {/* Node 2: Mid-Left Monochrome Swarm & Aero Readout */}
      <motion.div
        data-hud-node="2"
        initial={{ opacity: reducedMotion ? 1 : 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1.6, delay: reducedMotion ? 0 : 17.6 }}
        style={{
          left: rects[2].x,
          top: rects[2].y,
          width: rects[2].w,
          height: rects[2].h,
        }}
        className="absolute flex flex-col justify-between rounded-[8px] bg-[#060608]/82 px-2.5 py-2 backdrop-blur-md"
      >
        <TracedBorderFrame delay={17.6} reduced={reducedMotion} />
        <div className="border-b border-white/[0.08] pb-1 font-mono text-[8px] uppercase tracking-[0.18em] text-zinc-200">
          SWARM // TRAILS
        </div>
        <div className="font-mono text-[13px] font-semibold text-white tabular-nums">
          3,600 PTRS
        </div>
        <div className="font-mono text-[8px] text-zinc-400 tabular-nums">
          Cd 0.497 · L/D 3.89
        </div>
      </motion.div>

      {/* Node 3: Mid-Right Slender Vertical Monochrome Spectrum */}
      <motion.div
        data-hud-node="3"
        initial={{ opacity: reducedMotion ? 1 : 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1.8, delay: reducedMotion ? 0 : 18.2 }}
        style={{
          left: rects[3].x,
          top: rects[3].y,
          width: rects[3].w,
          height: rects[3].h,
        }}
        className="absolute flex flex-col justify-between rounded-[8px] bg-[#060608]/82 px-3 py-2.5 backdrop-blur-md"
      >
        <TracedBorderFrame delay={18.2} reduced={reducedMotion} />
        <div className="border-b border-white/[0.08] pb-1 font-mono text-[8px] uppercase tracking-[0.2em] text-zinc-200">
          SPECTRUM // HZ
        </div>
        <div className="flex flex-1 items-end justify-between gap-1 py-2">
          {EQUALIZER_WEIGHTS.map((weight, idx) => (
            <div key={idx} className="flex h-full flex-1 flex-col justify-end">
              <motion.div
                initial={{ scaleY: 0.12 }}
                animate={
                  reducedMotion
                    ? { scaleY: weight * 0.6 }
                    : {
                        scaleY: [
                          weight * 0.28,
                          weight,
                          weight * 0.48,
                          weight * 0.88,
                          weight * 0.34,
                        ],
                      }
                }
                transition={{
                  repeat: reducedMotion ? 0 : Infinity,
                  duration: 2.8 + (idx % 4) * 0.4,
                  delay: reducedMotion ? 0 : 18.4 + idx * 0.08,
                  ease: "easeInOut",
                }}
                style={{ transformOrigin: "bottom" }}
                className="h-full w-full rounded-t-[1.5px] bg-gradient-to-t from-zinc-700/60 via-zinc-300/80 to-white"
              />
            </div>
          ))}
        </div>
        <div className="flex items-center justify-between border-t border-white/[0.08] pt-1 font-mono text-[8px] text-zinc-400 tabular-nums">
          <span>FLOW</span>
          <span className="text-white">LOCKED</span>
        </div>
      </motion.div>

      {/* Node 4: Lower-Left Kernel Pipeline Log */}
      <motion.div
        data-hud-node="4"
        initial={{ opacity: reducedMotion ? 1 : 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1.8, delay: reducedMotion ? 0 : 18.4 }}
        style={{
          left: rects[4].x,
          top: rects[4].y,
          width: rects[4].w,
          height: rects[4].h,
        }}
        className="absolute flex flex-col justify-between rounded-[8px] bg-[#060608]/82 px-3 py-2 backdrop-blur-md"
      >
        <TracedBorderFrame
          delay={18.4}
          reduced={reducedMotion}
          stroke="rgba(255, 255, 255, 0.2)"
        />
        <div className="border-b border-white/[0.08] pb-1 font-mono text-[8px] uppercase tracking-[0.2em] text-zinc-200">
          KERNEL // PIPELINE
        </div>
        <div className="space-y-0.5 py-1">
          {KERNEL_TASKS.map((t) => (
            <TaskLine
              key={t.label}
              label={t.label}
              status={t.status}
              delayMs={t.delayMs}
              reduced={reducedMotion}
            />
          ))}
        </div>
      </motion.div>

      {/* Node 5: Bottom-Left-Center Compact Hex Chip */}
      <motion.div
        data-hud-node="5"
        initial={{ opacity: reducedMotion ? 1 : 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1.6, delay: reducedMotion ? 0 : 20.2 }}
        style={{
          left: rects[5].x,
          top: rects[5].y,
          width: rects[5].w,
          height: rects[5].h,
        }}
        className="absolute flex items-center justify-between rounded-[8px] bg-[#060608]/82 px-3 backdrop-blur-md font-mono text-[8.5px] tracking-widest text-zinc-400 tabular-nums"
      >
        <TracedBorderFrame
          delay={20.2}
          reduced={reducedMotion}
          stroke="rgba(255, 255, 255, 0.16)"
        />
        {HEX_FRAMES[hexTick].map((cell, i) => (
          <span key={i} className={i === 1 ? "text-white" : undefined}>
            {cell}
          </span>
        ))}
        <span className="text-zinc-200">OK</span>
      </motion.div>

      {/* Node 6: Lower-Right Azimuth Compass & White Vector Airfoil Plotter */}
      <motion.div
        data-hud-node="6"
        initial={{ opacity: reducedMotion ? 1 : 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1.8, delay: reducedMotion ? 0 : 19.6 }}
        style={{
          left: rects[6].x,
          top: rects[6].y,
          width: rects[6].w,
          height: rects[6].h,
        }}
        className="absolute flex flex-col justify-between rounded-[8px] bg-[#060608]/82 px-3 py-2 backdrop-blur-md"
      >
        <TracedBorderFrame
          delay={19.6}
          reduced={reducedMotion}
          stroke="rgba(255, 255, 255, 0.2)"
        />
        <div className="flex items-center justify-between border-b border-white/[0.08] pb-1 font-mono text-[8px] uppercase tracking-[0.2em] text-zinc-400">
          <span className="text-zinc-100">AERO // NACA_2412</span>
          <span className="tabular-nums text-white">+3.0°</span>
        </div>

        <div className="flex items-center justify-between gap-2 py-1">
          <motion.svg
            viewBox="0 0 64 64"
            className="h-12 w-12 shrink-0"
            animate={reducedMotion ? undefined : { rotate: 360 }}
            transition={{ repeat: Infinity, duration: 24, ease: "linear" }}
          >
            <circle
              cx="32"
              cy="32"
              r="24"
              fill="none"
              stroke="rgba(255,255,255,0.22)"
              strokeWidth="1"
              strokeDasharray="6 4"
            />
            <circle
              cx="32"
              cy="32"
              r="14"
              fill="none"
              stroke="rgba(255,255,255,0.4)"
              strokeWidth="0.9"
            />
            <line x1="32" y1="4" x2="32" y2="14" stroke="#ffffff" strokeWidth="1.1" />
            <line x1="32" y1="50" x2="32" y2="60" stroke="#ffffff" strokeWidth="1.1" />
          </motion.svg>

          <svg viewBox="0 0 160 54" className="h-12 flex-1">
            <motion.path
              d="M 10 34 C 34 8, 86 10, 150 32 C 98 42, 42 42, 10 34 Z"
              fill="rgba(255, 255, 255, 0.05)"
              stroke="#ffffff"
              strokeWidth="1.25"
              initial={{ pathLength: reducedMotion ? 1 : 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 6.5, delay: reducedMotion ? 0 : 21.0, ease: STUDIO_EASE }}
            />
            <motion.path
              d="M 4 33 Q 78 24 156 32"
              fill="none"
              stroke="rgba(255, 255, 255, 0.36)"
              strokeWidth="0.85"
              strokeDasharray="3 3"
              initial={{ pathLength: reducedMotion ? 1 : 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 5.5, delay: reducedMotion ? 0 : 22.8, ease: STUDIO_EASE }}
            />
          </svg>
        </div>

        <div className="flex items-center justify-between border-t border-white/[0.08] pt-1 font-mono text-[8px] text-zinc-400 tabular-nums">
          <span>WIND TUNNEL</span>
          <span className="text-white">CALIBRATED</span>
        </div>
      </motion.div>
    </div>
  );
}
