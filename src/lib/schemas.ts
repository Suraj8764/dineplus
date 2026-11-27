import { z } from "zod";

/** Accepts both MongoDB ObjectIds and Postgres UUIDs; the active provider decides which ever exist. */
export const objectIdSchema = z
  .string()
  .regex(/^(?:[0-9a-fA-F]{24}|[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12})$/, "Invalid id");

export const passwordSchema = z
  .string()
  .min(10, "Use at least 10 characters")
  .max(128, "Use at most 128 characters")
  .regex(/[A-Za-z]/, "Include at least one letter")
  .regex(/[0-9]/, "Include at least one number");

const phoneSchema = z
  .string()
  .trim()
  .regex(/^[+0-9 ()-]{7,20}$/, "Enter a valid phone number");

export const provisionRestaurantSchema = z
  .object({
    name: z.string().trim().min(2).max(80),
    ownerName: z.string().trim().min(2).max(80),
    ownerEmail: z.string().trim().toLowerCase().email().max(120),
    ownerPhone: phoneSchema,
    address: z.string().trim().min(3).max(200),
    category: z.string().trim().min(2).max(60),
    planId: objectIdSchema,
    status: z.enum(["trial", "active"]).default("trial"),
  })
  .strict();

export type ProvisionRestaurantInput = z.infer<typeof provisionRestaurantSchema>;

export const updateRestaurantSchema = z
  .object({
    name: z.string().trim().min(2).max(80),
    category: z.string().trim().min(2).max(60),
    address: z.string().trim().min(3).max(200),
    phone: phoneSchema,
    status: z.enum(["trial", "active", "inactive", "suspended"]),
    planId: objectIdSchema,
  })
  .partial()
  .strict()
  .refine((v) => Object.keys(v).length > 0, "Nothing to update");

export type UpdateRestaurantInput = z.infer<typeof updateRestaurantSchema>;

const limitSchema = z.number().int().min(0).max(1_000_000).nullable();

export const updatePlanSchema = z
  .object({
    name: z.string().trim().min(2).max(60),
    pricePaise: z.number().int().min(0).max(100_000_000),
    isActive: z.boolean(),
    features: z.array(z.string().trim().min(1).max(80)).max(30),
    limits: z
      .object({
        tables: limitSchema,
        staff: limitSchema,
        aiScanPages: limitSchema,
        branches: limitSchema,
      })
      .partial()
      .strict(),
  })
  .partial()
  .strict()
  .refine((v) => Object.keys(v).length > 0, "Nothing to update");

export type UpdatePlanInput = z.infer<typeof updatePlanSchema>;

export const acceptInviteSchema = z
  .object({
    token: z.string().min(20).max(200),
    password: passwordSchema,
  })
  .strict();

export const restaurantListQuerySchema = z.object({
  q: z.string().trim().max(80).optional(),
  status: z.enum(["trial", "active", "inactive", "suspended", "pending_activation"]).optional(),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});
