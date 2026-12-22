import { coverStorage } from "../../config/r2";
import { dndCover } from "./sistemas.service";

if (!coverStorage) {
  console.error("Configure o Cloudflare R2 para publicar a capa do preset.");
  process.exitCode = 1;
} else {
  try {
    await coverStorage.write(dndCover.key, Bun.file(dndCover.asset), { type: dndCover.type });
    console.log(`Capa publicada em ${dndCover.key}`);
  } catch {
    console.error("Não foi possível publicar a capa do preset no Cloudflare R2.");
    process.exitCode = 1;
  }
}
