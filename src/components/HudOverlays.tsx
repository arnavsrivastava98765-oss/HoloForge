import { AnimatePresence, motion } from "motion/react";
import { CheckCircle2, Sparkles } from "lucide-react";
import type { ExportSummary, HudToast } from "../types";
import { formatBytes } from "../utils/math";
import {
  KineticDecode,
  OrbitalBorderBeam,
  STUDIO_EASE,
} from "./ui/StudioPrimitives";

interface HudOverlaysProps {
  toast: HudToast | null;
  exportSummary: ExportSummary | null;
  voiceTranscript: string;
  voiceListening: boolean;
}

const TONE_CLASSES: Record<HudToast["tone"], string> = {
  cyan: "border-[#e2a396]/45 text-[#f8eff1] shadow-[0_12px_36px_-8px_rgba(226,163,150,0.2)]",
  emerald:
    "border-[#7ea892]/50 text-[#e4f0ea] shadow-[0_12px_36px_-8px_rgba(126,168,146,0.22)]",
  amber:
    "border-[#d67a5c]/50 text-[#faeee8] shadow-[0_12px_36px_-8px_rgba(214,122,92,0.24)]",
  violet:
    "border-[#b93b52]/55 text-[#f8eff1] shadow-[0_12px_36px_-8px_rgba(185,59,82,0.26)]",
};

export function HudOverlays({
  toast,
  exportSummary,
  voiceTranscript,
  voiceListening,
}: HudOverlaysProps) {
  return (
    <>
      {/* Top-Center Studio Command Toast */}
      <AnimatePresence mode="wait">
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: -12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.96 }}
            transition={{ duration: 0.24, ease: STUDIO_EASE }}
            className="pointer-events-none fixed top-[70px] inset-x-0 z-30 flex justify-center px-4"
            role="status"
            aria-live="polite"
          >
            <div
              className={`flex items-center gap-2 rounded-xl border px-3.5 py-2 studio-glass ${TONE_CLASSES[toast.tone]}`}
            >
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#e2a396]" />
              <div className="flex items-center gap-2 text-[11px] leading-tight">
                <KineticDecode
                  text={toast.title}
                  durationMs={260}
                  className="font-display font-semibold tracking-wide"
                />
                <span className="text-[#7d676b]">/</span>
                <span className="font-sans text-[#e0d2d5]">{toast.detail}</span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Live Voice Transcript Badge */}
      <AnimatePresence>
        {voiceListening && voiceTranscript && !toast && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: STUDIO_EASE }}
            className="pointer-events-none fixed top-[70px] inset-x-0 z-20 flex justify-center px-4"
          >
            <div className="rounded-full border border-[#7ea892]/45 px-4 py-1 font-sans text-xs text-[#e4f0ea] studio-glass">
              “{voiceTranscript}”
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* STL Export Summary Card */}
      <AnimatePresence>
        {exportSummary && (
          <motion.div
            initial={{ opacity: 0, y: 14, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.97 }}
            transition={{ duration: 0.28, ease: STUDIO_EASE }}
            className="pointer-events-none fixed bottom-14 inset-x-0 z-30 flex justify-center px-4"
          >
            <div className="relative overflow-hidden rounded-2xl border border-[#e2a396]/45 px-4 py-3 studio-glass shadow-[0_18px_48px_-10px_rgba(185,59,82,0.28)]">
              <OrbitalBorderBeam
                size={64}
                duration={4}
                colorFrom="#f0c8bf"
                colorTo="#b93b52"
                radius={14}
              />
              <div className="relative z-10 flex items-center gap-2 font-display text-xs font-semibold text-[#f8eff1]">
                <CheckCircle2 className="h-4 w-4 text-[#90b8a3]" />
                <span>Hardware Exported · {exportSummary.filename}</span>
              </div>
              <div className="relative z-10 mt-1 flex items-center gap-3 font-mono text-[10px] text-[#c7b3b7] tabular-nums">
                <span>{exportSummary.triangleCount.toLocaleString()} tris</span>
                <span>·</span>
                <span>{formatBytes(exportSummary.byteLength)}</span>
                <span>·</span>
                <span>
                  {Math.round(exportSummary.boundsMm.width)}×
                  {Math.round(exportSummary.boundsMm.height)}×
                  {Math.round(exportSummary.boundsMm.depth)} mm
                </span>
                <span>·</span>
                <span>{exportSummary.massGrams.toFixed(1)} g PLA</span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
