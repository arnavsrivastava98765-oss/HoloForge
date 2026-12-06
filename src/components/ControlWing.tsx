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
            <h2 className="font-display text-xs font-semibold tracking-tight text-[#ede4e6]">
              Sculpting
            </h2>
            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={onToggleSymmetry}
              title="Toggle X-Axis Mirror Symmetry (S)"
              className={`flex items-center gap-1.5 rounded-lg border px-2 py-0.5 font-sans text-[11px] font-medium transition ${
                brush.symmetry
                  ? "border-[#b93b52]/55 bg-[#b93b52]/20 text-[#f8eff1] shadow-[0_0_14px_rgba(185,59,82,0.24)]"
                  : "border-white/10 bg-white/[0.03] text-[#c7b3b7] hover:border-[#e2a396]/25 hover:text-[#ede4e6]"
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
                        ? "border-[#e2a396]/45 text-[#f8eff1] font-semibold"
                        : "border-white/[0.08] bg-white/[0.02] text-[#c7b3b7] font-medium hover:border-[#e2a396]/25 hover:text-[#ede4e6]"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="sculpt-tool-pill"
                        transition={STUDIO_SPRING}
                        className="absolute inset-0 bg-gradient-to-b from-[#e2a396]/18 to-[#b93b52]/12 shadow-[inset_0_1px_0_rgba(240,200,191,0.22)]"
                      />
                    )}
                    <div className="relative z-10 flex items-center justify-between gap-1.5">
                      <span className="flex items-center gap-1.5">
                        <Icon
                          className={`h-3.5 w-3.5 ${
                            active ? "text-[#e2a396]" : "text-[#9c8489]"
                          }`}
                        />
                        <span>{tool.label}</span>
                      </span>
                      {active && (
                        <span className="h-1.5 w-1.5 rounded-full bg-[#e2a396] shadow-[0_0_8px_#e2a396]" />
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
                <span className="font-sans font-medium text-[#c7b3b7]">
                  Brush Radius
                </span>
                <span className="font-mono font-medium text-[#f0c8bf] tabular-nums">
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
                <span className="font-sans font-medium text-[#c7b3b7]">
                  Strength
                </span>
                <span className="font-mono font-medium text-[#f0c8bf] tabular-nums">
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
          <h2 className="font-display text-xs font-semibold tracking-tight text-[#ede4e6]">
            Surface Inspection
          </h2>

          <LayoutGroup id="control-visual-mode">
            <div className="grid grid-cols-3 gap-1 rounded-xl border border-white/[0.08] bg-black/55 p-0.5">
              <motion.button
                type="button"
                whileTap={{ scale: 0.95 }}
                onClick={() => onSetVisualMode("hologram")}
                className={`relative flex flex-col items-center gap-0.5 rounded-lg py-1.5 font-sans text-[11px] font-medium transition-colors ${
                  visualMode === "hologram" && !slicerActive
                    ? "text-[#f8eff1]"
                    : "text-[#9c8489] hover:text-[#ede4e6]"
                }`}
              >
                {visualMode === "hologram" && !slicerActive && (
                  <motion.span
                    layoutId="visual-mode-pill"
                    transition={STUDIO_SPRING}
                    className="absolute inset-0 rounded-lg border border-[#e2a396]/42 bg-[#e2a396]/16 shadow-[0_0_12px_rgba(226,163,150,0.18)]"
                  />
                )}
                <Sparkles
                  className={`relative z-10 h-3.5 w-3.5 ${
                    visualMode === "hologram" && !slicerActive
                      ? "text-[#e2a396]"
                      : "text-[#9c8489]"
                  }`}
                />
                <span className="relative z-10">Holo</span>
              </motion.button>

              <motion.button
                type="button"
                whileTap={{ scale: 0.95 }}
                onClick={() => onSetVisualMode("heatmap")}
                title="Aero Pressure Heatmap (H)"
                className={`relative flex flex-col items-center gap-0.5 rounded-lg py-1.5 font-sans text-[11px] font-medium transition-colors ${
                  visualMode === "heatmap"
                    ? "text-[#f8eff1]"
                    : "text-[#9c8489] hover:text-[#ede4e6]"
                }`}
              >
                {visualMode === "heatmap" && (
                  <motion.span
                    layoutId="visual-mode-pill"
                    transition={STUDIO_SPRING}
                    className="absolute inset-0 rounded-lg border border-[#d67a5c]/50 bg-[#d67a5c]/18 shadow-[0_0_14px_rgba(214,122,92,0.2)]"
                  />
                )}
                <Flame
                  className={`relative z-10 h-3.5 w-3.5 ${
                    visualMode === "heatmap" ? "text-[#e59277]" : "text-[#9c8489]"
                  }`}
                />
                <span className="relative z-10">Thermal</span>
              </motion.button>

              <motion.button
                type="button"
                whileTap={{ scale: 0.95 }}
                onClick={onToggleSlicer}
                title="Slicer Layer Preview (L)"
                className={`relative flex flex-col items-center gap-0.5 rounded-lg py-1.5 font-sans text-[11px] font-medium transition-colors ${
                  slicerActive
                    ? "text-[#f8eff1]"
                    : "text-[#9c8489] hover:text-[#ede4e6]"
                }`}
              >
                {slicerActive && (
                  <motion.span
                    layoutId="visual-mode-pill"
                    transition={STUDIO_SPRING}
                    className="absolute inset-0 rounded-lg border border-[#b93b52]/55 bg-[#b93b52]/22 shadow-[0_0_14px_rgba(185,59,82,0.25)]"
                  />
                )}
                <Layers
                  className={`relative z-10 h-3.5 w-3.5 ${
                    slicerActive ? "text-[#e56e83]" : "text-[#9c8489]"
                  }`}
                />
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
                    <span className="font-sans font-medium text-[#c7b3b7]">
                      Layer Cut Height
                    </span>
                    <span className="font-mono font-semibold text-[#e56e83] tabular-nums">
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
                    accentColor="rgba(185, 59, 82, 0.92)"
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </section>

        {/* Wind Tunnel Section */}
        <section className="space-y-2.5 border-t border-white/[0.08] pt-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xs font-semibold tracking-tight text-[#ede4e6]">
              Wind Tunnel
            </h2>
            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={onToggleWind}
              title="Toggle Wind Tunnel (W)"
              className={`flex items-center gap-1.5 rounded-lg border px-2 py-0.5 font-sans text-[11px] font-medium transition ${
                wind.enabled
                  ? "border-[#7ea892]/50 bg-[#7ea892]/16 text-[#e4f0ea] shadow-[0_0_16px_rgba(126,168,146,0.2)]"
                  : "border-white/10 bg-white/[0.03] text-[#c7b3b7] hover:border-[#e2a396]/25 hover:text-[#ede4e6]"
              }`}
            >
              <Wind className="h-3 w-3" />
              <span>{wind.enabled ? "Active" : "Standby"}</span>
            </motion.button>
          </div>

          <div className="space-y-3 pt-0.5">
            <div>
              <div className="mb-1.5 flex items-center justify-between text-[11px]">
                <span className="font-sans font-medium text-[#c7b3b7]">
                  Airflow Velocity
                </span>
                <span className="font-mono font-medium text-[#f0c8bf] tabular-nums">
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
                  wind.enabled ? "rgba(126, 168, 146, 0.9)" : undefined
                }
              />
            </div>
            <div>
              <div className="mb-1.5 flex items-center justify-between text-[11px]">
                <span className="font-sans font-medium text-[#c7b3b7]">
                  Angle of Attack
                </span>
                <span className="font-mono font-medium text-[#f0c8bf] tabular-nums">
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

        {/* Auto-Streamline Primary Action */}
        <motion.button
          type="button"
          whileHover={{ scale: 1.015 }}
          whileTap={{ scale: 0.97 }}
          onClick={onTriggerOptimize}
          disabled={isOptimizing}
          title="Auto-Streamline (Space)"
          className="relative w-full overflow-hidden rounded-xl border border-[#e2a396]/45 bg-gradient-to-r from-[#b93b52]/24 via-[#e2a396]/14 to-[#b93b52]/20 px-3 py-2.5 font-display text-xs font-semibold tracking-wide text-[#f8eff1] shadow-[0_12px_28px_-10px_rgba(185,59,82,0.32),inset_0_1px_0_rgba(240,200,191,0.24)] transition hover:border-[#f0c8bf]/75 disabled:cursor-wait"
        >
          <OrbitalBorderBeam
            size={64}
            duration={4.2}
            colorFrom="#f0c8bf"
            colorTo="#b93b52"
            radius={11}
          />
          {!isOptimizing && (
            <span
              className="pointer-events-none absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-[#f0c8bf]/20 to-transparent studio-shimmer-bar"
              aria-hidden="true"
            />
          )}
          {isOptimizing && (
            <span
              className="absolute inset-y-0 left-0 bg-[#b93b52]/35 transition-all duration-75"
              style={{ width: `${Math.round(optimizeProgress * 100)}%` }}
            />
          )}
          <span className="relative z-10 flex items-center justify-center gap-2">
            <Zap className="h-3.5 w-3.5 text-[#e2a396]" />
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
