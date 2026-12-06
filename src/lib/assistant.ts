import { z } from "zod";
import { LANGS } from "@/lib/i18n";

/** One short exchange: nothing is stored, and each request is bounded to keep usage reasonable. */
export const MAX_ASSISTANT_MESSAGES = 12;
export const MAX_ASSISTANT_CHARS = 1500;

export const assistantRequest = z.object({
  lang: z.enum(LANGS.map(([code]) => code) as [string, ...string[]]),
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().trim().min(1).max(MAX_ASSISTANT_CHARS),
      }),
    )
    .min(1)
    .max(MAX_ASSISTANT_MESSAGES)
    .refine((list) => list[list.length - 1]?.role === "user", "last message must be the visitor's"),
});
export type AssistantMessage = z.infer<typeof assistantRequest>["messages"][number];
