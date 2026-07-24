import {
  CAT_DEFINITIONS,
  CAT_SKIN_DEFINITIONS,
  DEFAULT_CAT_ID,
  getDefaultCatSkin,
  type CatSkinDefinition,
} from '../data/cats';

const STORAGE_KEY = 'catcast.player.v2';
const LEGACY_STORAGE_KEY = 'catcast.player.v1';
const STARTING_WALLET_COINS = 500;
const MAX_LOCAL_WALLET_COINS = 9_000_000_000;
const MAX_LOCAL_LEVEL = 9_999;

interface StoredProfileV2 {
  readonly version: 2;
  readonly walletCoins: number;
  readonly ownedBreedIds: readonly string[];
  readonly ownedSkinIds: readonly string[];
  readonly equippedBreedId: string;
  readonly equippedSkinByBreed: Readonly<Record<string, string>>;
  readonly unlockedLevel: number;
  readonly bestScores: Readonly<Record<string, number>>;
}

interface LegacyProfileV1 {
  readonly walletCoins?: unknown;
  readonly ownedCatIds?: unknown;
  readonly equippedCatId?: unknown;
  readonly unlockedLevel?: unknown;
  readonly bestScores?: unknown;
}

export interface PlayerSnapshot {
  readonly walletCoins: number;
  readonly ownedBreedIds: readonly string[];
  readonly ownedSkinIds: readonly string[];
  readonly equippedBreedId: string;
  readonly equippedSkinId: string;
  readonly equippedSkinByBreed: Readonly<Record<string, string>>;
  /** @deprecated 兼容旧场景接口，请使用 ownedBreedIds。 */
  readonly ownedCatIds: readonly string[];
  /** @deprecated 兼容旧场景接口，请使用 equippedBreedId。 */
  readonly equippedCatId: string;
  readonly unlockedLevel: number;
  readonly bestScores: Readonly<Record<string, number>>;
}

type PlayerStoreListener = (snapshot: PlayerSnapshot) => void;

const createDefaultProfile = (): StoredProfileV2 => {
  const defaultSkin = getDefaultCatSkin(DEFAULT_CAT_ID);

  return {
    version: 2,
    walletCoins: STARTING_WALLET_COINS,
    ownedBreedIds: [DEFAULT_CAT_ID],
    ownedSkinIds: [defaultSkin.id],
    equippedBreedId: DEFAULT_CAT_ID,
    equippedSkinByBreed: { [DEFAULT_CAT_ID]: defaultSkin.id },
    unlockedLevel: 1,
    bestScores: {},
  };
};

const readIntegerInRange = (
  value: unknown,
  fallback: number,
  minimum: number,
  maximum: number,
): number => {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return fallback;
  }

  return Math.min(maximum, Math.max(minimum, Math.floor(value)));
};

const readBestScores = (value: unknown): Readonly<Record<string, number>> => {
  const bestScores: Record<string, number> = {};

  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return bestScores;
  }

  Object.entries(value).forEach(([levelKey, score]) => {
    const level = Number(levelKey);
    if (
      Number.isInteger(level) &&
      level >= 1 &&
      level <= MAX_LOCAL_LEVEL &&
      typeof score === 'number' &&
      Number.isFinite(score) &&
      score >= 0
    ) {
      bestScores[String(level)] = Math.min(
        Number.MAX_SAFE_INTEGER,
        Math.floor(score),
      );
    }
  });

  return bestScores;
};

export class PlayerStore {
  private profile: StoredProfileV2;
  private readonly listeners = new Set<PlayerStoreListener>();

  public constructor() {
    this.profile = this.load();
  }

  public get snapshot(): PlayerSnapshot {
    const equippedSkinId =
      this.profile.equippedSkinByBreed[this.profile.equippedBreedId] ??
      getDefaultCatSkin(this.profile.equippedBreedId).id;

    return {
      walletCoins: this.profile.walletCoins,
      ownedBreedIds: [...this.profile.ownedBreedIds],
      ownedSkinIds: [...this.profile.ownedSkinIds],
      equippedBreedId: this.profile.equippedBreedId,
      equippedSkinId,
      equippedSkinByBreed: { ...this.profile.equippedSkinByBreed },
      ownedCatIds: [...this.profile.ownedBreedIds],
      equippedCatId: this.profile.equippedBreedId,
      unlockedLevel: this.profile.unlockedLevel,
      bestScores: { ...this.profile.bestScores },
    };
  }

  public subscribe(listener: PlayerStoreListener): () => void {
    this.listeners.add(listener);
    listener(this.snapshot);
    return () => this.listeners.delete(listener);
  }

  public ownsBreed(catId: string): boolean {
    return this.profile.ownedBreedIds.includes(catId);
  }

  /** @deprecated 兼容旧场景接口，请使用 ownsBreed。 */
  public ownsCat(catId: string): boolean {
    return this.ownsBreed(catId);
  }

  public ownsSkin(skinId: string): boolean {
    return this.profile.ownedSkinIds.includes(skinId);
  }

  public purchaseBreed(catId: string): boolean {
    const cat = CAT_DEFINITIONS.find((definition) => definition.id === catId);

    if (!cat || this.ownsBreed(catId) || this.profile.walletCoins < cat.price) {
      return false;
    }

    const defaultSkin = getDefaultCatSkin(catId);
    this.profile = {
      ...this.profile,
      walletCoins: this.profile.walletCoins - cat.price,
      ownedBreedIds: [...this.profile.ownedBreedIds, catId],
      ownedSkinIds: this.profile.ownedSkinIds.includes(defaultSkin.id)
        ? this.profile.ownedSkinIds
        : [...this.profile.ownedSkinIds, defaultSkin.id],
      equippedSkinByBreed: {
        ...this.profile.equippedSkinByBreed,
        [catId]: defaultSkin.id,
      },
    };
    this.commit();
    return true;
  }

  /** @deprecated 兼容旧场景接口，请使用 purchaseBreed。 */
  public purchaseCat(catId: string): boolean {
    return this.purchaseBreed(catId);
  }

  public equipBreed(catId: string): boolean {
    if (!this.ownsBreed(catId)) {
      return false;
    }

    this.profile = { ...this.profile, equippedBreedId: catId };
    this.commit();
    return true;
  }

  /** @deprecated 兼容旧场景接口，请使用 equipBreed。 */
  public equipCat(catId: string): boolean {
    return this.equipBreed(catId);
  }

  public purchaseSkin(skinId: string): boolean {
    const skin = CAT_SKIN_DEFINITIONS.find(
      (definition) => definition.id === skinId,
    );

    if (
      !skin ||
      !this.ownsBreed(skin.catId) ||
      this.ownsSkin(skinId) ||
      this.profile.walletCoins < skin.price
    ) {
      return false;
    }

    this.profile = {
      ...this.profile,
      walletCoins: this.profile.walletCoins - skin.price,
      ownedSkinIds: [...this.profile.ownedSkinIds, skinId],
    };
    this.commit();
    return true;
  }

  public equipSkin(skinId: string): boolean {
    const skin = CAT_SKIN_DEFINITIONS.find(
      (definition) => definition.id === skinId,
    );

    if (!skin || !this.ownsBreed(skin.catId) || !this.ownsSkin(skinId)) {
      return false;
    }

    this.profile = {
      ...this.profile,
      equippedBreedId: skin.catId,
      equippedSkinByBreed: {
        ...this.profile.equippedSkinByBreed,
        [skin.catId]: skin.id,
      },
    };
    this.commit();
    return true;
  }

  public getEquippedSkin(catId = this.profile.equippedBreedId): CatSkinDefinition {
    const skinId = this.profile.equippedSkinByBreed[catId];
    return (
      CAT_SKIN_DEFINITIONS.find(
        (definition) => definition.id === skinId && definition.catId === catId,
      ) ?? getDefaultCatSkin(catId)
    );
  }

  public bankRoundCoins(amount: number): void {
    if (!Number.isFinite(amount) || amount <= 0) {
      return;
    }

    const safeAmount = Math.max(0, Math.floor(amount));
    if (safeAmount === 0) {
      return;
    }

    this.profile = {
      ...this.profile,
      walletCoins: Math.min(
        MAX_LOCAL_WALLET_COINS,
        this.profile.walletCoins + safeAmount,
      ),
    };
    this.commit();
  }

  public recordLevelResult(level: number, score: number, passed: boolean): void {
    const levelKey = String(level);
    const previousBest = this.profile.bestScores[levelKey] ?? 0;

    this.profile = {
      ...this.profile,
      bestScores: {
        ...this.profile.bestScores,
        [levelKey]: Math.max(previousBest, Math.floor(score)),
      },
      unlockedLevel: passed
        ? Math.max(this.profile.unlockedLevel, level + 1)
        : this.profile.unlockedLevel,
    };
    this.commit();
  }

  public destroy(): void {
    this.listeners.clear();
  }

  private commit(): void {
    this.save();
    const snapshot = this.snapshot;
    this.listeners.forEach((listener) => listener(snapshot));
  }

  private load(): StoredProfileV2 {
    let currentRaw: string | null = null;
    try {
      currentRaw = window.localStorage.getItem(STORAGE_KEY);
    } catch {
      return createDefaultProfile();
    }

    if (currentRaw) {
      try {
        const normalised = this.normaliseV2(
          JSON.parse(currentRaw) as Partial<StoredProfileV2>,
        );
        this.profile = normalised;
        this.save();
        return normalised;
      } catch {
        // v2 数据损坏时继续尝试迁移仍可用的 v1 存档。
      }
    }

    try {
      const legacyRaw = window.localStorage.getItem(LEGACY_STORAGE_KEY);
      if (legacyRaw) {
        const migrated = this.migrateV1(JSON.parse(legacyRaw) as LegacyProfileV1);
        this.profile = migrated;
        this.save();
        return migrated;
      }
    } catch {
      // 无可迁移的旧存档时使用安全默认值。
    }

    return createDefaultProfile();
  }

  private normaliseV2(candidate: Partial<StoredProfileV2>): StoredProfileV2 {
    const validBreedIds = new Set(
      CAT_DEFINITIONS.map((definition) => definition.id),
    );
    const ownedBreedIds = this.readIdArray(
      candidate.ownedBreedIds,
      validBreedIds,
    );

    if (!ownedBreedIds.includes(DEFAULT_CAT_ID)) {
      ownedBreedIds.unshift(DEFAULT_CAT_ID);
    }

    const validSkinIds = new Set(
      CAT_SKIN_DEFINITIONS.map((definition) => definition.id),
    );
    const ownedSkinIds = this.readIdArray(candidate.ownedSkinIds, validSkinIds).filter(
      (skinId) => {
        const skin = CAT_SKIN_DEFINITIONS.find(
          (definition) => definition.id === skinId,
        );
        return Boolean(skin && ownedBreedIds.includes(skin.catId));
      },
    );

    // Included outfits are an entitlement of the breed, not a separate shop
    // purchase. This also migrates existing v2 profiles when a breed's base
    // outfit changes (Abyssinian classic -> the zzz forest-ranger design).
    ownedBreedIds.forEach((catId) => {
      const defaultSkinId = getDefaultCatSkin(catId).id;
      if (!ownedSkinIds.includes(defaultSkinId)) {
        ownedSkinIds.push(defaultSkinId);
      }
    });

    const equippedBreedId =
      typeof candidate.equippedBreedId === 'string' &&
      ownedBreedIds.includes(candidate.equippedBreedId)
        ? candidate.equippedBreedId
        : DEFAULT_CAT_ID;
    const equippedSkinByBreed: Record<string, string> = {};
    const candidateSkinMap =
      candidate.equippedSkinByBreed &&
      typeof candidate.equippedSkinByBreed === 'object' &&
      !Array.isArray(candidate.equippedSkinByBreed)
        ? candidate.equippedSkinByBreed
        : {};

    ownedBreedIds.forEach((catId) => {
      const skinId = candidateSkinMap[catId];
      const validEquippedSkin = CAT_SKIN_DEFINITIONS.some(
        (skin) =>
          skin.id === skinId &&
          skin.catId === catId &&
          ownedSkinIds.includes(skin.id),
      );
      // A removed legacy base outfit is replaced with the breed's current
      // included outfit; intentionally equipped paid outfits remain intact.
      equippedSkinByBreed[catId] = validEquippedSkin
        ? skinId
        : getDefaultCatSkin(catId).id;
    });

    return {
      version: 2,
      walletCoins: readIntegerInRange(
        candidate.walletCoins,
        STARTING_WALLET_COINS,
        0,
        MAX_LOCAL_WALLET_COINS,
      ),
      ownedBreedIds,
      ownedSkinIds,
      equippedBreedId,
      equippedSkinByBreed,
      unlockedLevel: readIntegerInRange(
        candidate.unlockedLevel,
        1,
        1,
        MAX_LOCAL_LEVEL,
      ),
      bestScores: readBestScores(candidate.bestScores),
    };
  }

  private migrateV1(candidate: LegacyProfileV1): StoredProfileV2 {
    const ownedCatIds = Array.isArray(candidate.ownedCatIds)
      ? candidate.ownedCatIds
      : [];
    const equippedCatId =
      typeof candidate.equippedCatId === 'string'
        ? candidate.equippedCatId
        : DEFAULT_CAT_ID;

    return this.normaliseV2({
      version: 2,
      walletCoins:
        typeof candidate.walletCoins === 'number'
          ? candidate.walletCoins
          : undefined,
      ownedBreedIds: ownedCatIds,
      ownedSkinIds: ownedCatIds
        .filter((catId): catId is string => typeof catId === 'string')
        .map((catId) => getDefaultCatSkin(catId).id),
      equippedBreedId: equippedCatId,
      equippedSkinByBreed: Object.fromEntries(
        ownedCatIds
          .filter((catId): catId is string => typeof catId === 'string')
          .map((catId) => [catId, getDefaultCatSkin(catId).id]),
      ),
      unlockedLevel:
        typeof candidate.unlockedLevel === 'number'
          ? candidate.unlockedLevel
          : undefined,
      bestScores: readBestScores(candidate.bestScores),
    });
  }

  private readIdArray(value: unknown, validIds: ReadonlySet<string>): string[] {
    return Array.isArray(value)
      ? [
          ...new Set(
            value.filter(
              (id): id is string =>
                typeof id === 'string' && validIds.has(id),
            ),
          ),
        ]
      : [];
  }

  private save(): void {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.profile));
    } catch {
      // 存储不可用或空间不足时，游戏仍保持当前会话可玩。
    }
  }
}
