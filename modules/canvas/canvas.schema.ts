import { z } from "zod";
import type { CanvasElementType } from "@/generated/prisma/client";
import { DOCUMENT_TYPES } from "@/modules/documents/documents.constants";

export const STICKY_COLORS = [
  "amber",
  "emerald",
  "sky",
  "rose",
  "indigo",
] as const;

export type StickyPresetColor = (typeof STICKY_COLORS)[number];

export const hexColorSchema = z
  .string()
  .regex(/^#[0-9a-fA-F]{6}$/, "Format warna hex harus #RRGGBB");

export const stickyColorSchema = z.union([
  z.enum(STICKY_COLORS),
  hexColorSchema,
]);

export type StickyColor = z.infer<typeof stickyColorSchema>;

export const strokePayloadSchema = z.object({
  kind: z.literal("stroke"),
  points: z.array(z.number().finite()).min(2),
  color: z.string().min(1).max(32),
  strokeWidth: z.number().finite().min(1).max(32),
  opacity: z.number().finite().min(0.1).max(1).optional(),
});

export const textPayloadSchema = z.object({
  kind: z.literal("text"),
  content: z.string().max(4000),
  fontSize: z.number().finite().min(12).max(72),
  color: z.string().min(1).max(32),
  backgroundColor: hexColorSchema.nullable().optional(),
  bold: z.boolean().optional(),
  italic: z.boolean().optional(),
  underline: z.boolean().optional(),
  align: z.enum(["left", "center", "right"]).optional(),
});

export const STICKY_VARIANTS = ["classic", "card", "pill"] as const;
export type StickyVariant = (typeof STICKY_VARIANTS)[number];

export const stickyPayloadSchema = z.object({
  kind: z.literal("sticky"),
  content: z.string().max(4000),
  color: stickyColorSchema,
  variant: z.enum(STICKY_VARIANTS).optional(),
  width: z.number().finite().min(140).max(520),
  height: z.number().finite().min(64).max(520),
});

export const CONNECTOR_CURVES = ["straight", "curved", "elbow"] as const;
export type ConnectorCurve = (typeof CONNECTOR_CURVES)[number];

export const CONNECTOR_LINE_STYLES = ["solid", "dashed", "dotted"] as const;
export type ConnectorLineStyle = (typeof CONNECTOR_LINE_STYLES)[number];

export const CONNECTOR_ARROW_HEADS = ["end", "both", "none"] as const;
export type ConnectorArrowHeads = (typeof CONNECTOR_ARROW_HEADS)[number];

export const connectorPayloadSchema = z.object({
  kind: z.literal("connector"),
  fromElementId: z.string().min(1).optional(),
  toElementId: z.string().min(1).optional(),
  x1: z.number().finite().optional(),
  y1: z.number().finite().optional(),
  x2: z.number().finite().optional(),
  y2: z.number().finite().optional(),
  label: z.string().max(120).optional(),
  color: z.string().max(32).optional(),
  curve: z.enum(CONNECTOR_CURVES).optional(),
  lineStyle: z.enum(CONNECTOR_LINE_STYLES).optional(),
  arrowHeads: z.enum(CONNECTOR_ARROW_HEADS).optional(),
});

export const documentPayloadSchema = z.object({
  kind: z.literal("document"),
  documentId: z.string().uuid(),
  fileName: z.string().min(1).max(255),
  fileKind: z.enum(["pdf", "text"]),
  docType: z.enum(DOCUMENT_TYPES),
  pageCount: z.number().int().min(1),
  chunkCount: z.number().int().min(0),
});

export const canvasElementPayloadSchema = z.discriminatedUnion("kind", [
  strokePayloadSchema,
  textPayloadSchema,
  stickyPayloadSchema,
  connectorPayloadSchema,
  documentPayloadSchema,
]);

export type StrokePayload = z.infer<typeof strokePayloadSchema>;
export type TextPayload = z.infer<typeof textPayloadSchema>;
export type StickyPayload = z.infer<typeof stickyPayloadSchema>;
export type ConnectorPayload = z.infer<typeof connectorPayloadSchema>;
export type DocumentPayload = z.infer<typeof documentPayloadSchema>;
export type CanvasElementPayload = z.infer<typeof canvasElementPayloadSchema>;

export const canvasElementIdSchema = z
  .string()
  .uuid("ID elemen kanvas tidak valid");

export const createCanvasElementSchema = z
  .object({
    id: z.string().uuid().optional(),
    type: z.enum(["stroke", "text", "sticky", "connector", "document"]),
    posX: z.number().finite().default(0),
    posY: z.number().finite().default(0),
    payload: canvasElementPayloadSchema,
  })
  .refine((data) => data.type === data.payload.kind, {
    message: "Tipe elemen harus sesuai dengan payload.kind",
    path: ["payload"],
  });

export type CreateCanvasElementInput = z.infer<
  typeof createCanvasElementSchema
>;

export const updateCanvasElementSchema = z
  .object({
    posX: z.number().finite().optional(),
    posY: z.number().finite().optional(),
    payload: canvasElementPayloadSchema.optional(),
  })
  .refine(
    (data) =>
      data.posX !== undefined ||
      data.posY !== undefined ||
      data.payload !== undefined,
    { message: "Minimal satu field perubahan harus diisi" },
  );

export type UpdateCanvasElementInput = z.infer<
  typeof updateCanvasElementSchema
>;

export interface CanvasElementItem {
  id: string;
  workspaceId: string;
  type: CanvasElementType;
  posX: number;
  posY: number;
  payload: CanvasElementPayload;
  createdAt: string;
  updatedAt: string;
}
