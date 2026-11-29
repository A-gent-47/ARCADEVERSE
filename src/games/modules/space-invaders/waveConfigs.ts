export type EnemyKind =
  | "squid"
  | "crab"
  | "octo"
  | "elite"
  | "scout"
  | "gunner";

export interface WaveEnemySpec {
  col: number;
  row: number;
  kind: EnemyKind;
}

export interface BunkerLayoutSpec {
  centers: readonly number[];
  cols: number;
  rows: number;
}

export interface WaveDefinition {
  waveNumber: 1 | 2 | 3 | 4 | 5;
  name: string;
  subtitle: string;
  isBoss: boolean;
  startY: number;
  baseStepMs: number;
  fireCadenceMs: number;
  bunkers: BunkerLayoutSpec;
  enemies: readonly WaveEnemySpec[];
}

export interface EnemyRoleStats {
  kind: EnemyKind;
  points: number;
  empGain: number;
  width: number;
  height: number;
  baseHp: number;
  colorHex: string;
  glowHex: number;
}

export const ENEMY_STATS: Record<EnemyKind, EnemyRoleStats> = {
  squid: {
    kind: "squid",
    points: 30,
    empGain: 5,
    width: 24,
    height: 24,
    baseHp: 1,
    colorHex: "#FF4FA3",
    glowHex: 0xff4fa3,
  },
  crab: {
    kind: "crab",
    points: 20,
    empGain: 5,
    width: 27,
    height: 20,
    baseHp: 1,
    colorHex: "#00E5FF",
    glowHex: 0x00e5ff,
  },
  octo: {
    kind: "octo",
    points: 10,
    empGain: 5,
    width: 30,
    height: 20,
    baseHp: 1,
    colorHex: "#9B5CFF",
    glowHex: 0x9b5cff,
  },
  elite: {
    kind: "elite",
    points: 60,
    empGain: 12,
    width: 30,
    height: 24,
    baseHp: 2,
    colorHex: "#FBBF24",
    glowHex: 0xfbbf24,
  },
  scout: {
    kind: "scout",
    points: 50,
    empGain: 8,
    width: 26,
    height: 22,
    baseHp: 1,
    colorHex: "#FB7185",
    glowHex: 0xfb7185,
  },
  gunner: {
    kind: "gunner",
    points: 45,
    empGain: 8,
    width: 28,
    height: 24,
    baseHp: 1,
    colorHex: "#E879F9",
    glowHex: 0xe879f9,
  },
};

function buildWave1Enemies(): WaveEnemySpec[] {
  const list: WaveEnemySpec[] = [];
  for (let row = 0; row < 5; row++) {
    const kind: EnemyKind = row === 0 ? "squid" : row <= 2 ? "crab" : "octo";
    for (let col = 0; col < 10; col++) {
      list.push({ col, row, kind });
    }
  }
  return list;
}

function buildWave2Enemies(): WaveEnemySpec[] {
  // Iron Chevron: V-shaped wedge fronted by Armoured Elites
  const list: WaveEnemySpec[] = [];
  for (let col = 0; col < 10; col++) {
    const distFromCenter = Math.abs(col - 4.5);
    const tipRow = Math.round(4 - distFromCenter * 0.75);
    for (let row = 0; row <= tipRow; row++) {
      let kind: EnemyKind = "crab";
      if (row === tipRow) {
        kind = "elite";
      } else if (row === 0) {
        kind = "squid";
      }
      list.push({ col, row, kind });
    }
  }
  return list;
}

function buildWave3Enemies(): WaveEnemySpec[] {
  // Interceptor Swarm: Twin flanking squadrons + Diving Scouts
  const list: WaveEnemySpec[] = [];
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 10; col++) {
      // Hollow middle lower gap to highlight twin flanking wings
      if ((col === 4 || col === 5) && row >= 2) continue;
      let kind: EnemyKind = "octo";
      if (row === 0 && (col <= 1 || col >= 8 || col === 4 || col === 5)) {
        kind = "scout";
      } else if (row === 1 && (col === 2 || col === 7)) {
        kind = "scout";
      } else if (row <= 1) {
        kind = "squid";
      } else if (row === 2) {
        kind = "crab";
      }
      list.push({ col, row, kind });
    }
  }
  return list;
}

function buildWave4Enemies(): WaveEnemySpec[] {
  // Crossfire Fortress: Diamond/fortress combining Elites, Tri-Shot Gunners, and Diving Scouts
  const list: WaveEnemySpec[] = [];
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 10; col++) {
      const dx = Math.abs(col - 4.5);
      const dy = Math.abs(row - 2);
      if (dx + dy * 1.15 > 5.4) continue;

      let kind: EnemyKind = "crab";
      if (row === 4 || (row === 3 && (col === 2 || col === 7))) {
        kind = "elite";
      } else if (row === 1 && (col === 3 || col === 4 || col === 5 || col === 6)) {
        kind = "gunner";
      } else if (row === 0 && (col === 2 || col === 7)) {
        kind = "scout";
      } else if (row === 2 && (col === 1 || col === 8)) {
        kind = "scout";
      } else if (row === 0) {
        kind = "squid";
      }
      list.push({ col, row, kind });
    }
  }
  return list;
}

export const SECTOR_WAVES: readonly WaveDefinition[] = [
  {
    waveNumber: 1,
    name: "ORBITAL VANGUARD",
    subtitle: "Standard grid + 4 defense bunkers",
    isBoss: false,
    startY: 64,
    baseStepMs: 560,
    fireCadenceMs: 980,
    bunkers: { centers: [110, 250, 390, 530], cols: 10, rows: 6 },
    enemies: buildWave1Enemies(),
  },
  {
    waveNumber: 2,
    name: "IRON CHEVRON",
    subtitle: "Armoured Elites lead the wedge",
    isBoss: false,
    startY: 62,
    baseStepMs: 520,
    fireCadenceMs: 920,
    bunkers: { centers: [195, 445], cols: 16, rows: 6 },
    enemies: buildWave2Enemies(),
  },
  {
    waveNumber: 3,
    name: "INTERCEPTOR SWARM",
    subtitle: "Twin wings + Diving Scouts",
    isBoss: false,
    startY: 62,
    baseStepMs: 490,
    fireCadenceMs: 880,
    bunkers: { centers: [140, 320, 500], cols: 11, rows: 6 },
    enemies: buildWave3Enemies(),
  },
  {
    waveNumber: 4,
    name: "CROSSFIRE FORTRESS",
    subtitle: "Elites, Tri-Shot Gunners & Scouts",
    isBoss: false,
    startY: 60,
    baseStepMs: 470,
    fireCadenceMs: 840,
    bunkers: { centers: [130, 340, 510], cols: 10, rows: 6 },
    enemies: buildWave4Enemies(),
  },
  {
    waveNumber: 5,
    name: "DREADNOUGHT MOTHERSHIP",
    subtitle: "Multi-phase Capital Siege",
    isBoss: true,
    startY: 84,
    baseStepMs: 450,
    fireCadenceMs: 760,
    bunkers: { centers: [], cols: 0, rows: 0 },
    enemies: [],
  },
] as const;

export function getWaveDefinition(waveNumber: number): WaveDefinition {
  const idx = ((waveNumber - 1) % 5 + 5) % 5;
  return SECTOR_WAVES[idx];
}
