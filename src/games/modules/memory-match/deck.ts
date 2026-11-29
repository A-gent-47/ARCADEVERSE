import { CARD_GLYPHS, type CardGlyphId } from "@/games/modules/memory-match/CardIcons";

export type MemoryGridMode = "classic" | "extended" | "hardcore";

export interface MemoryGridConfig {
  id: MemoryGridMode;
  label: string;
  cols: number;
  rows: number;
  pairs: number;
}

export const MEMORY_GRID_CONFIGS: readonly MemoryGridConfig[] = [
  { id: "classic", label: "CLASSIC (4×4)", cols: 4, rows: 4, pairs: 8 },
  { id: "extended", label: "EXTENDED (4×5)", cols: 5, rows: 4, pairs: 10 },
  { id: "hardcore", label: "HARDCORE (6×4)", cols: 6, rows: 4, pairs: 12 },
] as const;

export interface MemoryCard {
  id: number;
  glyph: CardGlyphId;
  label: string;
  color: string;
  isFlipped: boolean;
  isMatched: boolean;
}

export function getGridConfig(mode: MemoryGridMode): MemoryGridConfig {
  return (
    MEMORY_GRID_CONFIGS.find((cfg) => cfg.id === mode) ??
    MEMORY_GRID_CONFIGS[0]
  );
}

export function createDeck(mode: MemoryGridMode): MemoryCard[] {
  const config = getGridConfig(mode);
  const selectedGlyphs = CARD_GLYPHS.slice(0, config.pairs);

  const pool: Omit<MemoryCard, "id">[] = [];
  for (const glyph of selectedGlyphs) {
    pool.push({
      glyph: glyph.id,
      label: glyph.label,
      color: glyph.color,
      isFlipped: false,
      isMatched: false,
    });
    pool.push({
      glyph: glyph.id,
      label: glyph.label,
      color: glyph.color,
      isFlipped: false,
      isMatched: false,
    });
  }

  // Fisher-Yates shuffle
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = pool[i];
    pool[i] = pool[j];
    pool[j] = tmp;
  }

  return pool.map((card, index) => ({
    ...card,
    id: index,
  }));
}
