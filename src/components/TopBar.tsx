import { LayoutGroup, motion, useReducedMotion } from "motion/react";
import {
  Download,
  Hand,
  Maximize2,
  Minimize2,
  Mic,
  MicOff,
  MousePointer2,
  Play,
  Redo2,
  RotateCcw,
  Undo2,
  Volume2,
  VolumeX,
} from "lucide-react";
import { PRESETS } from "../constants";
import type { InteractionMode, PresetId, RendererStatus } from "../types";
import type { VoiceStatus } from "../vision/VoiceCommander";
import {
  KineticDecode,
  OrbitalBorderBeam,
  SpotlightPanel,
  STUDIO_EASE,
  STUDIO_SPRING,
} from "./ui/StudioPrimitives";

interface TopBarProps {
  preset: PresetId;
  interactionMode: InteractionMode;
  fps: number;
  rendererStatus: RendererStatus;
  canUndo: boolean;
  canRedo: boolean;
  muted: boolean;
  isFullscreen: boolean;
  voiceSupported: boolean;
  voiceStatus: VoiceStatus;
  onSelectPreset: (preset: PresetId) => void;
  onSetInteractionMode: (mode: InteractionMode) => void;
  onUndo: () => void;
  onRedo: () => void;
  onReset: () => void;
  onToggleVoice: () => void;
  onToggleMute: () => void;
  onToggleFullscreen: () => void;
  onExportStl: () => void;
  onReplayIntro?: () => void;
}

export function TopBar({
  preset,
  interactionMode,
  fps,
  rendererStatus,
  canUndo,
  canRedo,
  muted,
  isFullscreen,
  voiceSupported,
  voiceStatus,
  onSelectPreset,
  onSetInteractionMode,
  onUndo,
  onRedo,
  onReset,
  onToggleVoice,
  onToggleMute,
  onToggleFullscreen,
  onExportStl,
  onReplayIntro,
}: TopBarProps) {
  const prefersReduced = useReducedMotion();
  const voiceListening = voiceStatus === "listening" || voiceStatus === "starting";
  const engineOnline = rendererStatus === "ready" || rendererStatus === "restored";

  return (
    <motion.header
      initial={prefersReduced ? false : { y: -20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.55, ease: STUDIO_EASE }}
      className="pointer-events-auto absolute top-3 left-3 right-3 z-30"
    >
      <SpotlightPanel className="flex items-center justify-between gap-2.5 rounded-2xl px-3.5 py-2">
        {/* Left: Brand Core & Engine Status */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="relative flex h-8 w-8 items-center justify-center rounded-xl border border-white/15 bg-black/60 shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]">
            <motion.svg
              viewBox="0 0 28 28"
              className="h-5 w-5"
              animate={prefersReduced ? undefined : { rotate: 360 }}
              transition={{ repeat: Infinity, duration: 18, ease: "linear" }}
              aria-hidden="true"
            >
              <circle
                cx="14"
                cy="14"
                r="10"
                fill="none"
                stroke="rgba(185, 59, 82, 0.45)"
                strokeWidth="1.25"
                strokeDasharray="10 5"
              />
              <circle
                cx="14"
                cy="14"
                r="6"
                fill="none"
                stroke="#e2a396"
                strokeWidth="1.6"
                strokeDasharray="16 8"
              />
            </motion.svg>
            <span className="absolute h-1.5 w-1.5 rounded-full bg-[#f0c8bf] shadow-[0_0_8px_#e2a396]" />
          </div>

          <div className="leading-tight">
            <div className="flex items-center gap-2">
              <KineticDecode
                text="HOLOFORGE"
                durationMs={420}
                className="font-display text-[13px] font-bold tracking-[0.16em] text-[#ede4e6]"
              />
              <span className="hidden 2xl:inline-block rounded-md border border-[#e2a396]/25 bg-[#b93b52]/15 px-1.5 py-0.5 font-mono text-[9px] font-medium tracking-wider text-[#e2a396]">
                ATELIER
              </span>
            </div>
            <div className="mt-0.5 flex items-center gap-1.5 font-sans text-[11px] text-[#9c8489] tabular-nums">
              <span className="relative flex h-2 w-2 items-center justify-center">
                {engineOnline && !prefersReduced && (
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#7ea892]/55" />
                )}
                <span
                  className={`relative h-1.5 w-1.5 rounded-full ${
                    engineOnline
                      ? "bg-[#7ea892] shadow-[0_0_8px_#7ea892]"
                      : "bg-[#b93b52]"
                  }`}
                />
              </span>
              <span className="font-mono text-[10px] font-medium text-[#e0d2d5]">
                {fps} FPS
              </span>
              <span className="text-[#69565a]">·</span>
              <span className="capitalize text-[#9c8489]">{rendererStatus}</span>
            </div>
          </div>
        </div>

        {/* Center: Mode Switch + CAD Preset Tabs */}
        <div className="flex items-center gap-2.5 overflow-x-auto no-scrollbar">
          <LayoutGroup id="top-interaction-mode">
            <div
              className="flex items-center rounded-xl border border-white/10 bg-black/65 p-0.5 shrink-0"
              role="group"
              aria-label="Interaction Mode"
            >
              <motion.button
                type="button"
                whileTap={{ scale: 0.96 }}
                onClick={() => void onSetInteractionMode("mouse")}
                className={`relative flex items-center gap-1.5 rounded-lg px-2.5 py-1 font-sans text-[11px] font-medium transition-colors ${
                  interactionMode === "mouse"
                    ? "text-[#f8eff1]"
                    : "text-[#9c8489] hover:text-[#ede4e6]"
                }`}
              >
                {interactionMode === "mouse" && (
                  <motion.span
                    layoutId="top-mode-pill"
                    transition={STUDIO_SPRING}
                    className="absolute inset-0 rounded-lg border border-[#e2a396]/42 bg-[#e2a396]/15 shadow-[0_0_16px_rgba(226,163,150,0.18),inset_0_1px_0_rgba(240,200,191,0.22)]"
                  />
                )}
                <MousePointer2
                  className={`relative z-10 h-3.5 w-3.5 ${
                    interactionMode === "mouse" ? "text-[#e2a396]" : "text-[#9c8489]"
                  }`}
                />
                <span className="relative z-10">Mouse Studio</span>
              </motion.button>

              <motion.button
                type="button"
                whileTap={{ scale: 0.96 }}
                onClick={() => void onSetInteractionMode("hand")}
                className={`relative flex items-center gap-1.5 rounded-lg px-2.5 py-1 font-sans text-[11px] font-medium transition-colors ${
                  interactionMode === "hand"
                    ? "text-[#f8eff1]"
                    : "text-[#9c8489] hover:text-[#ede4e6]"
                }`}
              >
                {interactionMode === "hand" && (
                  <motion.span
                    layoutId="top-mode-pill"
                    transition={STUDIO_SPRING}
                    className="absolute inset-0 rounded-lg border border-[#b93b52]/55 bg-[#b93b52]/20 shadow-[0_0_16px_rgba(185,59,82,0.24),inset_0_1px_0_rgba(240,200,191,0.18)]"
                  />
                )}
                <Hand
                  className={`relative z-10 h-3.5 w-3.5 ${
                    interactionMode === "hand" ? "text-[#e58899]" : "text-[#9c8489]"
                  }`}
                />
                <span className="relative z-10">Hand Tracking</span>
              </motion.button>
            </div>
          </LayoutGroup>

          <div className="h-5 w-px bg-white/10 shrink-0" />

          <LayoutGroup id="top-preset-switcher">
            <nav
              className="flex items-center gap-1 rounded-xl border border-white/[0.08] bg-black/55 p-0.5 shrink-0"
              aria-label="CAD Presets"
            >
              {PRESETS.map((item) => {
                const active = item.id === preset;
                return (
                  <motion.button
                    key={item.id}
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    onClick={() => onSelectPreset(item.id)}
                    title={`${item.name} (Hotkey ${item.hotkey})`}
                    className={`relative flex items-center gap-1.5 rounded-lg px-2.5 py-1 font-sans text-[11px] transition-colors ${
                      active
                        ? "font-semibold text-[#f8eff1]"
                        : "font-medium text-[#9c8489] hover:text-[#ede4e6]"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="top-preset-pill"
                        transition={STUDIO_SPRING}
                        className="absolute inset-0 rounded-lg border border-[#e2a396]/38 bg-gradient-to-b from-[#e2a396]/[0.14] to-[#b93b52]/[0.09] shadow-[0_0_14px_rgba(226,163,150,0.15),inset_0_1px_0_rgba(240,200,191,0.2)]"
                      />
                    )}
                    <span
                      className={`relative z-10 font-mono text-[10px] tabular-nums ${
                        active ? "text-[#e2a396]" : "text-[#7d676b]"
                      }`}
                    >
                      {item.hotkey}
                    </span>
                    <span className="relative z-10 whitespace-nowrap">
                      {item.shortName}
                    </span>
                  </motion.button>
                );
              })}
            </nav>
          </LayoutGroup>
        </div>

        {/* Right: History, Voice, Audio, Fullscreen, Export */}
        <div className="flex items-center gap-1.5 shrink-0">
          <div className="flex items-center rounded-xl border border-white/10 bg-black/65 p-0.5">
            <motion.button
              type="button"
              whileTap={{ scale: 0.9 }}
              onClick={onUndo}
              disabled={!canUndo}
              title="Undo (Z)"
              aria-label="Undo"
              className="rounded-lg p-1.5 text-[#c7b3b7] transition hover:bg-white/10 hover:text-[#ede4e6] disabled:opacity-25 disabled:pointer-events-none"
            >
              <Undo2 className="h-3.5 w-3.5" />
            </motion.button>
            <motion.button
              type="button"
              whileTap={{ scale: 0.9 }}
              onClick={onRedo}
              disabled={!canRedo}
              title="Redo (Y)"
              aria-label="Redo"
              className="rounded-lg p-1.5 text-[#c7b3b7] transition hover:bg-white/10 hover:text-[#ede4e6] disabled:opacity-25 disabled:pointer-events-none"
            >
              <Redo2 className="h-3.5 w-3.5" />
            </motion.button>
            <motion.button
              type="button"
              whileTap={{ scale: 0.9 }}
              onClick={onReset}
              title="Reset Geometry (R)"
              aria-label="Reset Geometry"
              className="rounded-lg p-1.5 text-[#c7b3b7] transition hover:bg-white/10 hover:text-[#ede4e6]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </motion.button>
          </div>

          <motion.button
            type="button"
            whileTap={{ scale: 0.95 }}
            onClick={onToggleVoice}
            title={
              voiceSupported
                ? "Toggle Atelier Voice Co-Pilot"
                : "Voice Co-Pilot unavailable in this browser"
            }
            className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 font-sans text-[11px] font-medium transition ${
              !voiceSupported
                ? "border-white/10 bg-black/50 text-[#7d676b]"
                : voiceListening
                  ? "border-[#7ea892]/55 bg-[#7ea892]/15 text-[#e4f0ea] shadow-[0_0_18px_rgba(126,168,146,0.22)]"
                  : "border-white/10 bg-black/65 text-[#c7b3b7] hover:border-[#e2a396]/30 hover:text-[#ede4e6]"
            }`}
          >
            {voiceListening ? (
              <>
                <Mic className="h-3.5 w-3.5 text-[#90b8a3]" />
                <span className="flex items-end gap-[2px] h-3">
                  <span className="voice-bar w-[2px] h-full bg-[#90b8a3] rounded-full" />
                  <span
                    className="voice-bar w-[2px] h-full bg-[#90b8a3] rounded-full"
                    style={{ animationDelay: "0.18s" }}
                  />
                  <span
                    className="voice-bar w-[2px] h-full bg-[#90b8a3] rounded-full"
                    style={{ animationDelay: "0.35s" }}
                  />
                </span>
              </>
            ) : (
              <>
                <MicOff className="h-3.5 w-3.5" />
                <span className="hidden 2xl:inline">
                  {voiceSupported ? "Voice" : "No Mic"}
                </span>
              </>
            )}
          </motion.button>

          <motion.button
            type="button"
            whileTap={{ scale: 0.92 }}
            onClick={onToggleMute}
            title={muted ? "Unmute Synthesized Audio" : "Mute Synthesized Audio"}
            aria-label={muted ? "Unmute Audio" : "Mute Audio"}
            className={`rounded-xl border p-1.5 transition ${
              muted
                ? "border-white/10 bg-black/65 text-[#7d676b] hover:text-[#c7b3b7]"
                : "border-[#e2a396]/35 bg-[#e2a396]/12 text-[#f0c8bf] hover:bg-[#e2a396]/22"
            }`}
          >
            {muted ? (
              <VolumeX className="h-3.5 w-3.5" />
            ) : (
              <Volume2 className="h-3.5 w-3.5" />
            )}
          </motion.button>

          <motion.button
            type="button"
            whileTap={{ scale: 0.92 }}
            onClick={() => void onToggleFullscreen()}
            title="Toggle Fullscreen (F)"
            aria-label="Toggle Fullscreen"
            className="rounded-xl border border-white/10 bg-black/65 p-1.5 text-[#c7b3b7] transition hover:border-[#e2a396]/35 hover:text-[#ede4e6]"
          >
            {isFullscreen ? (
              <Minimize2 className="h-3.5 w-3.5" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5" />
            )}
          </motion.button>

          {onReplayIntro && (
            <motion.button
              type="button"
              whileTap={{ scale: 0.92 }}
              onClick={onReplayIntro}
              title="Replay Opening Sequence"
              aria-label="Replay Opening Sequence"
              className="hidden sm:inline-flex rounded-xl border border-white/10 bg-black/65 p-1.5 text-[#c7b3b7] transition hover:border-[#e2a396]/40 hover:text-[#f0c8bf]"
            >
              <Play className="h-3.5 w-3.5" />
            </motion.button>
          )}

          <motion.button
            type="button"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.96 }}
            onClick={onExportStl}
            title="Export Watertight Binary .STL (E)"
            className="relative flex items-center gap-1.5 overflow-hidden rounded-xl border border-[#e2a396]/45 bg-gradient-to-b from-[#e2a396]/22 to-[#b93b52]/20 px-3 py-1.5 font-sans text-[11px] font-semibold tracking-wide text-[#f8eff1] shadow-[0_0_24px_-6px_rgba(185,59,82,0.35),inset_0_1px_0_rgba(240,200,191,0.28)] transition hover:border-[#f0c8bf]/75"
          >
            <OrbitalBorderBeam
              size={44}
              duration={4.5}
              colorFrom="#f0c8bf"
              colorTo="#b93b52"
              radius={10}
            />
            <Download className="relative z-10 h-3.5 w-3.5 text-[#f0c8bf]" />
            <span className="relative z-10">Export .STL</span>
          </motion.button>
        </div>
      </SpotlightPanel>
    </motion.header>
  );
}
