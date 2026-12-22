import type { S3Client } from "bun";
import { dnd2024 } from "./dnd-2024";

export const dndCover = {
  key: `sistemas/presets/${dnd2024.id}/v${dnd2024.revision}/cover.webp`,
  asset: new URL("./assets/dnd-2024.webp", import.meta.url),
  type: "image/webp",
};

export class SistemasService {
  constructor(private readonly storage: S3Client | null) {}

  listPresets() {
    const { system: _system, catalog: _catalog, ...summary } = dnd2024;
    return { sistemas: [summary], nextCursor: null };
  }

  getPreset(id: string) {
    return id === dnd2024.id ? dnd2024 : null;
  }

  async readPresetCover(id: string) {
    if (!this.getPreset(id)) return null;
    if (this.storage) {
      try {
        return await this.storage.file(dndCover.key).arrayBuffer();
      } catch (error) {
        if (!(typeof error === "object" && error !== null && "code" in error && error.code === "NoSuchKey")) throw error;
      }
    }
    return Bun.file(dndCover.asset).arrayBuffer();
  }
}
