import { z } from "zod";

const emailField = z
  .string()
  .trim()
  .toLowerCase()
  .email("Format email tidak valid");

export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Nama minimal 2 karakter")
    .max(50, "Nama maksimal 50 karakter"),
  email: emailField,
  password: z
    .string()
    .min(8, "Password minimal 8 karakter")
    .max(100, "Password maksimal 100 karakter"),
  callbackUrl: z.string().optional(),
});

export type RegisterInput = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
  email: emailField,
  password: z.string().min(1, "Password wajib diisi"),
  callbackUrl: z.string().optional(),
});

export type LoginInput = z.infer<typeof loginSchema>;

export const guestLoginSchema = z.object({
  name: z
    .string()
    .trim()
    .max(50, "Nama maksimal 50 karakter")
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
  callbackUrl: z.string().optional(),
});

export type GuestLoginInput = z.infer<typeof guestLoginSchema>;

export const sessionUserSchema = z.object({
  id: z.string().uuid(),
  email: z.string().email().nullable(),
  name: z.string(),
  avatarUrl: z.string().nullable(),
  isGuest: z.boolean(),
});

export type SessionUser = z.infer<typeof sessionUserSchema>;
