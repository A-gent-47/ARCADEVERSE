export interface GameSessionResult {
  gameId: string;
  score: number;
  won: boolean;
  durationSeconds: number;
  metadata?: Record<string, number | string>;
}

export interface GameModuleProps {
  isFullscreen: boolean;
  onSessionComplete?: (result: GameSessionResult) => void;
}

