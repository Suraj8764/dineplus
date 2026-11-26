import { z } from "zod";

const optional = z
  .string()
  .optional()
  .transform((v) => (v && v.trim() !== "" ? v : undefined));

const secret = z.string().min(32, "must be at least 32 characters");

const envSchema = z
  .object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  NEXT_PUBLIC_APP_URL: z.string().url().default("http://localhost:3000"),
  /** Selects the storage backend: "mongo" (MongoDB/Mongoose) or "supabase" (Postgres via Drizzle). */
  DB_PROVIDER: z.enum(["mongo", "supabase"]).default("mongo"),
  MONGODB_URI: optional,
  /** Postgres connection string (Supabase pooler or direct). Server-only. */
  DATABASE_URL: optional,
  NEXT_PUBLIC_SUPABASE_URL: optional,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: optional,
  SUPABASE_SERVICE_ROLE_KEY: optional,
  /** Signs short-lived Realtime tokens that carry the restaurant claim used by RLS. */
  SUPABASE_JWT_SECRET: optional,
  AUTH_SECRET: secret,
  TABLE_SESSION_SECRET: secret,
  RESEND_API_KEY: optional,
  EMAIL_FROM: optional,
  CLOUDINARY_CLOUD_NAME: optional,
  CLOUDINARY_API_KEY: optional,
  CLOUDINARY_API_SECRET: optional,
  UPSTASH_REDIS_REST_URL: optional,
  UPSTASH_REDIS_REST_TOKEN: optional,
  RAZORPAY_KEY_ID: optional,
  RAZORPAY_KEY_SECRET: optional,
  RAZORPAY_WEBHOOK_SECRET: optional,
  AI_VISION_API_KEY: optional,
  AI_VISION_MODEL: optional,
  })
  .superRefine((env, ctx) => {
    const need = (key: keyof typeof env, provider: string) => {
      if (!env[key]) ctx.addIssue({ code: "custom", path: [key], message: `is required when DB_PROVIDER=${provider}` });
    };
    if (env.DB_PROVIDER === "mongo") need("MONGODB_URI", "mongo");
    if (env.DB_PROVIDER === "supabase") need("DATABASE_URL", "supabase");
  });

export type Env = z.infer<typeof envSchema>;

let cached: Env | undefined;

/** Server-only. Throws with a readable message listing every invalid variable; no secret has a default. */
export function getEnv(source: NodeJS.ProcessEnv = process.env): Env {
  if (source === process.env && cached) return cached;
  const parsed = envSchema.safeParse(source);
  if (!parsed.success) {
    const problems = parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ");
    throw new Error(`Invalid environment configuration: ${problems}`);
  }
  if (source === process.env) cached = parsed.data;
  return parsed.data;
}

export function integrations(env: Env = getEnv()) {
  return {
    email: Boolean(env.RESEND_API_KEY && env.EMAIL_FROM),
    storage: Boolean(env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET),
    redisRateLimit: Boolean(env.UPSTASH_REDIS_REST_URL && env.UPSTASH_REDIS_REST_TOKEN),
    razorpay: Boolean(env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET && env.RAZORPAY_WEBHOOK_SECRET),
    aiScanner: Boolean(env.AI_VISION_API_KEY && env.AI_VISION_MODEL),
  };
}
