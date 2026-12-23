import { z } from "zod";

export const POST_MAX_CHARS = 280;
export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 50;

export const uuidSchema = z.string().uuid();

export const handleSchema = z
  .string()
  .trim()
  .regex(/^[a-zA-Z0-9_]{3,24}$/, "Handle must be 3–24 letters, numbers, or underscores");

export const hashtagSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9_]{1,64}$/, "Invalid hashtag");

export const createPostSchema = z.object({
  body: z
    .string()
    .transform((v) => v.trim())
    .pipe(
      z
        .string()
        .min(1, "Post cannot be empty")
        .max(POST_MAX_CHARS, `Post cannot exceed ${POST_MAX_CHARS} characters`)
    ),
  replyToId: uuidSchema.optional().nullable(),
  quoteOfId: uuidSchema.optional().nullable(),
});

export const updateProfileSchema = z
  .object({
    handle: handleSchema.optional(),
    displayName: z
      .string()
      .trim()
      .min(1, "Display name is required")
      .max(50, "Display name cannot exceed 50 characters")
      .optional(),
    bio: z.string().max(160, "Bio cannot exceed 160 characters").optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided",
  });

export const paginationQuerySchema = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).default(DEFAULT_PAGE_SIZE),
});

export const searchQuerySchema = z.object({
  q: z.string().trim().min(1, "Search query is required").max(100),
  type: z.enum(["posts", "users"]).default("posts"),
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).default(DEFAULT_PAGE_SIZE),
});
