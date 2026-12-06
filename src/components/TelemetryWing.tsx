import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Activity } from "lucide-react";
import { PRESET_BY_ID } from "../constants";
import type {
  AeroMetricsSnapshot,
  BrushHit,
  PresetId,
  VisualMode,
} from "../types";
import { formatCompact, formatDuration } from "../utils/math";
import { DragSparkline } from "./DragSparkline";
import {
  KineticDecode,
  SpotlightPanel,
  STUDIO_EASE,
} from "./ui/StudioPrimitives";

interface TelemetryWingProps {
  preset: PresetId;
  metrics: AeroMetricsSnapshot;
  sparkline: readonly number[];
  brushHit: BrushHit | null;
  visualMode: VisualMode;
  windEnabled: boolean;
}

export function TelemetryWing({
  preset,
  metrics,
  sparkline,
  brushHit,
  visualMode,
  windEnabled,
}: TelemetryWingProps) {
  const prefersReduced = useReducedMotion();
  const presetMeta = PRESET_BY_ID[preset];

  return (
    <motion.aside
      initial={prefersReduced ? false : { x: 24, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      transition={{ duration: 0.6, delay: 0.14, ease: STUDIO_EASE }}
      className="pointer-events-auto absolute right-3 top-[68px] z-20 w-[232px] 2xl:w-[264px]"
      aria-label="Aerodynamic and Print Telemetry"
    >
      <SpotlightPanel className="max-h-[calc(100vh-286px)] overflow-y-auto stark-scroll rounded-[20px] p-3.5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-1.5 font-display text-xs font-semibold tracking-tight text-[#ede4e6]">
            <Activity className="h-3.5 w-3.5 text-[#e2a396]" />
            <span>Aero Telemetry</span>
          </h2>
          <span className="rounded-md border border-[#e2a396]/25 bg-[#b93b52]/14 px-1.5 py-0.5 font-mono text-[9px] font-semibold tracking-wider text-[#f0c8bf]">
            <KineticDecode text={presetMeta.code} />
          </span>
        </div>

        {/* Hero KPI: Drag Coefficient & L/D Efficiency + Sparkline */}
        <div className="space-y-2.5 border-t border-white/[0.08] pt-2.5">
          <div className="flex items-end justify-between">
            <div>
              <div className="font-sans text-[11px] font-medium text-[#9c8489]">
                Drag Coeff (Cd)
              </div>
              <div className="font-display text-[30px] leading-none font-bold tracking-tight text-[#f8eff1] tabular-nums mt-0.5">
                {formatCompact(metrics.dragCoefficient, 3)}
              </div>
            </div>
            <div className="text-right">
              <div className="font-sans text-[11px] font-medium text-[#9c8489]">
                L/D Ratio
              </div>
              <div className="font-display text-lg leading-tight font-semibold text-[#90b8a3] tabular-nums mt-0.5">
                {formatCompact(metrics.liftToDragRatio, 2)}
              </div>
            </div>
          </div>

          <DragSparkline values={sparkline} />
        </div>

        {/* Surface & Print Fabrication Metrics */}
        <div className="grid grid-cols-2 gap-1.5 border-t border-white/[0.08] pt-3">
          <MetricTile
            label="Area"
            value={`${formatCompact(metrics.frontalAreaCm2, 1)} cm²`}
          />
          <MetricTile
            label="Volume"
            value={`${formatCompact(metrics.volumeCm3, 1)} cm³`}
          />
          <MetricTile
            label="PLA Mass"
            value={`${formatCompact(metrics.massGrams, 1)} g`}
          />
          <MetricTile
            label="Print Time"
            value={formatDuration(metrics.printTimeMinutes)}
          />
        </div>

        {/* CAD Geometry Specs */}
        <div className="space-y-1.5 border-t border-white/[0.08] pt-2.5 text-[11px] tabular-nums">
          <div className="flex items-center justify-between">
            <span className="font-sans text-[#9c8489]">Dimensions</span>
            <span className="font-mono font-medium text-[#ede4e6]">
              {Math.round(metrics.boundsMm.width)}×
              {Math.round(metrics.boundsMm.height)}×
              {Math.round(metrics.boundsMm.depth)} mm
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="font-sans text-[#9c8489]">Triangles</span>
            <span className="font-mono font-medium text-[#f0c8bf]">
              {metrics.triangleCount.toLocaleString()}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="font-sans text-[#9c8489]">Surface Probe</span>
            <span className="font-mono text-[#c7b3b7]">
              {brushHit
                ? `${brushHit.point.x.toFixed(2)}, ${brushHit.point.y.toFixed(2)}`
                : "Hover Mesh"}
            </span>
          </div>
        </div>

        <AnimatePresence initial={false}>
          {(visualMode === "heatmap" || windEnabled) && (
            <motion.div
              initial={{ opacity: 0, height: 0, y: -4 }}
              animate={{ opacity: 1, height: "auto", y: 0 }}
              exit={{ opacity: 0, height: 0, y: -4 }}
              transition={{ duration: 0.24, ease: STUDIO_EASE }}
              className="overflow-hidden"
            >
              <div className="border-t border-white/[0.08] pt-2.5 space-y-1.5">
                <div className="flex justify-between font-sans text-[10px] font-medium text-[#9c8489]">
                  <span>Wake</span>
                  <span>Laminar</span>
                  <span>Stagnation</span>
                </div>
                <div
                  className="h-1.5 w-full rounded-full shadow-[0_0_12px_rgba(226,163,150,0.16)]"
                  style={{
                    background:
                      "linear-gradient(90deg, #181013 0%, #5e454b 28%, #e2a396 54%, #b93b52 78%, #e11d48 100%)",
                  }}
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </SpotlightPanel>
    </motion.aside>
  );
}

function MetricTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl px-2.5 py-2 studio-subpanel transition-colors hover:border-[#e2a396]/35">
      <div className="truncate font-sans text-[10px] font-medium text-[#9c8489]">
        {label}
      </div>
      <div className="mt-0.5 truncate font-mono text-xs font-semibold text-[#f8eff1] tabular-nums">
        {value}
      </div>
    </div>
  );
}
