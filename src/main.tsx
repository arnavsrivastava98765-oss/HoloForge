import { Component, StrictMode, type ErrorInfo, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

interface ErrorBoundaryState {
  error: Error | null;
}

class StarkErrorBoundary extends Component<
  { children: ReactNode },
  ErrorBoundaryState
> {
  public state: ErrorBoundaryState = { error: null };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  public componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error("HoloForge runtime error:", error, info);
  }

  public render(): ReactNode {
    if (this.state.error) {
      return (
        <div className="flex h-screen w-screen items-center justify-center bg-[#03060c] p-6 text-slate-100">
          <div className="max-w-lg rounded-xl border border-rose-400/50 bg-[#060e1a]/90 p-5 font-mono text-xs shadow-2xl">
            <div className="text-rose-300 font-semibold tracking-wider uppercase">
              HoloForge Runtime Fault
            </div>
            <p className="mt-2 text-slate-300">{this.state.error.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-4 rounded-lg border border-cyan-400/50 bg-cyan-400/15 px-3 py-1.5 text-cyan-200 hover:bg-cyan-400/25"
            >
              REINITIALIZE WORKSHOP
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const rootElement = document.getElementById("root");
if (!rootElement) {
  throw new Error("Root element #root was not found.");
}

createRoot(rootElement).render(
  <StrictMode>
    <StarkErrorBoundary>
      <App />
    </StarkErrorBoundary>
  </StrictMode>,
);
