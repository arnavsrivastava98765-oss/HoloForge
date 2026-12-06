import {
  AnimatePresence,
  LayoutGroup,
  motion,
  useReducedMotion,
} from "motion/react";
import {
  CircleDot,
  Flame,
  FlipHorizontal2,
  Layers,
  MoveUpRight,
  Scissors,
  Sparkles,
  Waves,
  Wind,
  Zap,
} from "lucide-react";
import { SCULPT_TOOLS } from "../constants";
import type {
  BrushSettings,
  SculptTool,
  SlicerSettings,
  VisualMode,
  WindSettings,
} from "../types";
import {
  OrbitalBorderBeam,
  SpotlightPanel,
  STUDIO_EASE,
  STUDIO_SPRING,
  StudioSlider,
} from "./ui/StudioPrimitives";

interface ControlWingProps {
  brush: BrushSettings;
  visualMode: VisualMode;
  wind: WindSettings;
  slicer: SlicerSettings;
  isOptimizing: boolean;
  optimizeProgress: number;
  onSelectTool: (tool: SculptTool) => void;
  onUpdateBrush: (patch: Partial<BrushSettings>) => void;
  onToggleSymmetry: () => void;
  onSetVisualMode: (mode: VisualMode) => void;
  onToggleSlicer: () => void;
  onSetSlicerLayer: (percent: number) => void;
  onUpdateWind: (patch: Partial<WindSettings>) => void;
  onToggleWind: () => void;
  onTriggerOptimize: () => void;
}

const TOOL_ICONS: Record<SculptTool, typeof MoveUpRight> = {
  pull: MoveUpRight,
  carve: Scissors,
  inflate: CircleDot,
  smooth: Waves,
};

export function ControlWing({
  brush,
  visualMode,
  wind,
  slicer,
  isOptimizing,
  optimizeProgress,
  onSelectTool,
  onUpdateBrush,
  onToggleSymmetry,
  onSetVisualMode,
  onToggleSlicer,
  onSetSlicerLayer,
  onUpdateWind,
  onToggleWind,
  onTriggerOptimize,
}: ControlWingProps) {
  const prefersReduced = useReducedMotion();
  const slicerActive = slicer.enabled || visualMode === "slicer";

  return (
    <motion.aside
      initial={prefersReduced ? false : { x: -24, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      transition={{ duration: 0.6, delay: 0.08, ease: STUDIO_EASE }}
      className="pointer-events-auto absolute left-3 top-[68px] z-20 w-[232px] 2xl:w-[264px]"
      aria-label="Sculpt and Wind Controls"
    >
      <SpotlightPanel className="max-h-[calc(100vh-124px)] overflow-y-auto stark-scroll rounded-[20px] p-3.5 space-y-3.5">
        {/* Sculpt Tools Section */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xs font-semibold tracking-tight text-white">
              Sculpting
            </h2>
            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={onToggleSymmetry}
              title="Toggle X-Axis Mirror Symmetry (S)"
              className={`flex items-center gap-1.5 rounded-lg border px-2 py-0.5 font-sans text-[11px] font-medium transition ${
                brush.symmetry
                  ? "border-violet-400/55 bg-violet-500/20 text-violet-100 shadow-[0_0_16px_rgba(139,92,246,0.28)]"
                  : "border-white/10 bg-white/[0.03] text-slate-300 hover:border-white/20 hover:text-white"
              }`}
            >
              <FlipHorizontal2 className="h-3 w-3" />
              <span>Mirror {brush.symmetry ? "On" : "Off"}</span>
            </motion.button>
          </div>

          <LayoutGroup id="control-sculpt-tool">
            <div className="grid grid-cols-2 gap-1.5">
              {SCULPT_TOOLS.map((tool) => {
                const active = brush.tool === tool.id;
                const Icon = TOOL_ICONS[tool.id];
                return (
                  <motion.button
                    key={tool.id}
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    onClick={() => onSelectTool(tool.id)}
                    title={tool.hint}
                    className={`relative overflow-hidden rounded-xl border px-2.5 py-2 text-left font-sans text-xs transition-colors ${
                      active
                        ? "border-sky-300/45 text-white font-semibold"
                        : "border-white/[0.07] bg-white/[0.02] text-slate-300 font-medium hover:border-white/20 hover:text-white"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="sculpt-tool-pill"
                        transition={STUDIO_SPRING}
                        className="absolute inset-0 bg-gradient-to-b from-sky-400/20 to-sky-500/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]"
                      />
                    )}
                    <div className="relative z-10 flex items-center justify-between gap-1.5">
                      <span className="flex items-center gap-1.5">
                        <Icon
                          className={`h-3.5 w-3.5 ${
                            active ? "text-sky-300" : "text-slate-400"
                          }`}
                        />
                        <span>{tool.label}</span>
                      </span>
                      {active && (
                        <span className="h-1.5 w-1.5 rounded-full bg-sky-300 shadow-[0_0_8px_#38bdf8]" />
                      )}
                    </div>
                  </motion.button>
                );
              })}
            </div>
          </LayoutGroup>

          <div className="space-y-3 pt-0.5">
            <div>
              <div className="mb-1.5 flex items-center justify-between text-[11px]">
                <span className="font-sans font-medium text-slate-300">
                  Brush Radius
                </span>
                <span className="font-mono font-medium text-sky-200 tabular-nums">
                  {brush.radius.toFixed(2)}
                </span>
              </div>
              <StudioSlider
                min={0.12}
                max={0.75}
                step={0.01}
                value={brush.radius}
                onChange={(v) => onUpdateBrush({ radius: v })}
                ariaLabel="Brush Radius"
              />
            </div>
            <div>
              <div className="mb-1.5 flex items-center justify-between text-[11px]">
                <span className="font-sans font-medium text-slate-300">
                  Strength
                </span>
                <span className="font-mono font-medium text-sky-200 tabular-nums">
                  {Math.round(brush.strength * 100)}%
                </span>
              </div>
              <StudioSlider
                min={0.04}
                max={0.32}
                step={0.01}
                value={brush.strength}
                onChange={(v) => onUpdateBrush({ strength: v })}
                ariaLabel="Brush Strength"
              />
            </div>
          </div>
        </section>

        {/* Display Mode & Slicer */}
        <section className="space-y-2.5 border-t border-white/[0.08] pt-3">
          <h2 className="font-display text-xs font-semibold tracking-tight text-white">
            Surface Inspection
          </h2>

          <LayoutGroup id="control-visual-mode">
            <div className="grid grid-cols-3 gap-1 rounded-xl border border-white/[0.08] bg-black/40 p-0.5">
              <motion.button
                type="button"
                whileTap={{ scale: 0.95 }}
                onClick={() => onSetVisualMode("hologram")}
                className={`relative flex flex-col items-center gap-0.5 rounded-lg py-1.5 font-sans text-[11px] font-medium transition-colors ${
                  visualMode === "hologram" && !slicerActive
                    ? "text-white"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                {visualMode === "hologram" && !slicerActive && (
                  <motion.span
                    layoutId="visual-mode-pill"
                    transition={STUDIO_SPRING}
                    className="absolute inset-0 rounded-lg border border-sky-300/40 bg-sky-400/15 shadow-[0_0_14px_rgba(56,189,248,0.2)]"
                  />
                )}
                <Sparkles className="relative z-10 h-3.5 w-3.5 text-sky-300" />
                <span className="relative z-10">Holo</span>
              </motion.button>

              <motion.button
                type="button"
                whileTap={{ scale: 0.95 }}
                onClick={() => onSetVisualMode("heatmap")}
                title="Aero Pressure Heatmap (H)"
                className={`relative flex flex-col items-center gap-0.5 rounded-lg py-1.5 font-sans text-[11px] font-medium transition-colors ${
                  visualMode === "heatmap"
                    ? "text-amber-50"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                {visualMode === "heatmap" && (
                  <motion.span
                    layoutId="visual-mode-pill"
                    transition={STUDIO_SPRING}
                    className="absolute inset-0 rounded-lg border border-amber-400/50 bg-amber-400/15 shadow-[0_0_14px_rgba(251,191,36,0.24)]"
                  />
                )}
                <Flame className="relative z-10 h-3.5 w-3.5 text-amber-300" />
                <span className="relative z-10">Thermal</span>
              </motion.button>

              <motion.button
                type="button"
                whileTap={{ scale: 0.95 }}
                onClick={onToggleSlicer}
                title="Slicer Layer Preview (L)"
                className={`relative flex flex-col items-center gap-0.5 rounded-lg py-1.5 font-sans text-[11px] font-medium transition-colors ${
                  slicerActive
                    ? "text-rose-50"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                {slicerActive && (
                  <motion.span
                    layoutId="visual-mode-pill"
                    transition={STUDIO_SPRING}
                    className="absolute inset-0 rounded-lg border border-rose-400/50 bg-rose-500/20 shadow-[0_0_14px_rgba(251,113,133,0.24)]"
                  />
                )}
                <Layers className="relative z-10 h-3.5 w-3.5 text-rose-300" />
                <span className="relative z-10">Slicer</span>
              </motion.button>
            </div>
          </LayoutGroup>

          <AnimatePresence initial={false}>
            {slicerActive && (
              <motion.div
                initial={{ opacity: 0, height: 0, y: -4 }}
                animate={{ opacity: 1, height: "auto", y: 0 }}
                exit={{ opacity: 0, height: 0, y: -4 }}
                transition={{ duration: 0.24, ease: STUDIO_EASE }}
                className="overflow-hidden"
              >
                <div className="rounded-xl p-2.5 studio-subpanel">
                  <div className="mb-1.5 flex items-center justify-between text-[11px]">
                    <span className="font-sans font-medium text-slate-300">
                      Layer Cut Height
                    </span>
                    <span className="font-mono font-semibold text-rose-300 tabular-nums">
                      {slicer.layerPercent}%
                    </span>
                  </div>
                  <StudioSlider
                    min={0}
                    max={100}
                    step={1}
                    value={slicer.layerPercent}
                    onChange={onSetSlicerLayer}
                    ariaLabel="Slicer Layer Height"
                    accentColor="rgba(251, 113, 133, 0.88)"
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </section>

        {/* Wind Tunnel Section */}
        <section className="space-y-2.5 border-t border-white/[0.08] pt-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xs font-semibold tracking-tight text-white">
              Wind Tunnel
            </h2>
            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={onToggleWind}
              title="Toggle Wind Tunnel (W)"
              className={`flex items-center gap-1.5 rounded-lg border px-2 py-0.5 font-sans text-[11px] font-medium transition ${
                wind.enabled
                  ? "border-emerald-400/55 bg-emerald-500/20 text-emerald-100 shadow-[0_0_16px_rgba(52,211,153,0.28)]"
                  : "border-white/10 bg-white/[0.03] text-slate-300 hover:border-white/20 hover:text-white"
              }`}
            >
              <Wind className="h-3 w-3" />
              <span>{wind.enabled ? "Active" : "Standby"}</span>
            </motion.button>
          </div>

          <div className="space-y-3 pt-0.5">
            <div>
              <div className="mb-1.5 flex items-center justify-between text-[11px]">
                <span className="font-sans font-medium text-slate-300">
                  Airflow Velocity
                </span>
                <span className="font-mono font-medium text-sky-200 tabular-nums">
                  {wind.speedKmh} km/h
                </span>
              </div>
              <StudioSlider
                min={20}
                max={300}
                step={5}
                value={wind.speedKmh}
                onChange={(v) => onUpdateWind({ speedKmh: v })}
                ariaLabel="Wind Speed"
                accentColor={
                  wind.enabled ? "rgba(52, 211, 153, 0.9)" : undefined
                }
              />
            </div>
            <div>
              <div className="mb-1.5 flex items-center justify-between text-[11px]">
                <span className="font-sans font-medium text-slate-300">
                  Angle of Attack
                </span>
                <span className="font-mono font-medium text-sky-200 tabular-nums">
                  {wind.angleOfAttackDeg > 0
                    ? `+${wind.angleOfAttackDeg}°`
                    : `${wind.angleOfAttackDeg}°`}
                </span>
              </div>
              <StudioSlider
                min={-20}
                max={20}
                step={1}
                value={wind.angleOfAttackDeg}
                onChange={(v) => onUpdateWind({ angleOfAttackDeg: v })}
                ariaLabel="Angle of Attack"
              />
            </div>
          </div>
        </section>

        {/* Stark Auto-Streamline Primary Action */}
        <motion.button
          type="button"
          whileHover={{ scale: 1.015 }}
          whileTap={{ scale: 0.97 }}
          onClick={onTriggerOptimize}
          disabled={isOptimizing}
          title="Stark Auto-Streamline (Space)"
          className="relative w-full overflow-hidden rounded-xl border border-sky-300/40 bg-gradient-to-r from-sky-500/20 via-cyan-500/15 to-emerald-500/20 px-3 py-2.5 font-display text-xs font-semibold tracking-wide text-white shadow-[0_12px_28px_-10px_rgba(56,189,248,0.35),inset_0_1px_0_rgba(255,255,255,0.22)] transition hover:border-sky-200/75 disabled:cursor-wait"
        >
          <OrbitalBorderBeam
            size={64}
            duration={4.2}
            colorFrom="#38bdf8"
            colorTo="#34d399"
            radius={11}
          />
          {!isOptimizing && (
            <span
              className="pointer-events-none absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/15 to-transparent studio-shimmer-bar"
              aria-hidden="true"
            />
          )}
          {isOptimizing && (
            <span
              className="absolute inset-y-0 left-0 bg-sky-400/30 transition-all duration-75"
              style={{ width: `${Math.round(optimizeProgress * 100)}%` }}
            />
          )}
          <span className="relative z-10 flex items-center justify-center gap-2">
            <Zap className="h-3.5 w-3.5 text-sky-300" />
            <span>
              {isOptimizing
                ? `Streamlining ${Math.round(optimizeProgress * 100)}%`
                : "Auto-Streamline"}
            </span>
          </span>
        </motion.button>
      </SpotlightPanel>
    </motion.aside>
  );
}
