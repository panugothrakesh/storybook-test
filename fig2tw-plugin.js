import plugin from "tailwindcss/plugin.js";

const figConfig = {
  "figma:all-colors": {
    "s-action-primary":
      "rgb(var(--semantic-tokens-colors-action-primary, 252 121 193) / <alpha-value>)",
    "s-action-primary-hover":
      "rgb(var(--semantic-tokens-colors-action-primary-hover, 255 101 186) / <alpha-value>)",
    "s-action-secondary":
      "rgb(var(--semantic-tokens-colors-action-secondary, 71 60 117) / <alpha-value>)",
    "s-action-secondary-hover":
      "rgb(var(--semantic-tokens-colors-action-secondary-hover, 64 46 142) / <alpha-value>)",
    "s-action-tertiary":
      "rgb(var(--semantic-tokens-colors-action-tertiary, 255 196 228) / <alpha-value>)",
    "s-text-secondary":
      "rgb(var(--semantic-tokens-colors-text-secondary, 144 138 173) / <alpha-value>)",
    "s-background-white":
      "rgb(var(--semantic-tokens-colors-background-white, 255 255 255) / <alpha-value>)",
    "s-background-overlay-strong":
      "rgb(var(--semantic-tokens-colors-background-overlay-strong, 255 255 255) / <alpha-value>)",
    "s-background-overlay-mid":
      "rgb(var(--semantic-tokens-colors-background-overlay-mid, 255 255 255) / <alpha-value>)",
    "s-background-overlay-soft":
      "rgb(var(--semantic-tokens-colors-background-overlay-soft, 255 255 255) / <alpha-value>)",
    "s-background-overlay-subtle":
      "rgb(var(--semantic-tokens-colors-background-overlay-subtle, 255 255 255) / <alpha-value>)",
    "s-background-dark-soft":
      "rgb(var(--semantic-tokens-colors-background-dark-soft, 34 36 43) / <alpha-value>)",
    "s-status-success":
      "rgb(var(--semantic-tokens-colors-status-success, 29 192 137) / <alpha-value>)",
    "s-status-error":
      "rgb(var(--semantic-tokens-colors-status-error, 255 0 92) / <alpha-value>)",
    "s-background-base":
      "rgb(var(--semantic-tokens-colors-background-base, 228 235 242) / <alpha-value>)",
    "s-text-primary":
      "rgb(var(--semantic-tokens-colors-text-primary, 71 60 117) / <alpha-value>)",
  },
  "figma:radius": {
    "corner-inner": "var(--primitives-corner-radius-inner, 0.75rem)",
    "corner-outer": "var(--primitives-corner-radius-outer, 1rem)",
    "corner-full": "var(--primitives-corner-radius-full, 62.4375rem)",
  },
  "figma:gap": {
    1: "var(--primitives-spacing-1, 0.25rem)",
    2: "var(--primitives-spacing-2, 0.5rem)",
    3: "var(--primitives-spacing-3, 0.75rem)",
    4: "var(--primitives-spacing-4, 1rem)",
    5: "var(--primitives-spacing-5, 1.25rem)",
    6: "var(--primitives-spacing-6, 1.5rem)",
    8: "var(--primitives-spacing-8, 2rem)",
    10: "var(--primitives-spacing-10, 2.5rem)",
    12: "var(--primitives-spacing-12, 3rem)",
    16: "var(--primitives-spacing-16, 4rem)",
    20: "var(--primitives-spacing-20, 5rem)",
  },
  "figma:font-family": {
    "text-typeface": "var(--primitives-text-typeface, Haffer)",
  },
  "figma:font-size": {
    "text-h4": "var(--primitives-text-size-h4, 0.875rem)",
    "text-h3": "var(--primitives-text-size-h3, 1rem)",
    "text-h2": "var(--primitives-text-size-h2, 1.25rem)",
    "text-h1": "var(--primitives-text-size-h1, 2rem)",
    "text-h6": "var(--primitives-text-size-h6, 0.625rem)",
    "text-h5": "var(--primitives-text-size-h5, 0.75rem)",
  },
  "figma:line-height": {
    "text-xs": "var(--primitives-text-line-height-xs, 0.75rem)",
    "text-m": "var(--primitives-text-line-height-m, 1.25rem)",
    "text-xl": "var(--primitives-text-line-height-xl, 2.5rem)",
    "text-l": "var(--primitives-text-line-height-l, 1.5rem)",
    "text-s": "var(--primitives-text-line-height-s, 1rem)",
  },
};

const twConfig = {
  ...figConfig,
  extend: {
    margin: ({ theme }) => ({ ...theme("figma:gap") }),
    inset: ({ theme }) => ({ ...theme("figma:gap") }),
  },
  colors: ({ theme }) => ({
    transparent: "transparent",
    current: "currentColor",
    white: "#ffffff",
    black: "#000000",
    ...theme("figma:all-colors"),
  }),
  borderRadius: ({ theme }) => ({ ...theme("figma:radius") }),
  padding: ({ theme }) => ({ ...theme("spacing"), ...theme("figma:gap") }),
  gap: ({ theme }) => ({ ...theme("spacing"), ...theme("figma:gap") }),
  space: ({ theme }) => ({ ...theme("spacing"), ...theme("figma:gap") }),
  scrollMargin: ({ theme }) => ({ ...theme("spacing"), ...theme("figma:gap") }),
  scrollPadding: ({ theme }) => ({
    ...theme("spacing"),
    ...theme("figma:gap"),
  }),
  borderSpacing: ({ theme }) => ({
    ...theme("spacing"),
    ...theme("figma:gap"),
  }),
  fontFamily: ({ theme }) => ({ ...theme("figma:font-family") }),
  fontSize: ({ theme }) => ({ ...theme("figma:font-size") }),
  lineHeight: ({ theme }) => ({ ...theme("figma:line-height") }),
};

const cssConfig = {
  ":root, .primitives-mode-1": {
    "--primitives-raw-colors-rose-500": "252 121 193",
    "--primitives-raw-colors-rose-200": "255 196 228",
    "--primitives-raw-colors-grey-700": "71 60 117",
    "--primitives-raw-colors-grey-500": "144 138 173",
    "--primitives-raw-colors-grey-200": "228 235 242",
    "--primitives-raw-colors-white": "255 255 255",
    "--primitives-raw-colors-rose-hover-500": "255 101 186",
    "--primitives-raw-colors-grey-hover-700": "64 46 142",
    "--primitives-raw-colors-green": "29 192 137",
    "--primitives-raw-colors-red": "255 0 92",
    "--primitives-raw-colors-white-30-11-": "255 255 255",
    "--primitives-raw-colors-white-10-11-": "255 255 255",
    "--primitives-raw-colors-white-50-11-": "255 255 255",
    "--primitives-raw-colors-white-70-11-": "255 255 255",
    "--primitives-raw-colors-grey-30-11-": "34 36 43",
    "--primitives-text-line-height-xs": "0.75rem",
    "--primitives-text-line-height-m": "1.25rem",
    "--primitives-text-size-h4": "0.875rem",
    "--primitives-text-size-h3": "1rem",
    "--primitives-text-weight-regular": "Regular",
    "--primitives-text-weight-medium": "Medium",
    "--primitives-text-size-h2": "1.25rem",
    "--primitives-text-size-h1": "2rem",
    "--primitives-corner-radius-inner": "0.75rem",
    "--primitives-text-size-h6": "0.625rem",
    "--primitives-corner-radius-outer": "1rem",
    "--primitives-text-line-height-xl": "2.5rem",
    "--primitives-text-line-height-l": "1.5rem",
    "--primitives-text-typeface": "Haffer",
    "--primitives-text-line-height-s": "1rem",
    "--primitives-text-size-h5": "0.75rem",
    "--primitives-corner-radius-full": "62.4375rem",
    "--primitives-spacing-1": "0.25rem",
    "--primitives-spacing-2": "0.5rem",
    "--primitives-spacing-3": "0.75rem",
    "--primitives-spacing-4": "1rem",
    "--primitives-spacing-5": "1.25rem",
    "--primitives-spacing-6": "1.5rem",
    "--primitives-spacing-8": "2rem",
    "--primitives-spacing-10": "2.5rem",
    "--primitives-spacing-12": "3rem",
    "--primitives-spacing-16": "4rem",
    "--primitives-spacing-20": "5rem",
  },
  ":root, .semantic-tokens-mode-1": {
    "--semantic-tokens-colors-action-primary":
      "var(--primitives-raw-colors-rose-500, 252 121 193)",
    "--semantic-tokens-colors-action-primary-hover":
      "var(--primitives-raw-colors-rose-hover-500, 255 101 186)",
    "--semantic-tokens-colors-action-secondary":
      "var(--primitives-raw-colors-grey-700, 71 60 117)",
    "--semantic-tokens-colors-action-secondary-hover":
      "var(--primitives-raw-colors-grey-hover-700, 64 46 142)",
    "--semantic-tokens-colors-action-tertiary":
      "var(--primitives-raw-colors-rose-200, 255 196 228)",
    "--semantic-tokens-colors-text-secondary":
      "var(--primitives-raw-colors-grey-500, 144 138 173)",
    "--semantic-tokens-colors-background-white":
      "var(--primitives-raw-colors-white, 255 255 255)",
    "--semantic-tokens-colors-background-overlay-strong":
      "var(--primitives-raw-colors-white-70-11-, 255 255 255)",
    "--semantic-tokens-colors-background-overlay-mid":
      "var(--primitives-raw-colors-white-50-11-, 255 255 255)",
    "--semantic-tokens-colors-background-overlay-soft":
      "var(--primitives-raw-colors-white-30-11-, 255 255 255)",
    "--semantic-tokens-colors-background-overlay-subtle":
      "var(--primitives-raw-colors-white-10-11-, 255 255 255)",
    "--semantic-tokens-colors-background-dark-soft":
      "var(--primitives-raw-colors-grey-30-11-, 34 36 43)",
    "--semantic-tokens-colors-status-success":
      "var(--primitives-raw-colors-green, 29 192 137)",
    "--semantic-tokens-colors-status-error":
      "var(--primitives-raw-colors-red, 255 0 92)",
    "--semantic-tokens-colors-background-base":
      "var(--primitives-raw-colors-grey-200, 228 235 242)",
    "--semantic-tokens-colors-text-primary":
      "var(--primitives-raw-colors-grey-700, 71 60 117)",
  },
};

const fig2twPlugin = plugin(
  ({ addBase }) => addBase(cssConfig),
  { theme: twConfig },
);

export default fig2twPlugin;
