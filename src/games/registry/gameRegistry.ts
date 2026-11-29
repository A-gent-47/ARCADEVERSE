import { GAMES_DATA } from "@/games/metadata/gamesData";
import type {
  CabinetWall,
  GameCategory,
  GameId,
  GameMetadata,
} from "@/games/types/game";

class CentralizedGameRegistry {
  private readonly games: readonly GameMetadata[];
  private readonly byId: Map<string, GameMetadata>;

  constructor(entries: readonly GameMetadata[]) {
    this.games = entries;
    this.byId = new Map(entries.map((game) => [game.id, game]));
  }

  getAll(): readonly GameMetadata[] {
    return this.games;
  }

  getById(id: string): GameMetadata | undefined {
    return this.byId.get(id);
  }

  has(id: string): id is GameId {
    return this.byId.has(id);
  }

  getByCategory(category: "All" | GameCategory): readonly GameMetadata[] {
    if (category === "All") {
      return this.games;
    }
    return this.games.filter((game) => game.category === category);
  }

  getByWall(wall: CabinetWall): readonly GameMetadata[] {
    return this.games
      .filter((game) => game.cabinetPlacement.wall === wall)
      .sort(
        (a, b) => a.cabinetPlacement.slotIndex - b.cabinetPlacement.slotIndex
      );
  }

  getFeatured(): GameMetadata {
    return this.byId.get("space-invaders") ?? this.games[0];
  }

  getCount(): number {
    return this.games.length;
  }
}

export const GameRegistry = new CentralizedGameRegistry(GAMES_DATA);
