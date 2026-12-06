import { MotionConfig } from "motion/react";
import { BiometricPip } from "./components/BiometricPip";
import { BottomBar } from "./components/BottomBar";
import { ControlWing } from "./components/ControlWing";
import { HudOverlays } from "./components/HudOverlays";
import { TelemetryWing } from "./components/TelemetryWing";
import { TopBar } from "./components/TopBar";
import { CockpitCalibrationLayer } from "./components/ui/StudioPrimitives";
import { PRESET_BY_ID } from "./constants";
import { useHoloForge } from "./hooks/useHoloForge";

export function App() {
  const { viewportRef, videoRef, pipCanvasRef, state, actions } = useHoloForge();

  const voiceListening =
    state.voiceStatus === "listening" || state.voiceStatus === "starting";
  const presetMeta = PRESET_BY_ID[state.preset];

  return (
    <MotionConfig reducedMotion="user">
      <main className="relative h-screen w-screen overflow-hidden bg-[#030509] text-slate-100 select-none">
        {/* Multi-layered Velvet Obsidian Studio Atmospheric Backdrop */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 68% 58% at 50% 44%, rgba(56, 189, 248, 0.11) 0%, rgba(12, 18, 32, 0.42) 48%, #030509 100%)",
          }}
        />
        <div className="pointer-events-none absolute inset-0 studio-dot-matrix" />
        <div className="pointer-events-none absolute inset-0 studio-grain" />

        {/* Subtle Hero Specimen Caption when Toast is idle */}
        {!state.toast && !(voiceListening && state.voiceTranscript) && (
          <div className="pointer-events-none fixed top-[74px] inset-x-0 z-10 hidden md:flex flex-col items-center text-center">
            <span className="font-mono text-[9px] uppercase tracking-[0.28em] text-slate-500">
              {presetMeta.code} // Aerodynamic Specimen
            </span>
            <h1 className="mt-0.5 font-display text-sm font-medium tracking-tight text-slate-200/85">
              {presetMeta.name}
            </h1>
          </div>
        )}

        {/* Full-viewport 3D WebGL Holographic Canvas */}
        <div
          ref={viewportRef}
          className="absolute inset-0 z-0 cursor-crosshair"
          aria-label="HoloForge 3D Viewport"
        />

        {/* Subtle calibration brackets & initial optical boot sweep */}
        <CockpitCalibrationLayer />

        {/* Precision Studio Glass HUD */}
        <TopBar
          preset={state.preset}
          interactionMode={state.interactionMode}
          fps={state.fps}
          rendererStatus={state.rendererStatus}
          canUndo={state.canUndo}
          canRedo={state.canRedo}
          muted={state.muted}
          isFullscreen={state.isFullscreen}
          voiceSupported={state.voiceSupported}
          voiceStatus={state.voiceStatus}
          onSelectPreset={actions.selectPreset}
          onSetInteractionMode={(mode) => void actions.setInteractionMode(mode)}
          onUndo={actions.undo}
          onRedo={actions.redo}
          onReset={actions.resetMesh}
          onToggleVoice={actions.toggleVoice}
          onToggleMute={actions.toggleMute}
          onToggleFullscreen={() => void actions.toggleFullscreen()}
          onExportStl={actions.exportStl}
        />

        <ControlWing
          brush={state.brush}
          visualMode={state.visualMode}
          wind={state.wind}
          slicer={state.slicer}
          isOptimizing={state.isOptimizing}
          optimizeProgress={state.optimizeProgress}
          onSelectTool={actions.setTool}
          onUpdateBrush={actions.updateBrush}
          onToggleSymmetry={actions.toggleSymmetry}
          onSetVisualMode={actions.setVisualMode}
          onToggleSlicer={actions.toggleSlicer}
          onSetSlicerLayer={actions.setSlicerLayer}
          onUpdateWind={actions.updateWind}
          onToggleWind={actions.toggleWind}
          onTriggerOptimize={actions.triggerOptimize}
        />

        <TelemetryWing
          preset={state.preset}
          metrics={state.metrics}
          sparkline={state.sparkline}
          brushHit={state.brushHit}
          visualMode={state.visualMode}
          windEnabled={state.wind.enabled}
        />

        <BiometricPip
          videoRef={videoRef}
          canvasRef={pipCanvasRef}
          visible={state.pipVisible}
          interactionMode={state.interactionMode}
          trackerStatus={state.trackerStatus}
          trackerMessage={state.trackerMessage}
          activeHands={state.activeHands}
          readout={state.gestureReadout}
          onToggleVisible={actions.togglePip}
          onSwitchToMouse={() => void actions.setInteractionMode("mouse")}
          onSwitchToHand={() => void actions.setInteractionMode("hand")}
        />

        <BottomBar
          interactionMode={state.interactionMode}
          pipVisible={state.pipVisible}
        />

        <HudOverlays
          toast={state.toast}
          exportSummary={state.exportSummary}
          voiceTranscript={state.voiceTranscript}
          voiceListening={voiceListening}
        />
      </main>
    </MotionConfig>
  );
}

export default App;
