import type { RefObject } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Camera, EyeOff, Hand } from "lucide-react";
import type { InteractionMode } from "../types";
import type { GestureReadout } from "../vision/GestureController";
import type { HandTrackerStatus } from "../vision/HandTracker";
import { SpotlightPanel, STUDIO_EASE } from "./ui/StudioPrimitives";

interface BiometricPipProps {
  videoRef: RefObject<HTMLVideoElement | null>;
  canvasRef: RefObject<HTMLCanvasElement | null>;
  visible: boolean;
  interactionMode: InteractionMode;
  trackerStatus: HandTrackerStatus;
  trackerMessage: string;
  activeHands: number;
  readout: GestureReadout;
  onToggleVisible: () => void;
  onSwitchToMouse: () => void;
  onSwitchToHand: () => void;
}

export function BiometricPip({
  videoRef,
  canvasRef,
  visible,
  interactionMode,
  trackerStatus,
  trackerMessage,
  activeHands,
  readout,
  onToggleVisible,
  onSwitchToMouse,
  onSwitchToHand,
}: BiometricPipProps) {
  const prefersReduced = useReducedMotion();
  const isRunning = trackerStatus === "running";
  const isLoading =
    trackerStatus === "loading-model" || trackerStatus === "requesting-permission";
  const showExpanded = visible;

  return (
    <motion.div
      initial={prefersReduced ? false : { y: 18, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.6, delay: 0.2, ease: STUDIO_EASE }}
      className="pointer-events-auto absolute right-3 bottom-3 z-20"
    >
      {/* Keep video + skeleton canvas mounted at non-zero size so HandTracker decoding stays alive */}
      <SpotlightPanel
        beam={isRunning}
        beamColorFrom="#34d399"
        beamColorTo="#38bdf8"
        className={
          showExpanded
            ? "w-[232px] 2xl:w-[264px] overflow-hidden rounded-[20px] transition-all duration-200"
            : "pointer-events-none absolute bottom-0 right-0 h-px w-px overflow-hidden opacity-0"
        }
      >
        <div className="flex items-center justify-between border-b border-white/[0.08] px-3 py-2">
          <div className="flex items-center gap-2 font-display text-[11px] font-semibold tracking-tight text-white">
            <span className="relative flex h-2 w-2 items-center justify-center">
              {(isRunning || isLoading) && !prefersReduced && (
                <span
                  className={`absolute inline-flex h-full w-full animate-ping rounded-full ${
                    isRunning ? "bg-emerald-400/70" : "bg-sky-400/70"
                  }`}
                />
              )}
              <span
                className={`relative h-1.5 w-1.5 rounded-full ${
                  isRunning
                    ? "bg-emerald-400 shadow-[0_0_8px_#34d399]"
                    : isLoading
                      ? "bg-sky-400"
                      : "bg-slate-500"
                }`}
              />
            </span>
            <span>Vision Link</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="font-mono text-[10px] text-slate-400 tabular-nums">
              {activeHands}/2 hands
            </span>
            <button
              type="button"
              onClick={onToggleVisible}
              title="Minimize Vision PiP"
              aria-label="Minimize Vision PiP"
              className="rounded-md p-0.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
            >
              <EyeOff className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="relative h-[132px] 2xl:h-[150px] w-full overflow-hidden bg-[#020408]">
          <video
            ref={videoRef}
            muted
            playsInline
            className={`h-full w-full object-cover scale-x-[-1] transition-opacity duration-300 ${
              isRunning ? "opacity-90" : "opacity-15"
            }`}
          />
          <canvas
            ref={canvasRef}
            width={320}
            height={220}
            className="pointer-events-none absolute inset-0 h-full w-full"
          />

          {/* Optical scanner sweep when biometric link is active or initializing */}
          {(isRunning || isLoading) && !prefersReduced && (
            <div
              className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px] studio-scan-line"
              style={{
                background:
                  "linear-gradient(90deg, transparent, rgba(56,189,248,0.88), transparent)",
                boxShadow: "0 0 12px rgba(56,189,248,0.55)",
              }}
              aria-hidden="true"
            />
          )}

          {/* Machined optical corner crosshairs */}
          <div className="pointer-events-none absolute inset-0 border border-white/[0.06]">
            <div className="absolute left-2 top-2 h-2.5 w-2.5 border-l border-t border-sky-300/50" />
            <div className="absolute right-2 top-2 h-2.5 w-2.5 border-r border-t border-sky-300/50" />
            <div className="absolute left-2 bottom-2 h-2.5 w-2.5 border-l border-b border-sky-300/50" />
            <div className="absolute right-2 bottom-2 h-2.5 w-2.5 border-r border-b border-sky-300/50" />
          </div>

          {!isRunning && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#030509]/55 px-3 text-center backdrop-blur-[2px]">
              <Camera className="h-4 w-4 text-sky-300/80" />
              <p className="font-sans text-[11px] leading-snug text-slate-300">
                {trackerMessage}
              </p>
              {interactionMode === "mouse" ? (
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.95 }}
                  onClick={onSwitchToHand}
                  className="rounded-lg border border-sky-300/45 bg-sky-400/15 px-2.5 py-1 font-sans text-[11px] font-medium text-white shadow-[0_0_16px_rgba(56,189,248,0.22)] transition hover:bg-sky-400/25"
                >
                  Enable Hand Tracking
                </motion.button>
              ) : (
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.95 }}
                  onClick={onSwitchToMouse}
                  className="rounded-lg border border-amber-400/45 bg-amber-400/15 px-2.5 py-1 font-sans text-[11px] font-medium text-amber-100 transition hover:bg-amber-400/25"
                >
                  Fallback: Mouse Studio
                </motion.button>
              )}
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-1 border-t border-white/[0.08] bg-black/60 px-2.5 py-1.5 font-mono text-[10px]">
          <div className="truncate text-violet-300">L: {readout.left}</div>
          <div className="truncate text-right text-sky-300">R: {readout.right}</div>
        </div>
      </SpotlightPanel>

      {!showExpanded && (
        <motion.button
          type="button"
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.96 }}
          onClick={onToggleVisible}
          className="flex items-center gap-1.5 rounded-xl px-3 py-2 font-sans text-[11px] font-medium text-white studio-glass transition hover:border-sky-300/45"
        >
          <Hand className="h-3.5 w-3.5 text-sky-300" />
          <span>Vision Link</span>
        </motion.button>
      )}
    </motion.div>
  );
}
