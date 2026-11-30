import type { CSSProperties } from "react";
import type {
  ConnectorArrowHeads,
  ConnectorCurve,
  ConnectorLineStyle,
  StickyColor,
  StickyPresetColor,
  StickyVariant,
} from "./canvas.schema";

export type CanvasTool =
  | "select"
  | "pan"
  | "draw"
  | "highlighter"
  | "connector"
  | "eraser"
  | "text"
  | "sticky";

export const CANVAS_BG_PATTERNS = ["grid", "ruled", "plain"] as const;
export type CanvasBgPattern = (typeof CANVAS_BG_PATTERNS)[number];

export const CANVAS_BG_META: Record<
  CanvasBgPattern,
  { label: string; nextLabel: string }
> = {
  grid: { label: "Kertas Kotak", nextLabel: "Kertas Garis Buku" },
  ruled: { label: "Kertas Garis Buku", nextLabel: "Polos" },
  plain: { label: "Polos", nextLabel: "Kertas Kotak" },
};

export function cycleCanvasBgPattern(current: CanvasBgPattern): CanvasBgPattern {
  const index = CANVAS_BG_PATTERNS.indexOf(current);
  return CANVAS_BG_PATTERNS[(index + 1) % CANVAS_BG_PATTERNS.length];
}

export function buildCanvasBackgroundStyle(
  pattern: CanvasBgPattern,
  viewport: { x: number; y: number; zoom: number } = { x: 0, y: 0, zoom: 1 },
  baseSpacing = 24,
): CSSProperties {
  const minor = Math.max(12, baseSpacing * viewport.zoom);
  const major = minor * 5;
  const pos = `${viewport.x}px ${viewport.y}px`;

  if (pattern === "grid") {
    return {
      backgroundColor: "#fbfbfa",
      backgroundImage: [
        "linear-gradient(to right, rgba(79, 70, 229, 0.085) 1px, transparent 1px)",
        "linear-gradient(to bottom, rgba(79, 70, 229, 0.085) 1px, transparent 1px)",
        "linear-gradient(to right, rgba(113, 113, 122, 0.08) 1px, transparent 1px)",
        "linear-gradient(to bottom, rgba(113, 113, 122, 0.08) 1px, transparent 1px)",
      ].join(", "),
      backgroundSize: `${major}px ${major}px, ${major}px ${major}px, ${minor}px ${minor}px, ${minor}px ${minor}px`,
      backgroundPosition: `${pos}, ${pos}, ${pos}, ${pos}`,
    };
  }

  if (pattern === "ruled") {
    const lineGap = Math.max(18, 32 * viewport.zoom);
    return {
      backgroundColor: "#fdfcf8",
      backgroundImage:
        "linear-gradient(to bottom, transparent calc(100% - 1px), rgba(113, 113, 122, 0.13) 1px)",
      backgroundSize: `100% ${lineGap}px`,
      backgroundPosition: `0px ${viewport.y}px`,
    };
  }

  return {
    backgroundColor: "#fbfbfa",
  };
}

export const MIN_ZOOM = 0.2;
export const MAX_ZOOM = 3.0;
export const ZOOM_STEP = 0.2;

export const DEFAULT_STICKY_WIDTH = 224;
export const DEFAULT_STICKY_HEIGHT = 184;

export const HIGHLIGHTER_WIDTH = 18;
export const HIGHLIGHTER_OPACITY = 0.36;

export const HIGHLIGHTER_WIDTHS = [
  { label: "Tipis", value: 12 },
  { label: "Sedang", value: 18 },
  { label: "Tebal", value: 28 },
] as const;

export const ERASER_MODES = ["all", "strokes"] as const;
export type EraserMode = (typeof ERASER_MODES)[number];

export const ERASER_MODE_OPTIONS: Array<{
  id: EraserMode;
  label: string;
}> = [
  { id: "all", label: "Semua" },
  { id: "strokes", label: "Coretan Saja" },
];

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
    accentHex: string;
    exportBgHex: string;
    exportBorderHex: string;
    previewStrokeHex: string;
    exportTextHex: string;
    text: string;
  }
> = {
  amber: {
    label: "Kuning",
    bg: "bg-amber-50",
    border: "border-amber-200",
    swatch: "bg-amber-300",
    swatchHex: "#fef3c7",
    accentHex: "#f59e0b",
    exportBgHex: "#fffbeb",
    exportBorderHex: "#fde68a",
    previewStrokeHex: "#fcd34d",
    exportTextHex: "#451a03",
    text: "text-amber-950",
  },
  emerald: {
    label: "Hijau",
    bg: "bg-emerald-50",
    border: "border-emerald-200",
    swatch: "bg-emerald-300",
    swatchHex: "#d1fae5",
    accentHex: "#10b981",
    exportBgHex: "#ecfdf5",
    exportBorderHex: "#a7f3d0",
    previewStrokeHex: "#6ee7b7",
    exportTextHex: "#022c22",
    text: "text-emerald-950",
  },
  sky: {
    label: "Biru",
    bg: "bg-sky-50",
    border: "border-sky-200",
    swatch: "bg-sky-300",
    swatchHex: "#e0f2fe",
    accentHex: "#0ea5e9",
    exportBgHex: "#f0f9ff",
    exportBorderHex: "#bae6fd",
    previewStrokeHex: "#7dd3fc",
    exportTextHex: "#082f49",
    text: "text-sky-950",
  },
  rose: {
    label: "Merah Muda",
    bg: "bg-rose-50",
    border: "border-rose-200",
    swatch: "bg-rose-300",
    swatchHex: "#ffe4e6",
    accentHex: "#f43f5e",
    exportBgHex: "#fff1f2",
    exportBorderHex: "#fecdd3",
    previewStrokeHex: "#fda4af",
    exportTextHex: "#4c0519",
    text: "text-rose-950",
  },
  indigo: {
    label: "Indigo",
    bg: "bg-indigo-50",
    border: "border-indigo-200",
    swatch: "bg-indigo-300",
    swatchHex: "#e0e7ff",
    accentHex: "#4f46e5",
    exportBgHex: "#eef2ff",
    exportBorderHex: "#c7d2fe",
    previewStrokeHex: "#a5b4fc",
    exportTextHex: "#1e1b4b",
    text: "text-indigo-950",
  },
};

export const STICKY_VARIANT_OPTIONS: Array<{
  id: StickyVariant;
  label: string;
}> = [
  { id: "classic", label: "Klasik" },
  { id: "card", label: "Kartu" },
  { id: "pill", label: "Pil" },
];

export const CONNECTOR_CURVE_OPTIONS: Array<{
  id: ConnectorCurve;
  label: string;
}> = [
  { id: "straight", label: "Lurus" },
  { id: "curved", label: "Lengkung" },
  { id: "elbow", label: "Siku" },
];

export const CONNECTOR_LINE_STYLE_OPTIONS: Array<{
  id: ConnectorLineStyle;
  label: string;
}> = [
  { id: "solid", label: "Utuh" },
  { id: "dashed", label: "Putus" },
  { id: "dotted", label: "Titik" },
];

export const CONNECTOR_ARROW_HEAD_OPTIONS: Array<{
  id: ConnectorArrowHeads;
  label: string;
  symbol: string;
}> = [
  { id: "end", label: "1 Arah", symbol: "→" },
  { id: "both", label: "2 Arah", symbol: "↔" },
  { id: "none", label: "Garis", symbol: "—" },
];

export function resolveStickyAccentHex(color: StickyColor): string {
  return isStickyPresetColor(color) ? STICKY_STYLE_MAP[color].accentHex : color;
}

export function resolveStickyPreviewHex(colorKey: string): {
  fill: string;
  stroke: string;
} {
  if (colorKey in STICKY_STYLE_MAP) {
    const preset = STICKY_STYLE_MAP[colorKey as StickyPresetColor];
    return { fill: preset.swatchHex, stroke: preset.previewStrokeHex };
  }
  if (/^#[0-9a-fA-F]{6}$/.test(colorKey)) {
    return { fill: colorKey, stroke: "rgba(24, 24, 27, 0.22)" };
  }
  return {
    fill: STICKY_STYLE_MAP.amber.swatchHex,
    stroke: STICKY_STYLE_MAP.amber.previewStrokeHex,
  };
}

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
