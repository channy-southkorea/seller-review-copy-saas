import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        ink: {
          950: "#0b1220",
          900: "#0f1a2b",
          800: "#16233a",
          700: "#22314c",
          600: "#33445f",
          400: "#6b7b93",
          200: "#c9d2de",
          100: "#e7ecf3",
          50: "#f5f8fc",
        },
        brand: {
          50: "#eef3ff",
          100: "#dfe8ff",
          200: "#c3d2ff",
          300: "#9cb4ff",
          400: "#6f8cff",
          500: "#4b63f5",
          600: "#3547e0",
          700: "#2a37b8",
          800: "#232f92",
          900: "#1f2b73",
        },
        mint: {
          400: "#2fd6b0",
          500: "#12c39a",
          600: "#0aa17f",
        },
        sand: "#fbf8f3",
      },
      fontFamily: {
        sans: [
          "Pretendard",
          "-apple-system",
          "BlinkMacSystemFont",
          "Apple SD Gothic Neo",
          "Segoe UI",
          "Malgun Gothic",
          "Noto Sans KR",
          "system-ui",
          "sans-serif",
        ],
        mono: ["ui-monospace", "SFMono-Regular", "Menlo", "Consolas", "monospace"],
      },
      boxShadow: {
        card: "0 1px 2px rgba(16,24,40,.04), 0 12px 32px -12px rgba(16,24,40,.14)",
        lift: "0 2px 4px rgba(16,24,40,.05), 0 24px 48px -20px rgba(16,24,40,.25)",
      },
      borderRadius: {
        xl2: "1.25rem",
      },
      keyframes: {
        fadeUp: {
          "0%": { opacity: "0", transform: "translateY(8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
      },
      animation: {
        fadeUp: "fadeUp .45s ease-out both",
        shimmer: "shimmer 1.6s linear infinite",
      },
    },
  },
  plugins: [],
};

export default config;
