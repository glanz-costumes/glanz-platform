/**
 * @glanz/tokens
 * 
 * Design tokens for Glanz Platform
 * Single source of truth for colors, spacing, typography, etc.
 * 
 * JSON files are the source of truth in tokens/ directory
 * This TypeScript file provides programmatic access
 */

import colorsData from "../tokens/colors.json";
import spacingData from "../tokens/spacing.json";
import radiusData from "../tokens/radius.json";
import typographyData from "../tokens/typography.json";
import shadowsData from "../tokens/shadows.json";
import motionData from "../tokens/motion.json";
import zIndexData from "../tokens/z-index.json";

// Colors - exported from JSON
export const colors = colorsData as typeof colorsData;

// Spacing - exported from JSON
export const spacing = spacingData as typeof spacingData;

// Border radius - exported from JSON
export const radius = radiusData as typeof radiusData;

// Typography - exported from JSON
export const typography = typographyData as typeof typographyData;

// Shadows - exported from JSON
export const shadows = shadowsData as typeof shadowsData;

// Breakpoints
export const breakpoints = {
  sm: "640px",
  md: "768px",
  lg: "1024px",
  xl: "1280px",
  "2xl": "1536px",
} as const;

// Motion - exported from JSON
export const motion = motionData as typeof motionData;

// Z-index - exported from JSON
export const zIndex = zIndexData as typeof zIndexData;

// Export all tokens
export const tokens = {
  colors,
  spacing,
  radius,
  typography,
  shadows,
  breakpoints,
  motion,
  zIndex,
} as const;

export default tokens;
