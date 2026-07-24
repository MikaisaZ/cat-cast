import Phaser from 'phaser';

import {
  Fish,
  type FishBoundaryMode,
  type FishDirection,
} from '../entities/Fish';
import {
  CATCHABLE_DEFINITIONS,
  type CatchableDefinition,
} from '../data/catchables';
import {
  createLevelCatchableDefinitions,
  getLevelDefinition,
  type LevelDefinition,
} from '../data/levels';

/**
 * Backwards-compatible spawn input. New catchable metadata is optional for
 * custom Phase 1 callers and normalized before use.
 */
export type FishSpawnDefinition = Pick<
  CatchableDefinition,
  'fishType' | 'textureKey' | 'value' | 'speed' | 'weight'
> &
  Partial<
    Omit<
      CatchableDefinition,
      'fishType' | 'textureKey' | 'value' | 'speed' | 'weight'
    >
  >;

export interface SpawnSystemConfig {
  readonly scene: Phaser.Scene;
  readonly waterBounds: Phaser.Geom.Rectangle;
  readonly definitions?: readonly FishSpawnDefinition[];
  readonly level?: number;
  readonly levelDefinition?: LevelDefinition;
  readonly weightMultipliers?: Readonly<Record<string, number>>;
  readonly maxFish?: number;
  readonly initialFish?: number;
  readonly initialRoster?: readonly string[];
  readonly maxAliveByType?: Readonly<Record<string, number>>;
  readonly maxAliveByCategory?: Readonly<
    Partial<Record<CatchableDefinition['category'], number>>
  >;
  readonly maxConsecutiveSameType?: number;
  readonly minSpawnDelayMs?: number;
  readonly maxSpawnDelayMs?: number;
  readonly boundaryMode?: FishBoundaryMode;
  readonly random?: () => number;
}

export const DEFAULT_FISH_DEFINITIONS: readonly FishSpawnDefinition[] =
  CATCHABLE_DEFINITIONS;

export const SPAWN_EVENTS = {
  FISH_SPAWNED: 'spawn-fish-created',
  FISH_REMOVED: 'spawn-fish-removed',
  CATCHABLE_SPAWNED: 'spawn-fish-created',
  CATCHABLE_REMOVED: 'spawn-fish-removed',
} as const;

/** Owns weighted creation, movement and removal for active water catchables. */
export class SpawnSystem extends Phaser.Events.EventEmitter {
  private readonly scene: Phaser.Scene;
  private readonly waterBounds: Phaser.Geom.Rectangle;
  private readonly definitions: readonly CatchableDefinition[];
  private readonly levelDefinition?: LevelDefinition;
  private readonly maxFish: number;
  private readonly initialFish: number;
  private readonly initialRoster: readonly string[];
  private readonly maxAliveByType: Readonly<Record<string, number>>;
  private readonly maxAliveByCategory: Readonly<
    Partial<Record<CatchableDefinition['category'], number>>
  >;
  private readonly maxConsecutiveSameType: number;
  private readonly minSpawnDelayMs: number;
  private readonly maxSpawnDelayMs: number;
  private readonly boundaryMode: FishBoundaryMode;
  private readonly random: () => number;
  private readonly fish: Fish[] = [];
  private running = false;
  private initialized = false;
  private elapsedSinceSpawnMs = 0;
  private nextSpawnDelayMs = 0;
  private lastSpawnedType?: string;
  private consecutiveSameType = 0;
  private destroyed = false;

  public constructor(config: SpawnSystemConfig) {
    super();

    this.scene = config.scene;
    this.waterBounds = Phaser.Geom.Rectangle.Clone(config.waterBounds);
    this.levelDefinition =
      config.levelDefinition ??
      (config.level === undefined ? undefined : getLevelDefinition(config.level));
    const catalog = (config.definitions ?? DEFAULT_FISH_DEFINITIONS).map(
      (definition) => this.normalizeDefinition(definition),
    );
    const levelDefinitions = this.levelDefinition
      ? createLevelCatchableDefinitions(this.levelDefinition, catalog)
      : catalog;
    this.definitions = levelDefinitions.map((definition) => ({
      ...definition,
      weight:
        definition.weight *
        (config.weightMultipliers?.[definition.fishType] ?? 1),
    }));
    this.maxFish =
      config.maxFish ?? this.levelDefinition?.maxCatchables ?? 10;
    this.initialFish = Math.min(
      config.initialFish ?? this.levelDefinition?.initialCatchables ?? 7,
      this.maxFish,
    );
    this.initialRoster = [
      ...(config.initialRoster ?? this.levelDefinition?.initialRoster ?? []),
    ];
    this.maxAliveByType = {
      ...(config.maxAliveByType ?? this.levelDefinition?.maxAliveByType ?? {}),
    };
    this.maxAliveByCategory = {
      ...(config.maxAliveByCategory ??
        this.levelDefinition?.maxAliveByCategory ??
        {}),
    };
    this.maxConsecutiveSameType =
      config.maxConsecutiveSameType ??
      this.levelDefinition?.maxConsecutiveSameType ??
      2;
    this.minSpawnDelayMs =
      config.minSpawnDelayMs ?? this.levelDefinition?.minSpawnDelayMs ?? 1_050;
    this.maxSpawnDelayMs =
      config.maxSpawnDelayMs ?? this.levelDefinition?.maxSpawnDelayMs ?? 1_750;
    this.boundaryMode = config.boundaryMode ?? 'recycle';
    this.random = config.random ?? Math.random;

    this.validateConfig();
    this.scheduleNextSpawn();
    this.scene.events.once(
      Phaser.Scenes.Events.SHUTDOWN,
      this.handleSceneShutdown,
      this,
    );
  }

  public start(): void {
    if (this.destroyed) {
      throw new Error('Cannot start a destroyed SpawnSystem.');
    }
    if (this.running) {
      return;
    }

    this.running = true;
    if (!this.initialized) {
      this.initialized = true;
      for (const fishType of this.initialRoster) {
        this.positionInitialFish(this.spawnOne(fishType));
      }
      while (this.fish.length < this.initialFish) {
        this.positionInitialFish(this.spawnOne());
      }
      this.elapsedSinceSpawnMs = 0;
      this.scheduleNextSpawn();
    }
  }

  public stop(): void {
    this.running = false;
  }

  public update(deltaMs: number): void {
    if (!this.running || this.destroyed || deltaMs <= 0) {
      return;
    }

    for (let index = this.fish.length - 1; index >= 0; index -= 1) {
      const fish = this.fish[index];
      if (!fish) {
        continue;
      }

      fish.update(deltaMs);
      if (fish.shouldRecycle()) {
        this.removeFish(fish);
      }
    }

    if (this.fish.length >= this.maxFish) {
      // Do not bank spawn time while the playfield is full. Once an object is
      // removed, the configured delay starts from zero instead of refilling
      // the slot on the very next frame.
      this.elapsedSinceSpawnMs = 0;
      return;
    }

    this.elapsedSinceSpawnMs += deltaMs;
    if (this.elapsedSinceSpawnMs >= this.nextSpawnDelayMs) {
      this.spawnOne();
      this.elapsedSinceSpawnMs = 0;
      this.scheduleNextSpawn();
    }
  }

  public spawnOne(fishType?: string): Fish {
    if (this.destroyed) {
      throw new Error('Cannot spawn fish from a destroyed SpawnSystem.');
    }
    if (this.fish.length >= this.maxFish) {
      throw new RangeError('SpawnSystem has reached its maximum fish count.');
    }

    const definition = fishType
      ? this.definitions.find((candidate) => candidate.fishType === fishType)
      : this.pickWeightedDefinition();

    if (!definition) {
      throw new Error(`Unknown fish type: ${fishType ?? '(weighted selection)'}.`);
    }
    if (!this.canSpawnDefinition(definition)) {
      throw new RangeError(
        `Spawn cap reached for catchable: ${definition.fishType}.`,
      );
    }

    const direction: FishDirection = this.random() < 0.5 ? 1 : -1;
    const displayWidth = definition.displayWidth ?? 96;
    const displayHeight = definition.displayHeight ?? 56;
    const x =
      direction > 0
        ? this.waterBounds.left - displayWidth / 2
        : this.waterBounds.right + displayWidth / 2;
    const minY = this.waterBounds.top + displayHeight / 2;
    const maxY = this.waterBounds.bottom - displayHeight / 2;
    const y = Phaser.Math.Linear(minY, maxY, this.random());

    const spawnedFish = new Fish(this.scene, x, y, this.waterBounds, {
      fishType: definition.fishType,
      textureKey: definition.textureKey,
      displayName: definition.displayName,
      category: definition.category,
      rarity: definition.rarity,
      catchReaction: definition.catchReaction,
      value: definition.value,
      speed: definition.speed,
      reelResistance: definition.reelResistance,
      direction,
      displayWidth,
      displayHeight,
      catchRadius: definition.catchRadius,
      boundaryMode: this.boundaryMode,
      motion: definition.motion,
      bobAmplitude: definition.bobAmplitude,
      bobSpeed: definition.bobSpeed,
      flipWithDirection: definition.flipWithDirection,
    });
    spawnedFish.setDepth(6 + y / 1000);
    this.fish.push(spawnedFish);
    if (this.lastSpawnedType === definition.fishType) {
      this.consecutiveSameType += 1;
    } else {
      this.lastSpawnedType = definition.fishType;
      this.consecutiveSameType = 1;
    }
    this.emit(SPAWN_EVENTS.FISH_SPAWNED, spawnedFish);
    return spawnedFish;
  }

  /** Removes a caught or expired fish. Safe to call more than once. */
  public removeFish(fish: Fish, destroyFish = true): boolean {
    const index = this.fish.indexOf(fish);
    if (index === -1) {
      return false;
    }

    this.fish.splice(index, 1);
    this.emit(SPAWN_EVENTS.FISH_REMOVED, fish);
    if (destroyFish && fish.active) {
      fish.destroy();
    }
    return true;
  }

  public removeCatchable(catchable: Fish, destroyCatchable = true): boolean {
    return this.removeFish(catchable, destroyCatchable);
  }

  public getFish(): readonly Fish[] {
    return this.fish;
  }

  /** New neutral naming for fish, treasure and junk. */
  public getCatchables(): readonly Fish[] {
    return this.getFish();
  }

  public getCatchableFish(): Fish[] {
    return this.fish.filter((fish) => fish.active && !fish.isCaught());
  }

  public getLevelDefinition(): LevelDefinition | undefined {
    return this.levelDefinition;
  }

  public clear(): void {
    for (const fish of this.fish) {
      if (fish.active) {
        fish.destroy();
      }
    }
    this.fish.length = 0;
    this.elapsedSinceSpawnMs = 0;
    this.lastSpawnedType = undefined;
    this.consecutiveSameType = 0;
  }

  public destroy(): void {
    if (this.destroyed) {
      return;
    }

    this.destroyed = true;
    this.running = false;
    this.scene.events.off(
      Phaser.Scenes.Events.SHUTDOWN,
      this.handleSceneShutdown,
      this,
    );
    this.clear();
    this.removeAllListeners();
  }

  private pickWeightedDefinition(): CatchableDefinition {
    const eligible = this.definitions.filter((definition) =>
      this.canSpawnDefinition(definition),
    );
    const withoutImmediateRepeat =
      this.lastSpawnedType &&
      this.consecutiveSameType >= this.maxConsecutiveSameType
        ? eligible.filter(
            (definition) => definition.fishType !== this.lastSpawnedType,
          )
        : eligible;
    const candidates =
      withoutImmediateRepeat.length > 0 ? withoutImmediateRepeat : eligible;
    if (candidates.length === 0) {
      throw new RangeError('Spawn caps leave no eligible catchable definition.');
    }

    const totalWeight = candidates.reduce(
      (total, definition) => total + definition.weight,
      0,
    );
    let cursor = this.random() * totalWeight;

    for (const definition of candidates) {
      cursor -= definition.weight;
      if (cursor <= 0) {
        return definition;
      }
    }

    const fallback = candidates.at(-1);
    if (!fallback) {
      throw new Error('SpawnSystem requires at least one fish definition.');
    }
    return fallback;
  }

  private scheduleNextSpawn(): void {
    this.nextSpawnDelayMs = Phaser.Math.Linear(
      this.minSpawnDelayMs,
      this.maxSpawnDelayMs,
      this.random(),
    );
  }

  private positionInitialFish(fish: Fish): void {
    fish.x = Phaser.Math.Linear(
      this.waterBounds.left + 80,
      this.waterBounds.right - 80,
      this.random(),
    );
  }

  private canSpawnDefinition(definition: CatchableDefinition): boolean {
    const typeCap = this.maxAliveByType[definition.fishType];
    if (
      typeCap !== undefined &&
      this.fish.filter((fish) => fish.fishType === definition.fishType).length >=
        typeCap
    ) {
      return false;
    }

    const categoryCap = this.maxAliveByCategory[definition.category];
    return (
      categoryCap === undefined ||
      this.fish.filter((fish) => fish.category === definition.category).length <
        categoryCap
    );
  }

  private validateConfig(): void {
    if (this.definitions.length === 0) {
      throw new RangeError('SpawnSystem requires at least one fish definition.');
    }
    if (!Number.isInteger(this.maxFish) || this.maxFish <= 0) {
      throw new RangeError('SpawnSystem maxFish must be a positive integer.');
    }
    if (!Number.isInteger(this.initialFish) || this.initialFish < 0) {
      throw new RangeError('SpawnSystem initialFish must be a non-negative integer.');
    }
    if (this.initialRoster.length > this.initialFish) {
      throw new RangeError('SpawnSystem initial roster exceeds its initial fish count.');
    }
    if (
      !Number.isInteger(this.maxConsecutiveSameType) ||
      this.maxConsecutiveSameType <= 0
    ) {
      throw new RangeError('SpawnSystem consecutive type limit must be positive.');
    }
    if (
      this.minSpawnDelayMs <= 0 ||
      this.maxSpawnDelayMs < this.minSpawnDelayMs
    ) {
      throw new RangeError('SpawnSystem delay range is invalid.');
    }
    if (this.waterBounds.width <= 0 || this.waterBounds.height <= 0) {
      throw new RangeError('SpawnSystem water bounds must have a positive size.');
    }
    for (const definition of this.definitions) {
      const numericValues = [
        definition.weight,
        definition.speed,
        definition.value,
        definition.reelResistance,
        definition.displayWidth,
        definition.displayHeight,
        definition.catchRadius,
      ];
      if (
        numericValues.some((value) => !Number.isFinite(value)) ||
        definition.weight <= 0 ||
        definition.speed <= 0 ||
        definition.value < 0 ||
        definition.reelResistance <= 0 ||
        definition.displayWidth <= 0 ||
        definition.displayHeight <= 0 ||
        definition.catchRadius <= 0
      ) {
        throw new RangeError(
          `Invalid catchable definition: ${definition.fishType}.`,
        );
      }
    }

    for (const [fishType, cap] of Object.entries(this.maxAliveByType)) {
      if (
        !this.definitions.some((definition) => definition.fishType === fishType) ||
        !Number.isInteger(cap) ||
        cap <= 0
      ) {
        throw new RangeError(`Invalid alive cap for catchable: ${fishType}.`);
      }
    }
    for (const [category, cap] of Object.entries(this.maxAliveByCategory)) {
      if (!Number.isInteger(cap) || cap <= 0) {
        throw new RangeError(`Invalid alive cap for category: ${category}.`);
      }
    }

    const initialTypeCounts = new Map<string, number>();
    const initialCategoryCounts = new Map<string, number>();
    for (const fishType of this.initialRoster) {
      const definition = this.definitions.find(
        (candidate) => candidate.fishType === fishType,
      );
      if (!definition) {
        throw new RangeError(`Unknown initial roster catchable: ${fishType}.`);
      }
      initialTypeCounts.set(fishType, (initialTypeCounts.get(fishType) ?? 0) + 1);
      initialCategoryCounts.set(
        definition.category,
        (initialCategoryCounts.get(definition.category) ?? 0) + 1,
      );
    }
    for (const [fishType, count] of initialTypeCounts) {
      const cap = this.maxAliveByType[fishType];
      if (cap !== undefined && count > cap) {
        throw new RangeError(`Initial roster exceeds alive cap for ${fishType}.`);
      }
    }
    for (const [category, count] of initialCategoryCounts) {
      const cap = this.maxAliveByCategory[
        category as CatchableDefinition['category']
      ];
      if (cap !== undefined && count > cap) {
        throw new RangeError(`Initial roster exceeds alive cap for ${category}.`);
      }
    }
  }

  private handleSceneShutdown(): void {
    this.destroy();
  }

  private normalizeDefinition(
    definition: FishSpawnDefinition,
  ): CatchableDefinition {
    const displayWidth = definition.displayWidth ?? 96;
    const displayHeight = definition.displayHeight ?? 56;

    return {
      fishType: definition.fishType,
      displayName: definition.displayName ?? definition.fishType,
      textureKey: definition.textureKey,
      assetPath: definition.assetPath ?? '',
      category: definition.category ?? 'fish',
      rarity: definition.rarity ?? 'common',
      catchReaction: definition.catchReaction ?? 'normal',
      value: definition.value,
      speed: definition.speed,
      weight: definition.weight,
      reelResistance: definition.reelResistance ?? 1,
      displayWidth,
      displayHeight,
      catchRadius:
        definition.catchRadius ?? Math.min(displayWidth, displayHeight) * 0.42,
      motion: definition.motion ?? 'swim',
      bobAmplitude: definition.bobAmplitude,
      bobSpeed: definition.bobSpeed,
      flipWithDirection: definition.flipWithDirection,
    };
  }
}
