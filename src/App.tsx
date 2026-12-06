import { useCallback, useState } from "react";
import { AnimatePresence, MotionConfig } from "motion/react";
import { BiometricPip } from "./components/BiometricPip";
import { BottomBar } from "./components/BottomBar";
import { ControlWing } from "./components/ControlWing";
import { HudOverlays } from "./components/HudOverlays";
import { TelemetryWing } from "./components/TelemetryWing";
import { TopBar } from "./components/TopBar";
import { CinematicIntro } from "./components/ui/CinematicIntro";
import { LiveCodeEcho } from "./components/ui/LiveCodeEcho";
import { StudioCursor } from "./components/ui/StudioCursor";
import { CockpitCalibrationLayer } from "./components/ui/StudioPrimitives";
import { PRESET_BY_ID } from "./constants";
import { useHoloForge } from "./hooks/useHoloForge";

export function App() {
  const { viewportRef, videoRef, pipCanvasRef, state, actions } = useHoloForge();
  const [showIntro, setShowIntro] = useState(true);
  const [introRunId, setIntroRunId] = useState(0);

  const handleIntroComplete = useCallback(
    (skipped = false): void => {
      setShowIntro(false);
      if (!skipped) {
        actions.replayIntro();
      }
    },
    [actions],
  );

  const handleReplayIntro = useCallback((): void => {
    setIntroRunId((n) => n + 1);
    setShowIntro(true);
  }, []);

  const voiceListening =
    state.voiceStatus === "listening" || state.voiceStatus === "starting";
  const presetMeta = PRESET_BY_ID[state.preset];

  return (
    <MotionConfig reducedMotion="user">
      <main className="relative h-screen w-screen overflow-hidden bg-black text-[#ede4e6] select-none">
        {/* Global Precision Physics Cursor active across both Screen 1 and Screen 2 */}
        <StudioCursor
          activeTool={state.brush.tool}
          brushRadius={state.brush.radius}
          interactionMode={state.interactionMode}
          introActive={showIntro}
        />

        {/* Multi-layered Pitch-Black Obsidian Studio Atmospheric Backdrop */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 64% 54% at 50% 45%, rgba(226, 163, 150, 0.048) 0%, rgba(28, 12, 16, 0.32) 46%, #000000 100%)",
          }}
        />
        <div className="pointer-events-none absolute inset-0 studio-dot-matrix" />
        <div className="pointer-events-none absolute inset-0 studio-grain" />

        {/* Full-viewport 3D WebGL Holographic Canvas (warms up silently behind Screen 1) */}
        <div
          ref={viewportRef}
          className="absolute inset-0 z-0 cursor-crosshair"
          aria-label="HoloForge 3D Viewport"
        />

        {/* Screen 1: Dedicated Signature Opening Showcase */}
        <AnimatePresence>
          {showIntro && (
            <CinematicIntro
              key={`intro-${introRunId}`}
              onComplete={handleIntroComplete}
            />
          )}
        </AnimatePresence>

        {/* Keep Vision PiP DOM (<video>/<canvas>) mounted from t=0 so HoloEngine boots immediately */}
        <div
          className={
            showIntro
              ? "pointer-events-none opacity-0"
              : "transition-opacity duration-500 opacity-100"
          }
          aria-hidden={showIntro}
        >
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
        </div>

        {/* Screen 2: HoloForge Studio Cockpit (Revealed cleanly after Screen 1 exits) */}
        {!showIntro && (
          <>
            {/* Subtle Hero Specimen Caption when Toast is idle */}
            {!state.toast && !(voiceListening && state.voiceTranscript) && (
              <div className="pointer-events-none fixed top-[74px] inset-x-0 z-10 hidden md:flex flex-col items-center text-center studio-card-enter">
                <span className="font-mono text-[9px] uppercase tracking-[0.28em] text-[#9c8489]">
                  {presetMeta.code} // Aerodynamic Specimen
                </span>
                <h1 className="mt-0.5 font-display text-sm font-medium tracking-tight text-[#ede4e6]/90">
                  {presetMeta.name}
                </h1>
              </div>
            )}

            {/* Live Typed-Code Command Stream beneath Specimen Caption */}
            <LiveCodeEcho
              preset={state.preset}
              brush={state.brush}
              visualMode={state.visualMode}
              wind={state.wind}
              slicer={state.slicer}
              metrics={state.metrics}
              isOptimizing={state.isOptimizing}
              exportSummary={state.exportSummary}
              suppressed={showIntro}
            />

            {/* Subtle Permanent Studio Maker Signature Badge (Bottom-Left) */}
            <button
              type="button"
              onClick={handleReplayIntro}
              title="HoloForge by-Arnavvv — Click to replay opening showcase"
              className="pointer-events-auto fixed bottom-3 left-3 z-20 hidden lg:inline-flex items-baseline rounded-xl px-3 py-1 studio-glass transition hover:border-white/30 studio-card-enter"
            >
              <span className="font-serif italic text-[17px] leading-none tracking-wide text-[#e2a396]">
                by-Arnavvv
              </span>
            </button>

            {/* Calibration brackets & optical boot sweep synced with Screen 2 reveal */}
            <CockpitCalibrationLayer key={`cal-${introRunId}`} />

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
              onSetInteractionMode={(mode) =>
                void actions.setInteractionMode(mode)
              }
              onUndo={actions.undo}
              onRedo={actions.redo}
              onReset={actions.resetMesh}
              onToggleVoice={actions.toggleVoice}
              onToggleMute={actions.toggleMute}
              onToggleFullscreen={() => void actions.toggleFullscreen()}
              onExportStl={actions.exportStl}
              onReplayIntro={handleReplayIntro}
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
          </>
        )}
      </main>
    </MotionConfig>
  );
}

export default App;
