import { cors } from "@elysiajs/cors";
import { env } from "./env";

export const corsConfig = cors({
  origin: env.CORS_ORIGINS.split(",").map((origin) => origin.trim()).filter(Boolean),
});
