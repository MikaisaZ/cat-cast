import type {
  CatchableCategory,
  CatchableMotion,
  CatchableRarity,
  CatchReaction,
} from '../entities/Fish';

/**
 * Static data shared by loading, spawning, scoring feedback and the collection UI.
 * `fishType` is retained as the identifier so the existing GameScene API can migrate
 * without a breaking rename.
 */
export interface CatchableDefinition {
  readonly fishType: string;
  readonly displayName: string;
  readonly textureKey: string;
  readonly assetPath: string;
  readonly category: CatchableCategory;
  readonly rarity: CatchableRarity;
  readonly catchReaction: CatchReaction;
  readonly value: number;
  readonly speed: number;
  readonly weight: number;
  readonly reelResistance: number;
  readonly displayWidth: number;
  readonly displayHeight: number;
  readonly catchRadius: number;
  readonly motion: CatchableMotion;
  readonly bobAmplitude?: number;
  readonly bobSpeed?: number;
  readonly flipWithDirection?: boolean;
}

/**
 * Speeds are intentionally restrained for a relaxed timing game. Faster catches
 * remain visually distinct without crossing the 1280-wide playfield in seconds.
 */
export const CATCHABLE_DEFINITIONS: readonly CatchableDefinition[] = [
  {
    fishType: 'blue',
    displayName: '蓝鳍鱼',
    textureKey: 'fish-blue',
    assetPath: 'assets/v1/fish/blue-fish/fish-blue-fish-game-v1.webp',
    category: 'fish',
    rarity: 'common',
    catchReaction: 'normal',
    value: 10,
    speed: 42,
    weight: 42,
    reelResistance: 1,
    displayWidth: 100,
    displayHeight: 58,
    catchRadius: 28,
    motion: 'swim',
  },
  {
    fishType: 'koi',
    displayName: '锦鲤',
    textureKey: 'fish-koi',
    assetPath: 'assets/v2/catchables/koi/koi-game-v2.webp',
    category: 'fish',
    rarity: 'uncommon',
    catchReaction: 'normal',
    value: 18,
    speed: 46,
    weight: 18,
    reelResistance: 1.08,
    displayWidth: 112,
    displayHeight: 60,
    catchRadius: 29,
    motion: 'swim',
  },
  {
    fishType: 'puffer',
    displayName: '河豚',
    textureKey: 'fish-puffer',
    assetPath: 'assets/v2/catchables/puffer/puffer-game-v2.webp',
    category: 'fish',
    rarity: 'uncommon',
    catchReaction: 'normal',
    value: 24,
    speed: 31,
    weight: 12,
    reelResistance: 1.25,
    displayWidth: 82,
    displayHeight: 70,
    catchRadius: 30,
    motion: 'swim',
    bobAmplitude: 3,
  },
  {
    fishType: 'catfish',
    displayName: '鲶鱼',
    textureKey: 'fish-catfish',
    assetPath: 'assets/v2/catchables/catfish/catfish-game-v2.webp',
    category: 'fish',
    rarity: 'rare',
    catchReaction: 'normal',
    value: 38,
    speed: 35,
    weight: 9,
    reelResistance: 1.55,
    displayWidth: 126,
    displayHeight: 62,
    catchRadius: 31,
    motion: 'swim',
  },
  {
    fishType: 'fast',
    displayName: '赤箭鱼',
    textureKey: 'fish-fast',
    assetPath: 'assets/v1/fish/fast-fish/fish-fast-fish-game-v1.webp',
    category: 'fish',
    rarity: 'rare',
    catchReaction: 'normal',
    value: 30,
    speed: 76,
    weight: 11,
    reelResistance: 1.12,
    displayWidth: 112,
    displayHeight: 54,
    catchRadius: 27,
    motion: 'swim',
  },
  {
    fishType: 'golden',
    displayName: '黄金鱼',
    textureKey: 'fish-golden',
    assetPath: 'assets/v1/fish/golden-fish/fish-golden-fish-game-v1.webp',
    category: 'fish',
    rarity: 'legendary',
    catchReaction: 'celebrate',
    value: 100,
    speed: 28,
    weight: 5,
    reelResistance: 1.4,
    displayWidth: 116,
    displayHeight: 64,
    catchRadius: 31,
    motion: 'swim',
  },
  {
    fishType: 'message-bottle',
    displayName: '漂流瓶',
    textureKey: 'treasure-message-bottle',
    assetPath:
      'assets/v2/catchables/message-bottle/message-bottle-game-v2.webp',
    category: 'treasure',
    rarity: 'rare',
    catchReaction: 'normal',
    value: 45,
    speed: 21,
    weight: 6,
    reelResistance: 1.35,
    displayWidth: 76,
    displayHeight: 78,
    catchRadius: 27,
    motion: 'drift',
    bobAmplitude: 5,
    flipWithDirection: false,
  },
  {
    fishType: 'treasure-chest',
    displayName: '沉水宝箱',
    textureKey: 'treasure-chest',
    assetPath:
      'assets/v2/catchables/treasure-chest/treasure-chest-game-v2.webp',
    category: 'treasure',
    rarity: 'legendary',
    catchReaction: 'celebrate',
    value: 180,
    speed: 14,
    weight: 2,
    reelResistance: 2.35,
    displayWidth: 92,
    displayHeight: 76,
    catchRadius: 34,
    motion: 'drift',
    bobAmplitude: 2,
    bobSpeed: 0.0015,
    flipWithDirection: false,
  },
  {
    fishType: 'seaweed',
    displayName: '缠绕海草',
    textureKey: 'junk-seaweed',
    assetPath: 'assets/v2/catchables/seaweed/seaweed-game-v2.webp',
    category: 'junk',
    rarity: 'common',
    catchReaction: 'struggle',
    value: 3,
    speed: 17,
    weight: 12,
    reelResistance: 3.1,
    displayWidth: 84,
    displayHeight: 88,
    catchRadius: 33,
    motion: 'drift',
    bobAmplitude: 2.5,
    bobSpeed: 0.0017,
    flipWithDirection: false,
  },
  {
    fishType: 'old-boot',
    displayName: '旧雨靴',
    textureKey: 'junk-old-boot',
    assetPath: 'assets/v2/catchables/old-boot/old-boot-game-v2.webp',
    category: 'junk',
    rarity: 'common',
    catchReaction: 'struggle',
    value: 5,
    speed: 19,
    weight: 7,
    reelResistance: 2.45,
    displayWidth: 72,
    displayHeight: 76,
    catchRadius: 29,
    motion: 'drift',
    bobAmplitude: 3,
    flipWithDirection: false,
  },
] as const;

export const getCatchableDefinition = (
  fishType: string,
): CatchableDefinition => {
  const definition = CATCHABLE_DEFINITIONS.find(
    (candidate) => candidate.fishType === fishType,
  );

  if (!definition) {
    throw new Error(`Unknown catchable definition: ${fishType}.`);
  }

  return definition;
};

export const getCatchableAssetManifest = (): ReadonlyArray<
  Pick<CatchableDefinition, 'textureKey' | 'assetPath'>
> =>
  CATCHABLE_DEFINITIONS.map(({ textureKey, assetPath }) => ({
    textureKey,
    assetPath,
  }));
