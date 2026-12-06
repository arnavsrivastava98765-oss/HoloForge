import { motion, useReducedMotion } from "motion/react";
import { HOTKEY_HINTS } from "../constants";
import type { InteractionMode } from "../types";
import { STUDIO_EASE } from "./ui/StudioPrimitives";

interface BottomBarProps {
  interactionMode: InteractionMode;
  pipVisible: boolean;
}

export function BottomBar({ interactionMode, pipVisible }: BottomBarProps) {
  const prefersReduced = useReducedMotion();

  return (
    <div className="pointer-events-none fixed bottom-3 inset-x-0 z-20 hidden md:flex justify-center px-4">
      <motion.footer
        initial={prefersReduced ? false : { y: 16, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.55, delay: 0.24, ease: STUDIO_EASE }}
        className={`relative flex items-center gap-3 rounded-xl px-3.5 py-1.5 studio-glass transition-all ${
          pipVisible
            ? "max-w-[calc(100vw-512px)]"
            : "max-w-[calc(100vw-360px)]"
        }`}
      >
        <span className="truncate font-sans text-[11px] font-medium text-[#e0d2d5]">
          {interactionMode === "mouse"
            ? "Left-drag Sculpt · Right-drag Orbit · Scroll Zoom"
            : "Hands Closer/Back Zoom · Open Palm Turn · R-Pinch Sculpt · L-Fist Mirror · R-Peace Wind"}
        </span>

        <span className="hidden xl:block h-3.5 w-px bg-white/10 shrink-0" />

        <div className="hidden xl:flex items-center gap-2 shrink-0">
          {HOTKEY_HINTS.map((item) => (
            <span
              key={item.key}
              className="flex items-center gap-1 font-sans text-[10px] text-[#9c8489]"
            >
              <kbd className="rounded-md border border-[#e2a396]/25 bg-black/65 px-1.5 py-[1px] font-mono text-[9px] font-medium text-[#e2a396] shadow-[inset_0_1px_0_rgba(240,200,191,0.08)]">
                {item.key}
              </kbd>
              <span>{item.label}</span>
            </span>
          ))}
        </div>

        <span className="hidden 2xl:block h-3.5 w-px bg-white/10 shrink-0" />
        <span className="hidden 2xl:inline-flex items-baseline shrink-0 font-serif italic text-[15px] leading-none tracking-wide text-[#e2a396]">
          by-Arnavvv
        </span>
      </motion.footer>
    </div>
  );
}
