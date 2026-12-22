import { S3Client } from "bun";
import { env } from "./env";

export const coverStorage = env.R2_ENDPOINT ? new S3Client({
  endpoint: env.R2_ENDPOINT, bucket: env.R2_BUCKET,
  accessKeyId: env.R2_ACCESS_KEY_ID, secretAccessKey: env.R2_SECRET_ACCESS_KEY, region: "auto",
}) : null;
