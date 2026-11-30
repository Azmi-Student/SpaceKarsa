"use client";

import { Palette } from "lucide-react";

interface CustomColorSwatchProps {
  value: string;
  isActive: boolean;
  size?: "sm" | "md";
  label?: string;
  onChange: (hex: string) => void;
}

export function CustomColorSwatch({
  value,
  isActive,
  size = "md",
  label = "Pick custom color",
  onChange,
}: CustomColorSwatchProps) {
  const safeHex = /^#[0-9a-fA-F]{6}$/.test(value) ? value : "#4f46e5";
  const sizeClass = size === "sm" ? "h-4 w-4" : "h-5 w-5";
  const iconClass = size === "sm" ? "h-2.5 w-2.5" : "h-3 w-3";

  return (
    <label
      title={label}
      className={`relative flex shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-full border border-zinc-300/90 transition-transform ${sizeClass} ${
        isActive
          ? "scale-110 ring-2 ring-indigo-600 ring-offset-1"
          : "hover:scale-105"
      }`}
      style={
        isActive
          ? { backgroundColor: safeHex }
          : {
              background:
                "conic-gradient(from 0deg, #ef4444, #f59e0b, #10b981, #3b82f6, #8b5cf6, #ec4899, #ef4444)",
            }
      }
    >
      <span className="pointer-events-none flex h-[68%] w-[68%] items-center justify-center rounded-full bg-white/90 text-zinc-700">
        {isActive ? (
          <span
            className="h-full w-full rounded-full"
            style={{ backgroundColor: safeHex }}
          />
        ) : (
          <Palette className={iconClass} />
        )}
      </span>
      <input
        type="color"
        value={safeHex}
        onChange={(event) => onChange(event.target.value)}
        aria-label={label}
        className="sr-only"
      />
    </label>
  );
}
