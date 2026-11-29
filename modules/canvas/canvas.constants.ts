import type { CSSProperties } from "react";
import type { StickyColor, StickyPresetColor } from "./canvas.schema";

export type CanvasTool =
  | "select"
  | "pan"
  | "draw"
  | "highlighter"
  | "connector"
  | "eraser"
  | "text"
  | "sticky";

export const MIN_ZOOM = 0.2;
export const MAX_ZOOM = 3.0;
export const ZOOM_STEP = 0.2;

export const DEFAULT_STICKY_WIDTH = 224;
export const DEFAULT_STICKY_HEIGHT = 184;

export const HIGHLIGHTER_WIDTH = 18;
export const HIGHLIGHTER_OPACITY = 0.36;

export const HIGHLIGHTER_COLORS = [
  { id: "yellow", label: "Kuning", hex: "#fde047" },
  { id: "green", label: "Hijau", hex: "#86efac" },
  { id: "sky", label: "Biru", hex: "#7dd3fc" },
  { id: "pink", label: "Merah Muda", hex: "#f9a8d4" },
  { id: "indigo", label: "Indigo", hex: "#a5b4fc" },
] as const;

export const INK_COLORS = [
  { id: "zinc", label: "Hitam", hex: "#18181b" },
  { id: "indigo", label: "Indigo", hex: "#4f46e5" },
  { id: "emerald", label: "Hijau", hex: "#059669" },
  { id: "amber", label: "Oranye", hex: "#d97706" },
  { id: "red", label: "Merah", hex: "#dc2626" },
] as const;

export const STROKE_WIDTHS = [
  { label: "Tipis", value: 2 },
  { label: "Sedang", value: 4 },
  { label: "Tebal", value: 8 },
] as const;

export const TEXT_SIZES = [
  { label: "S", value: 15 },
  { label: "M", value: 20 },
  { label: "L", value: 28 },
] as const;

export const STICKY_STYLE_MAP: Record<
  StickyPresetColor,
  {
    label: string;
    bg: string;
    border: string;
    swatch: string;
    swatchHex: string;
    text: string;
  }
> = {
  amber: {
    label: "Kuning",
    bg: "bg-amber-50",
    border: "border-amber-200",
    swatch: "bg-amber-300",
    swatchHex: "#fef3c7",
    text: "text-amber-950",
  },
  emerald: {
    label: "Hijau",
    bg: "bg-emerald-50",
    border: "border-emerald-200",
    swatch: "bg-emerald-300",
    swatchHex: "#d1fae5",
    text: "text-emerald-950",
  },
  sky: {
    label: "Biru",
    bg: "bg-sky-50",
    border: "border-sky-200",
    swatch: "bg-sky-300",
    swatchHex: "#e0f2fe",
    text: "text-sky-950",
  },
  rose: {
    label: "Merah Muda",
    bg: "bg-rose-50",
    border: "border-rose-200",
    swatch: "bg-rose-300",
    swatchHex: "#ffe4e6",
    text: "text-rose-950",
  },
  indigo: {
    label: "Indigo",
    bg: "bg-indigo-50",
    border: "border-indigo-200",
    swatch: "bg-indigo-300",
    swatchHex: "#e0e7ff",
    text: "text-indigo-950",
  },
};

export function isStickyPresetColor(
  color: StickyColor,
): color is StickyPresetColor {
  return color in STICKY_STYLE_MAP;
}

function isDarkHexColor(hex: string): boolean {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return false;
  const r = Number.parseInt(clean.slice(0, 2), 16);
  const g = Number.parseInt(clean.slice(2, 4), 16);
  const b = Number.parseInt(clean.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance < 0.56;
}

export function resolveStickyVisualStyle(color: StickyColor): {
  containerClass: string;
  containerStyle?: CSSProperties;
  textClass: string;
  placeholderClass: string;
  chromeClass: string;
  pickerHex: string;
} {
  if (isStickyPresetColor(color)) {
    const preset = STICKY_STYLE_MAP[color];
    return {
      containerClass: `${preset.bg} ${preset.border}`,
      textClass: preset.text,
      placeholderClass: "placeholder:text-black/35",
      chromeClass: "text-black/25",
      pickerHex: preset.swatchHex,
    };
  }

  const dark = isDarkHexColor(color);
  return {
    containerClass: "",
    containerStyle: {
      backgroundColor: color,
      borderColor: dark ? "rgba(255, 255, 255, 0.22)" : "rgba(24, 24, 27, 0.14)",
    },
    textClass: dark ? "text-white" : "text-zinc-900",
    placeholderClass: dark
      ? "placeholder:text-white/55"
      : "placeholder:text-black/40",
    chromeClass: dark ? "text-white/45" : "text-black/30",
    pickerHex: color,
  };
}
