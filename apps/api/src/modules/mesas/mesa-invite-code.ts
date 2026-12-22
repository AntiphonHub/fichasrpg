import { randomInt } from "node:crypto";
import { z } from "zod";

const alphabet = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
const shortCode = /^[2-9A-HJ-NP-Z]{5}-[2-9A-HJ-NP-Z]{5}$/;
const uuid = z.uuid();

function formatCode(value: string) {
  return `${value.slice(0, 5)}-${value.slice(5)}`;
}

export const inviteCodeSchema = z.string().trim().max(80)
  .transform((code) => uuid.safeParse(code).success
    ? code.toLowerCase()
    : formatCode(code.toUpperCase().replace(/[\s-]/g, "")))
  .pipe(z.union([uuid, z.string().regex(shortCode)]));

export function generateInviteCode() {
  return formatCode(Array.from({ length: 10 }, () => alphabet[randomInt(alphabet.length)]).join(""));
}
