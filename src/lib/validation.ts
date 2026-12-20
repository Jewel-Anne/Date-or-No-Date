import { z } from "zod";
import { ENVELOPE_COUNT } from "@/lib/types";

const trimmed = (max: number) => z.string().trim().max(max);

export const credentialsSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address.").max(254),
  password: z.string().min(8, "Password must be at least 8 characters.").max(72),
});

export const signUpSchema = credentialsSchema.extend({
  displayName: trimmed(60).min(1, "Tell us your name."),
});

export const gameSchema = z.object({
  title: trimmed(80).min(1, "Give your game a title."),
  message: trimmed(280).optional().transform((v) => (v ? v : null)),
  assignmentMode: z.enum(["fixed", "random"]),
  chooseSeconds: z.coerce.number().int().min(3).max(120),
  swapSeconds: z.coerce.number().int().min(5).max(300),
  ideas: z
    .array(trimmed(140).min(1, "Every envelope needs a date idea."))
    .length(ENVELOPE_COUNT),
});

export type GameInput = z.infer<typeof gameSchema>;

export const envelopeNumber = z.number().int().min(1).max(ENVELOPE_COUNT);

export const playActionSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("choose"), number: envelopeNumber, auto: z.boolean().optional() }),
  z.object({ type: z.literal("eliminate"), number: envelopeNumber, auto: z.boolean().optional() }),
  z.object({ type: z.literal("decide"), swap: z.boolean(), auto: z.boolean().optional() }),
]);

export type PlayAction = z.infer<typeof playActionSchema>;

export const uuidSchema = z.string().uuid();

/** Only allow same-site relative redirects, to prevent open redirects. */
export function safeRedirectPath(value: unknown, fallback = "/dashboard"): string {
  if (typeof value !== "string") return fallback;
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return fallback;
  return value;
}
