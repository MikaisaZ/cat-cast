import {
  CATCHABLE_DEFINITIONS,
  type CatchableDefinition,
} from './catchables';

export interface LevelSpawnWeight {
  readonly fishType: string;
  readonly weight: number;
  readonly speedMultiplier?: number;
  readonly valueMultiplier?: number;
}

export interface LevelDefinition {
  readonly level: number;
  readonly targetCoins: number;
  readonly durationSeconds: number;
  readonly initialCatchables: number;
  readonly maxCatchables: number;
  readonly minSpawnDelayMs: number;
  readonly maxSpawnDelayMs: number;
  /** Guaranteed opening composition; weighted draws fill any remaining slots. */
  readonly initialRoster: readonly string[];
  readonly maxAliveByType?: Readonly<Record<string, number>>;
  readonly maxAliveByCategory?: Readonly<
    Partial<Record<CatchableDefinition['category'], number>>
  >;
  readonly maxConsecutiveSameType?: number;
  readonly spawnTable: readonly LevelSpawnWeight[];
}

/**
 * Hand-authored early-game pacing. Each level changes both population density
 * and composition, instead of merely raising the coin target.
 */
export const LEVEL_DEFINITIONS: readonly LevelDefinition[] = [
  {
    level: 1,
    targetCoins: 200,
    durationSeconds: 65,
    initialCatchables: 7,
    maxCatchables: 9,
    minSpawnDelayMs: 1_350,
    maxSpawnDelayMs: 2_100,
    initialRoster: ['blue', 'blue', 'blue', 'blue', 'koi', 'message-bottle', 'seaweed'],
    maxAliveByType: { seaweed: 1, 'old-boot': 1 },
    maxAliveByCategory: { treasure: 1, junk: 2 },
    maxConsecutiveSameType: 2,
    spawnTable: [
      { fishType: 'blue', weight: 72 },
      { fishType: 'koi', weight: 18 },
      { fishType: 'message-bottle', weight: 4 },
      { fishType: 'seaweed', weight: 4 },
      { fishType: 'old-boot', weight: 2 },
    ],
  },
  {
    level: 2,
    targetCoins: 320,
    durationSeconds: 65,
    initialCatchables: 8,
    maxCatchables: 10,
    minSpawnDelayMs: 1_250,
    maxSpawnDelayMs: 1_950,
    initialRoster: ['blue', 'blue', 'koi', 'koi', 'puffer', 'puffer', 'golden', 'seaweed'],
    maxAliveByType: { golden: 1, seaweed: 1, 'old-boot': 1 },
    maxAliveByCategory: { treasure: 1, junk: 2 },
    maxConsecutiveSameType: 2,
    spawnTable: [
      { fishType: 'blue', weight: 38 },
      { fishType: 'koi', weight: 30 },
      { fishType: 'puffer', weight: 20 },
      { fishType: 'message-bottle', weight: 4 },
      { fishType: 'golden', weight: 1 },
      { fishType: 'seaweed', weight: 5 },
      { fishType: 'old-boot', weight: 2 },
    ],
  },
  {
    level: 3,
    targetCoins: 440,
    durationSeconds: 62,
    initialCatchables: 8,
    maxCatchables: 11,
    minSpawnDelayMs: 1_150,
    maxSpawnDelayMs: 1_800,
    initialRoster: ['blue', 'koi', 'puffer', 'catfish', 'fast', 'fast', 'message-bottle', 'seaweed'],
    maxAliveByType: { fast: 4, golden: 1, seaweed: 1, 'old-boot': 1 },
    maxAliveByCategory: { treasure: 1, junk: 2 },
    maxConsecutiveSameType: 2,
    spawnTable: [
      { fishType: 'blue', weight: 24 },
      { fishType: 'koi', weight: 18 },
      { fishType: 'puffer', weight: 10 },
      { fishType: 'catfish', weight: 8 },
      { fishType: 'fast', weight: 28, speedMultiplier: 1.04 },
      { fishType: 'message-bottle', weight: 5 },
      { fishType: 'golden', weight: 2 },
      { fishType: 'seaweed', weight: 3 },
      { fishType: 'old-boot', weight: 2 },
    ],
  },
  {
    level: 4,
    targetCoins: 560,
    durationSeconds: 60,
    initialCatchables: 9,
    maxCatchables: 12,
    minSpawnDelayMs: 1_050,
    maxSpawnDelayMs: 1_700,
    initialRoster: ['blue', 'koi', 'puffer', 'catfish', 'fast', 'message-bottle', 'message-bottle', 'treasure-chest', 'seaweed'],
    maxAliveByType: { 'message-bottle': 3, 'treasure-chest': 1, seaweed: 1, 'old-boot': 1 },
    maxAliveByCategory: { treasure: 3, junk: 2 },
    maxConsecutiveSameType: 2,
    spawnTable: [
      { fishType: 'blue', weight: 20 },
      { fishType: 'koi', weight: 16 },
      { fishType: 'puffer', weight: 12 },
      { fishType: 'catfish', weight: 12 },
      { fishType: 'fast', weight: 10 },
      { fishType: 'message-bottle', weight: 18 },
      { fishType: 'treasure-chest', weight: 2 },
      { fishType: 'golden', weight: 3 },
      { fishType: 'seaweed', weight: 5 },
      { fishType: 'old-boot', weight: 2 },
    ],
  },
  {
    level: 5,
    targetCoins: 680,
    durationSeconds: 60,
    initialCatchables: 9,
    maxCatchables: 13,
    minSpawnDelayMs: 1_000,
    maxSpawnDelayMs: 1_600,
    initialRoster: ['blue', 'koi', 'puffer', 'catfish', 'fast', 'message-bottle', 'seaweed', 'seaweed', 'old-boot'],
    maxAliveByType: { 'message-bottle': 2, 'treasure-chest': 1, golden: 1, seaweed: 3, 'old-boot': 1 },
    maxAliveByCategory: { treasure: 2, junk: 3 },
    maxConsecutiveSameType: 2,
    spawnTable: [
      { fishType: 'blue', weight: 18 },
      { fishType: 'koi', weight: 16 },
      { fishType: 'puffer', weight: 12 },
      { fishType: 'catfish', weight: 12 },
      { fishType: 'fast', weight: 12 },
      { fishType: 'message-bottle', weight: 6 },
      { fishType: 'treasure-chest', weight: 2 },
      { fishType: 'golden', weight: 4 },
      { fishType: 'seaweed', weight: 16 },
      { fishType: 'old-boot', weight: 2 },
    ],
  },
  {
    level: 6,
    targetCoins: 900,
    durationSeconds: 62,
    initialCatchables: 10,
    maxCatchables: 14,
    minSpawnDelayMs: 950,
    maxSpawnDelayMs: 1_500,
    initialRoster: ['blue', 'koi', 'puffer', 'catfish', 'catfish', 'catfish', 'fast', 'message-bottle', 'golden', 'seaweed'],
    maxAliveByType: { catfish: 6, 'message-bottle': 2, 'treasure-chest': 1, golden: 2, seaweed: 2, 'old-boot': 1 },
    maxAliveByCategory: { treasure: 3, junk: 2 },
    maxConsecutiveSameType: 2,
    spawnTable: [
      { fishType: 'blue', weight: 10 },
      { fishType: 'koi', weight: 14 },
      { fishType: 'puffer', weight: 10 },
      { fishType: 'catfish', weight: 30, speedMultiplier: 1.05 },
      { fishType: 'fast', weight: 12 },
      { fishType: 'message-bottle', weight: 7 },
      { fishType: 'treasure-chest', weight: 3 },
      { fishType: 'golden', weight: 6 },
      { fishType: 'seaweed', weight: 6 },
      { fishType: 'old-boot', weight: 2 },
    ],
  },
  {
    level: 7,
    targetCoins: 1_100,
    durationSeconds: 62,
    initialCatchables: 10,
    maxCatchables: 15,
    minSpawnDelayMs: 900,
    maxSpawnDelayMs: 1_450,
    initialRoster: ['koi', 'puffer', 'catfish', 'fast', 'fast', 'golden', 'golden', 'message-bottle', 'treasure-chest', 'seaweed'],
    maxAliveByType: { golden: 3, 'message-bottle': 2, 'treasure-chest': 2, seaweed: 2, 'old-boot': 1 },
    maxAliveByCategory: { treasure: 3, junk: 2 },
    maxConsecutiveSameType: 2,
    spawnTable: [
      { fishType: 'blue', weight: 8, speedMultiplier: 1.05 },
      { fishType: 'koi', weight: 12, speedMultiplier: 1.04 },
      { fishType: 'puffer', weight: 8 },
      { fishType: 'catfish', weight: 14 },
      { fishType: 'fast', weight: 18, speedMultiplier: 1.08 },
      { fishType: 'message-bottle', weight: 7 },
      { fishType: 'treasure-chest', weight: 5 },
      { fishType: 'golden', weight: 20, speedMultiplier: 1.05 },
      { fishType: 'seaweed', weight: 6 },
      { fishType: 'old-boot', weight: 2 },
    ],
  },
  {
    level: 8,
    targetCoins: 1_320,
    durationSeconds: 65,
    initialCatchables: 11,
    maxCatchables: 16,
    minSpawnDelayMs: 850,
    maxSpawnDelayMs: 1_400,
    initialRoster: ['koi', 'puffer', 'catfish', 'catfish', 'fast', 'fast', 'golden', 'message-bottle', 'message-bottle', 'treasure-chest', 'seaweed'],
    maxAliveByType: { golden: 3, 'message-bottle': 2, 'treasure-chest': 2, seaweed: 2, 'old-boot': 1 },
    maxAliveByCategory: { treasure: 4, junk: 2 },
    maxConsecutiveSameType: 2,
    spawnTable: [
      { fishType: 'blue', weight: 8, speedMultiplier: 1.08 },
      { fishType: 'koi', weight: 10, speedMultiplier: 1.06 },
      { fishType: 'puffer', weight: 8 },
      { fishType: 'catfish', weight: 18, speedMultiplier: 1.06 },
      { fishType: 'fast', weight: 18, speedMultiplier: 1.06 },
      { fishType: 'message-bottle', weight: 9 },
      { fishType: 'treasure-chest', weight: 12 },
      { fishType: 'golden', weight: 10 },
      { fishType: 'seaweed', weight: 5 },
      { fishType: 'old-boot', weight: 2 },
    ],
  },
] as const;

const PROCEDURAL_LEVEL_PHASES = [
  {
    initialRoster: ['fast', 'fast', 'fast', 'catfish', 'catfish', 'koi', 'puffer', 'golden', 'message-bottle', 'treasure-chest', 'seaweed'],
    maxAliveByType: { fast: 5, golden: 3, 'message-bottle': 2, 'treasure-chest': 2, seaweed: 2, 'old-boot': 1 },
    maxAliveByCategory: { treasure: 4, junk: 2 },
    spawnTable: [
      { fishType: 'blue', weight: 8 },
      { fishType: 'koi', weight: 10 },
      { fishType: 'puffer', weight: 8 },
      { fishType: 'catfish', weight: 16 },
      { fishType: 'fast', weight: 28, speedMultiplier: 1.08 },
      { fishType: 'golden', weight: 8 },
      { fishType: 'message-bottle', weight: 8 },
      { fishType: 'treasure-chest', weight: 6 },
      { fishType: 'seaweed', weight: 6 },
      { fishType: 'old-boot', weight: 2 },
    ],
  },
  {
    initialRoster: ['golden', 'golden', 'treasure-chest', 'treasure-chest', 'message-bottle', 'message-bottle', 'catfish', 'fast', 'koi', 'puffer', 'seaweed'],
    maxAliveByType: { golden: 4, 'message-bottle': 3, 'treasure-chest': 3, seaweed: 2, 'old-boot': 1 },
    maxAliveByCategory: { treasure: 5, junk: 2 },
    spawnTable: [
      { fishType: 'blue', weight: 6 },
      { fishType: 'koi', weight: 10 },
      { fishType: 'puffer', weight: 8 },
      { fishType: 'catfish', weight: 16 },
      { fishType: 'fast', weight: 14 },
      { fishType: 'golden', weight: 18 },
      { fishType: 'message-bottle', weight: 10 },
      { fishType: 'treasure-chest', weight: 10 },
      { fishType: 'seaweed', weight: 6 },
      { fishType: 'old-boot', weight: 2 },
    ],
  },
  {
    initialRoster: ['catfish', 'catfish', 'catfish', 'puffer', 'puffer', 'fast', 'koi', 'golden', 'message-bottle', 'seaweed', 'old-boot'],
    maxAliveByType: { catfish: 6, puffer: 4, 'message-bottle': 2, 'treasure-chest': 2, seaweed: 3, 'old-boot': 1 },
    maxAliveByCategory: { treasure: 4, junk: 3 },
    spawnTable: [
      { fishType: 'blue', weight: 8 },
      { fishType: 'koi', weight: 10 },
      { fishType: 'puffer', weight: 16 },
      { fishType: 'catfish', weight: 24, speedMultiplier: 1.04 },
      { fishType: 'fast', weight: 12 },
      { fishType: 'golden', weight: 8 },
      { fishType: 'message-bottle', weight: 7 },
      { fishType: 'treasure-chest', weight: 5 },
      { fishType: 'seaweed', weight: 8 },
      { fishType: 'old-boot', weight: 2 },
    ],
  },
] as const;

/** Returns a hand-authored level or a bounded procedural continuation. */
export const getLevelDefinition = (level: number): LevelDefinition => {
  if (!Number.isInteger(level) || level <= 0) {
    throw new RangeError('Level number must be a positive integer.');
  }

  const authored = LEVEL_DEFINITIONS[level - 1];
  if (authored) {
    return authored;
  }

  const template = LEVEL_DEFINITIONS.at(-1);
  if (!template) {
    throw new Error('At least one level definition is required.');
  }

  const extraLevelCount = level - template.level;
  const speedMultiplier = Math.min(1.22, 1 + extraLevelCount * 0.015);
  const phase = PROCEDURAL_LEVEL_PHASES[
    (extraLevelCount - 1) % PROCEDURAL_LEVEL_PHASES.length
  ];
  if (!phase) {
    throw new Error('Procedural level phase configuration is missing.');
  }
  const phaseSpawnTable: readonly LevelSpawnWeight[] = phase.spawnTable;

  return {
    ...template,
    level,
    targetCoins: template.targetCoins + extraLevelCount * 240,
    initialCatchables: Math.min(14, template.initialCatchables + Math.floor(extraLevelCount / 3)),
    maxCatchables: Math.min(18, template.maxCatchables + Math.floor(extraLevelCount / 2)),
    minSpawnDelayMs: Math.max(700, template.minSpawnDelayMs - extraLevelCount * 15),
    maxSpawnDelayMs: Math.max(1_150, template.maxSpawnDelayMs - extraLevelCount * 20),
    initialRoster: phase.initialRoster,
    maxAliveByType: phase.maxAliveByType,
    maxAliveByCategory: phase.maxAliveByCategory,
    maxConsecutiveSameType: 2,
    spawnTable: phaseSpawnTable.map((entry) => ({
      ...entry,
      speedMultiplier: (entry.speedMultiplier ?? 1) * speedMultiplier,
    })),
  };
};

/** Applies a level's weights and restrained difficulty multipliers to the catalog. */
export const createLevelCatchableDefinitions = (
  levelOrDefinition: number | LevelDefinition,
  catalog: readonly CatchableDefinition[] = CATCHABLE_DEFINITIONS,
): readonly CatchableDefinition[] => {
  const level =
    typeof levelOrDefinition === 'number'
      ? getLevelDefinition(levelOrDefinition)
      : levelOrDefinition;
  const totalWeight = level.spawnTable.reduce(
    (sum, entry) => sum + entry.weight,
    0,
  );
  if (!Number.isFinite(totalWeight) || Math.abs(totalWeight - 100) > 1e-6) {
    throw new RangeError(
      `Level ${level.level} spawn weights must add up to 100 (received ${totalWeight}).`,
    );
  }

  return level.spawnTable.map((entry) => {
    const base = catalog.find(
      (candidate) => candidate.fishType === entry.fishType,
    );
    if (!base) {
      throw new Error(
        `Level ${level.level} references unknown catchable: ${entry.fishType}.`,
      );
    }
    if (!Number.isFinite(entry.weight) || entry.weight <= 0) {
      throw new RangeError(
        `Level ${level.level} has an invalid weight for ${entry.fishType}.`,
      );
    }

    return {
      ...base,
      weight: entry.weight,
      speed: Math.round(base.speed * (entry.speedMultiplier ?? 1) * 10) / 10,
      value: Math.round(base.value * (entry.valueMultiplier ?? 1)),
    };
  });
};
