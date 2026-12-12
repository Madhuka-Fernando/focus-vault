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
      xs: "5px",
      sm: "8px",
      md: "11px",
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
        // Primary Brand & Semantic Accents (design.md v3.0.0)
        "accent-green": "#1ed760",
        "accent-green-border": "#1db954",
        "accent-green-tint-light": "rgba(29, 185, 84, 0.12)",
        "accent-green-tint-dark": "rgba(30, 215, 96, 0.14)",
        "on-accent-green": "#000000",

        "accent-blue": "#539df5",
        "accent-blue-tint": "rgba(83, 157, 245, 0.14)",

        "warning-orange": "#ffa42b",
        "warning-orange-tint": "rgba(255, 164, 43, 0.14)",

        "negative-red": "#f3727f",
        "negative-red-tint": "rgba(243, 114, 127, 0.14)",

        // Light Mode Surfaces (Apple Parchment & Pure White)
        "canvas-light": "#ffffff",
        "canvas-parchment": "#f5f5f7",
        "surface-pearl": "#eeeeee",
        "hairline-light": "#e0e0e0",
        "divider-soft": "#f0f0f0",

        // Dark Mode Surfaces (Near-Black & Charcoal Shades)
        "canvas-dark": "#121212",
        "surface-dark-card": "#181818",
        "surface-dark-mid": "#1f1f1f",
        "surface-dark-elevated": "#252525",
        "surface-dark-alt": "#272727",
        "border-dark": "#4d4d4d",
        "border-dark-muted": "#7c7c7c",

        "surface-frosted-light": "rgba(245, 245, 247, 0.82)",
        "surface-frosted-dark": "rgba(18, 18, 18, 0.85)",

        // Typography Ink
        "ink-light": "#1d1d1f",
        "ink-light-muted": "#333333",
        "ink-subtle": "#7a7a7a",
        "text-base-dark": "#ededed",
        "text-emphasis-dark": "#ededed",
        "text-near-white": "#cbcbcb",
        "text-silver": "#b3b3b3",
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
          "21px",
          {
            lineHeight: "1.19",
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
            lineHeight: "1.29",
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
