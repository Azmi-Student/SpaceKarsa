"use client";

import { useI18n } from "@/lib/i18n/context";
import {
  CONNECTOR_ARROW_HEAD_OPTIONS,
  CONNECTOR_CURVE_OPTIONS,
  CONNECTOR_LINE_STYLE_OPTIONS,
} from "../canvas.constants";
import type {
  ConnectorArrowHeads,
  ConnectorCurve,
  ConnectorLineStyle,
} from "../canvas.schema";

interface ConnectorStyleControlsProps {
  curve: ConnectorCurve;
  lineStyle: ConnectorLineStyle;
  arrowHeads: ConnectorArrowHeads;
  compact?: boolean;
  onChangeCurve: (curve: ConnectorCurve) => void;
  onChangeLineStyle: (style: ConnectorLineStyle) => void;
  onChangeArrowHeads: (heads: ConnectorArrowHeads) => void;
}

export function ConnectorStyleControls({
  curve,
  lineStyle,
  arrowHeads,
  compact = false,
  onChangeCurve,
  onChangeLineStyle,
  onChangeArrowHeads,
}: ConnectorStyleControlsProps) {
  const { locale, t } = useI18n();
  const padClass = compact ? "px-1.5" : "px-2";

  return (
    <>
      <div
        role="group"
        aria-label={t("Connector path style", "Bentuk jalur panah")}
        className="flex items-center rounded-md bg-zinc-100 p-0.5"
      >
        {CONNECTOR_CURVE_OPTIONS.map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => onChangeCurve(opt.id)}
            className={`cursor-pointer rounded ${padClass} py-0.5 text-[11px] font-medium transition-colors ${
              curve === opt.id
                ? "bg-white text-zinc-900 shadow-2xs"
                : "text-zinc-500 hover:text-zinc-800"
            }`}
          >
            {locale === "id" ? opt.labelId : opt.label}
          </button>
        ))}
      </div>

      <div
        role="group"
        aria-label={t("Connector line style", "Gaya garis panah")}
        className="flex items-center rounded-md bg-zinc-100 p-0.5"
      >
        {CONNECTOR_LINE_STYLE_OPTIONS.map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => onChangeLineStyle(opt.id)}
            className={`cursor-pointer rounded ${padClass} py-0.5 text-[11px] font-medium transition-colors ${
              lineStyle === opt.id
                ? "bg-white text-zinc-900 shadow-2xs"
                : "text-zinc-500 hover:text-zinc-800"
            }`}
          >
            {locale === "id" ? opt.labelId : opt.label}
          </button>
        ))}
      </div>

      <div
        role="group"
        aria-label={t("Connector arrow heads", "Arah ujung panah")}
        className="flex items-center rounded-md bg-zinc-100 p-0.5"
      >
        {CONNECTOR_ARROW_HEAD_OPTIONS.map((opt) => {
          const optLabel = locale === "id" ? opt.labelId : opt.label;
          return (
            <button
              key={opt.id}
              type="button"
              title={optLabel}
              aria-label={optLabel}
              onClick={() => onChangeArrowHeads(opt.id)}
              className={`cursor-pointer rounded ${padClass} py-0.5 text-xs font-medium transition-colors ${
                arrowHeads === opt.id
                  ? "bg-white text-zinc-900 shadow-2xs"
                  : "text-zinc-500 hover:text-zinc-800"
              }`}
            >
              {opt.symbol}
            </button>
          );
        })}
      </div>
    </>
  );
}
