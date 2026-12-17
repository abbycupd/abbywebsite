import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "media",
  // The private /kerrie section uses its own CSS Modules, so it's excluded here
  // to keep the portfolio's generated CSS exactly as it was.
  content: ["./app/**/*.{ts,tsx}", "!./app/kerrie/**", "./components/**/*.{ts,tsx}", "./data/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        cream: "#F6F2E9",
        paper: "#FBF9F4",
        ink: "#17160F",
        graphite: "#6B6A61",
        mist: "#DCD7C9",
        roast: "#6B4423",
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        display: ["var(--font-display)", "var(--font-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
      maxWidth: {
        prose: "68ch",
      },
      keyframes: {
        blink: {
          "0%, 49%": { opacity: "1" },
          "50%, 100%": { opacity: "0" },
        },
        marquee: {
          "0%": { transform: "translateX(0)" },
          "100%": { transform: "translateX(-50%)" },
        },
      },
      animation: {
        blink: "blink 1s step-end infinite",
        marquee: "marquee 28s linear infinite",
      },
    },
  },
  plugins: [],
};

export default config;
