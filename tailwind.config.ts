import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    borderRadius: {
      none: "0px",
      xs: "6px",
      sm: "10px",
      md: "14px",
      lg: "18px",
      pill: "9999px",
      full: "9999px",
    },
    boxShadow: {
      none: "none",
      floating: "0px 8px 30px rgba(0, 0, 0, 0.22)",
    },
    fontWeight: {
      normal: "400",
      semibold: "600",
    },
    extend: {
      colors: {
        primary: {
          DEFAULT: "#059669",
          focus: "#10b981",
          "on-dark": "#34d399",
          tint: "rgba(5, 150, 105, 0.08)",
        },
        "warning-amber": "#d97706",
        "warning-tint": "rgba(217, 119, 6, 0.10)",
        canvas: {
          DEFAULT: "#ffffff",
          parchment: "#faf9f6",
        },
        "surface-pearl": "#f3f2ee",
        "surface-frosted-light": "rgba(250, 249, 246, 0.80)",
        "surface-dark-canvas": "#0f172a",
        "surface-tile-1": "#1e293b",
        "surface-tile-2": "#263349",
        "surface-tile-3": "#090d16",
        "surface-frosted-dark": "rgba(15, 23, 42, 0.80)",
        ink: {
          DEFAULT: "#1d1d1f",
          "muted-80": "#333333",
          "muted-48": "#7a7a7a",
        },
        body: {
          DEFAULT: "#1d1d1f",
          "on-dark": "#f8fafc",
          muted: "#94a3b8",
        },
        "divider-soft": "rgba(0, 0, 0, 0.04)",
        hairline: {
          DEFAULT: "#e5e5e7",
          dashed: "#d2d2d7",
          dark: "rgba(255, 255, 255, 0.08)",
        },
        "on-primary": "#ffffff",
        "on-dark": "#ffffff",
      },
      fontFamily: {
        display: [
          '"SF Pro Display"',
          "-apple-system",
          "BlinkMacSystemFont",
          '"Inter"',
          "var(--font-inter)",
          "system-ui",
          "sans-serif",
        ],
        sans: [
          '"SF Pro Text"',
          '"SF Pro Display"',
          "-apple-system",
          "BlinkMacSystemFont",
          '"Inter"',
          "var(--font-inter)",
          "system-ui",
          "sans-serif",
        ],
      },
      fontSize: {
        "display-lg": [
          "32px",
          {
            lineHeight: "1.12",
            letterSpacing: "-0.35px",
            fontWeight: "600",
          },
        ],
        "display-md": [
          "24px",
          {
            lineHeight: "1.2",
            letterSpacing: "-0.28px",
            fontWeight: "600",
          },
        ],
        tagline: [
          "20px",
          {
            lineHeight: "1.25",
            letterSpacing: "-0.22px",
            fontWeight: "600",
          },
        ],
        "body-strong": [
          "17px",
          {
            lineHeight: "1.35",
            letterSpacing: "-0.374px",
            fontWeight: "600",
          },
        ],
        body: [
          "17px",
          {
            lineHeight: "1.47",
            letterSpacing: "-0.374px",
            fontWeight: "400",
          },
        ],
        "caption-strong": [
          "14px",
          {
            lineHeight: "1.3",
            letterSpacing: "-0.224px",
            fontWeight: "600",
          },
        ],
        caption: [
          "14px",
          {
            lineHeight: "1.43",
            letterSpacing: "-0.224px",
            fontWeight: "400",
          },
        ],
        "pill-label": [
          "13px",
          {
            lineHeight: "1.0",
            letterSpacing: "-0.15px",
            fontWeight: "600",
          },
        ],
        "fine-print": [
          "12px",
          {
            lineHeight: "1.2",
            letterSpacing: "-0.12px",
            fontWeight: "400",
          },
        ],
        "micro-label": [
          "11px",
          {
            lineHeight: "1.1",
            letterSpacing: "0.4px",
            fontWeight: "600",
          },
        ],
      },
      spacing: {
        xxs: "4px",
        xs: "8px",
        sm: "12px",
        md: "17px",
        lg: "24px",
        xl: "32px",
        xxl: "48px",
      },
    },
  },
  plugins: [],
};

export default config;
