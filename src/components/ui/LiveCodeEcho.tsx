import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { PRESET_BY_ID } from "../../constants";
import type {
  AeroMetricsSnapshot,
  BrushSettings,
  ExportSummary,
  PresetId,
  SlicerSettings,
  VisualMode,
  WindSettings,
} from "../../types";
import { STUDIO_EASE } from "./StudioPrimitives";

interface LiveCodeEchoProps {
  preset: PresetId;
  brush: BrushSettings;
  visualMode: VisualMode;
  wind: WindSettings;
  slicer: SlicerSettings;
  metrics: AeroMetricsSnapshot;
  isOptimizing: boolean;
  exportSummary: ExportSummary | null;
  suppressed: boolean;
}

/**
 * Displays a concise, live-typed CAD command snippet with blinking cursor
 * whenever geometry, airflow, shader mode, or brushes change.
 */
export function LiveCodeEcho({
  preset,
  brush,
  visualMode,
  wind,
  slicer,
  metrics,
  isOptimizing,
  exportSummary,
  suppressed,
}: LiveCodeEchoProps) {
  const prefersReduced = Boolean(useReducedMotion());
  const mountedRef = useRef(false);

  const [command, setCommand] = useState<string | null>(null);
  const [typedLen, setTypedLen] = useState(0);

  const emitCode = (line: string): void => {
    if (!mountedRef.current) {
      return;
    }
    setCommand(line);
  };

  useEffect(() => {
    const id = window.setTimeout(() => {
      mountedRef.current = true;
    }, 300);
    return () => window.clearTimeout(id);
  }, []);

  useEffect(() => {
    emitCode(
      `aero.solve({ Cd: ${metrics.dragCoefficient.toFixed(3)}, LD: ${metrics.liftToDragRatio.toFixed(2)} })`,
    );
  }, [metrics.sampledAt]);

  useEffect(() => {
    const meta = PRESET_BY_ID[preset];
    emitCode(`preset.load("${meta.code}", "${meta.name}")`);
  }, [preset]);

  useEffect(() => {
    emitCode(
      `mesh.${brush.tool}({ r: ${brush.radius.toFixed(2)}, str: ${(brush.strength * 100).toFixed(0)}%, mirror: ${brush.symmetry} })`,
    );
  }, [brush.tool, brush.radius, brush.strength, brush.symmetry]);

  useEffect(() => {
    emitCode(`surface.shader("${visualMode}")`);
  }, [visualMode]);

  useEffect(() => {
    if (slicer.enabled) {
      emitCode(`slice.plane({ height: "${slicer.layerPercent}%" })`);
    }
  }, [slicer.enabled, slicer.layerPercent]);

  useEffect(() => {
    emitCode(
      `cfd.tunnel({ active: ${wind.enabled}, vel: ${wind.speedKmh}, aoa: "${wind.angleOfAttackDeg >= 0 ? "+" : ""}${wind.angleOfAttackDeg}°" })`,
    );
  }, [wind.enabled, wind.speedKmh, wind.angleOfAttackDeg]);

  useEffect(() => {
    if (isOptimizing) {
      emitCode(`solver.streamline({ objective: "minCd", tris: ${metrics.triangleCount} })`);
    }
  }, [isOptimizing, metrics.triangleCount]);

  useEffect(() => {
    if (exportSummary) {
      emitCode(
        `io.exportSTL("${exportSummary.filename}", { tris: ${exportSummary.triangleCount} })`,
      );
    }
  }, [exportSummary]);

  useEffect(() => {
    if (!command) {
      return;
    }
    if (prefersReduced) {
      setTypedLen(command.length);
    } else {
      setTypedLen(0);
      let idx = 0;
      const timer = window.setInterval(() => {
        idx += 2;
        if (idx >= command.length) {
          setTypedLen(command.length);
          window.clearInterval(timer);
        } else {
          setTypedLen(idx);
        }
      }, 15);

      const hideTimer = window.setTimeout(() => {
        setCommand(null);
      }, 3600);

      return () => {
        window.clearInterval(timer);
        window.clearTimeout(hideTimer);
      };
    }

    const hideTimer = window.setTimeout(() => {
      setCommand(null);
    }, 3600);
    return () => window.clearTimeout(hideTimer);
  }, [command, prefersReduced]);

  return (
    <AnimatePresence>
      {command && !suppressed && (
        <motion.div
          key="live-code-echo"
          initial={prefersReduced ? false : { opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.18, ease: STUDIO_EASE }}
          className="pointer-events-none fixed top-[118px] inset-x-0 z-10 hidden md:flex justify-center px-4"
        >
          <div className="flex items-center gap-2 rounded-lg border border-sky-300/20 bg-[#050912]/72 px-2.5 py-1 backdrop-blur-md shadow-[0_10px_28px_-12px_rgba(0,0,0,0.8)]">
            <span className="h-1.5 w-1.5 rounded-full bg-sky-400/90 shadow-[0_0_6px_#38bdf8]" />
            <code className="font-mono text-[10px] tracking-tight text-sky-100/90 tabular-nums">
              {command.slice(0, typedLen)}
              <span className="studio-cursor-blink ml-0.5 text-sky-300">▌</span>
            </code>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
