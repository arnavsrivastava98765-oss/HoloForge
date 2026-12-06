/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        void: "#030509",
        obsidian: "#080c14",
        hud: "rgba(8, 12, 20, 0.78)",
        cyan: {
          stark: "#38bdf8",
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', '"Space Grotesk"', "system-ui", "sans-serif"],
        display: ['"Space Grotesk"', '"Plus Jakarta Sans"', "system-ui", "sans-serif"],
        hero: ['"Syne"', '"Space Grotesk"', "system-ui", "sans-serif"],
        serif: ['"Instrument Serif"', "Georgia", "serif"],
        script: ['"Great Vibes"', '"Pinyon Script"', "cursive"],
        mono: ['"JetBrains Mono"', "ui-monospace", "SFMono-Regular", "monospace"],
      },
      boxShadow: {
        "stark-glow":
          "0 18px 44px -14px rgba(0, 0, 0, 0.78), 0 0 28px -8px rgba(56, 189, 248, 0.2), inset 0 1px 0 rgba(255, 255, 255, 0.12)",
        "stark-active":
          "0 0 22px -6px rgba(56, 189, 248, 0.32), inset 0 1px 0 rgba(224, 242, 254, 0.2)",
        "studio-panel":
          "0 28px 72px -18px rgba(0, 0, 0, 0.85), inset 0 1px 0 rgba(255, 255, 255, 0.11)",
      },
    },
  },
  plugins: [],
};
