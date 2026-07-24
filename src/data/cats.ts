export interface CatModifiers {
  readonly coinMultiplier?: number;
  readonly comboWindowMultiplier?: number;
  readonly goldenFishWeightMultiplier?: number;
  readonly luckyDoubleChance?: number;
  readonly netRadiusMultiplier?: number;
  readonly reelSpeedMultiplier?: number;
  readonly roundTimeBonusSeconds?: number;
  readonly swingSpeedMultiplier?: number;
}

export interface CatDefinition {
  readonly id: string;
  readonly displayName: string;
  readonly breed: string;
  readonly price: number;
  readonly assetKey: string;
  readonly assetPath: string;
  readonly accentColor: number;
  readonly abilityName: string;
  readonly abilityDescription: string;
  readonly modifiers: CatModifiers;
}

export type CatSkinRarity = 'standard' | 'rare' | 'epic';

/**
 * 服装是纯外观内容。捕鱼能力始终来自 CatDefinition，皮肤数据不得携带数值修正。
 */
export interface CatSkinDefinition {
  readonly id: string;
  readonly catId: string;
  readonly displayName: string;
  readonly description: string;
  readonly price: number;
  readonly assetKey: string;
  readonly assetPath: string;
  readonly accentColor: number;
  readonly rarity: CatSkinRarity;
  readonly isDefault?: boolean;
}

export const CAT_DEFINITIONS: readonly CatDefinition[] = [
  {
    id: 'mikan',
    displayName: '蜜柑',
    breed: '橘猫',
    price: 0,
    assetKey: 'cat-mikan-game-v1',
    assetPath: 'assets/v1/cats/mikan/cat-mikan-game-v1.webp',
    accentColor: 0xf39a3f,
    abilityName: '捕鱼队长',
    abilityDescription: '均衡可靠，适合熟悉操作',
    modifiers: {},
  },
  {
    id: 'abyssinian',
    displayName: '阿比',
    breed: '阿比西尼亚猫',
    price: 350,
    // `zzz.png` is the canonical Abyssinian design.  The breed card and the
    // included outfit deliberately share its relaxed portrait so players see
    // the supplied artwork before entering the wardrobe.
    assetKey: 'cat-abyssinian-forest-ranger-idle-v2',
    assetPath: 'assets/v2/cats/abyssinian/forest-ranger/idle.webp',
    accentColor: 0xc87843,
    abilityName: '敏捷收网',
    abilityDescription: '渔网回收速度 +25%',
    modifiers: { reelSpeedMultiplier: 1.25 },
  },
  {
    id: 'american-shorthair',
    displayName: '银浪',
    breed: '美国短毛猫',
    price: 500,
    assetKey: 'cat-american-shorthair-game-v1',
    assetPath:
      'assets/v1/cats/american-shorthair/cat-american-shorthair-game-v1.webp',
    accentColor: 0x80929c,
    abilityName: '稳住连击',
    abilityDescription: '连击保留时间 +60%',
    modifiers: { comboWindowMultiplier: 1.6 },
  },
  {
    id: 'british-shorthair-blue',
    displayName: '时芽',
    breed: '英短蓝猫',
    price: 650,
    assetKey: 'cat-british-shorthair-blue-game-v1',
    assetPath:
      'assets/v1/cats/british-shorthair-blue/cat-british-shorthair-blue-game-v1.webp',
    accentColor: 0x718ca5,
    abilityName: '从容开局',
    abilityDescription: '每关额外获得 10 秒',
    modifiers: { roundTimeBonusSeconds: 10 },
  },
  {
    id: 'british-shorthair-golden',
    displayName: '金栗',
    breed: '英短金渐层',
    price: 900,
    assetKey: 'cat-british-shorthair-golden-game-v1',
    assetPath:
      'assets/v1/cats/british-shorthair-golden/cat-british-shorthair-golden-game-v1.webp',
    accentColor: 0xe3ad45,
    abilityName: '金鳞祝福',
    abilityDescription: '所有捕鱼金币 ×1.5',
    modifiers: { coinMultiplier: 1.5 },
  },
  {
    id: 'lihua',
    displayName: '山纹',
    breed: '中华狸花猫',
    price: 750,
    assetKey: 'cat-lihua-game-v1',
    assetPath: 'assets/v1/cats/lihua/cat-lihua-game-v1.webp',
    accentColor: 0x826d4e,
    abilityName: '寻金直觉',
    abilityDescription: '金色鱼出现权重 ×1.8',
    modifiers: { goldenFishWeightMultiplier: 1.8 },
  },
  {
    id: 'ragdoll',
    displayName: '云团',
    breed: '布偶猫',
    price: 1_000,
    assetKey: 'cat-ragdoll-game-v1',
    assetPath: 'assets/v1/cats/ragdoll/cat-ragdoll-game-v1.webp',
    accentColor: 0x9daed1,
    abilityName: '软绵大网',
    abilityDescription: '渔网捕获范围 +25%',
    modifiers: { netRadiusMultiplier: 1.25 },
  },
  {
    id: 'siamese',
    displayName: '暹夜',
    breed: '暹罗猫',
    price: 1_100,
    assetKey: 'cat-siamese-game-v1',
    assetPath: 'assets/v1/cats/siamese/cat-siamese-game-v1.webp',
    accentColor: 0x6c7fa8,
    abilityName: '凝神瞄准',
    abilityDescription: '发射器摆动速度 -28%',
    modifiers: { swingSpeedMultiplier: 0.72 },
  },
  {
    id: 'maine-coon',
    displayName: '松塔',
    breed: '缅因猫',
    price: 1_400,
    assetKey: 'cat-maine-coon-game-v1',
    assetPath: 'assets/v1/cats/maine-coon/cat-maine-coon-game-v1.webp',
    accentColor: 0x8b765c,
    abilityName: '强力绞盘',
    abilityDescription: '收网 +35%，网口 +10%',
    modifiers: { reelSpeedMultiplier: 1.35, netRadiusMultiplier: 1.1 },
  },
  {
    id: 'calico',
    displayName: '花火',
    breed: '三花猫',
    price: 1_250,
    assetKey: 'cat-calico-game-v1',
    assetPath: 'assets/v1/cats/calico/cat-calico-game-v1.webp',
    accentColor: 0xd87555,
    abilityName: '三色好运',
    abilityDescription: '25% 概率使鱼金币翻倍',
    modifiers: { luckyDoubleChance: 0.25 },
  },
] as const;

export const DEFAULT_CAT_ID = 'mikan';

const makeDefaultSkin = (cat: CatDefinition): CatSkinDefinition =>
  cat.id === 'abyssinian'
    ? {
        id: 'abyssinian:forest-ranger',
        catId: cat.id,
        displayName: '林野猎手',
        description: '购买阿比品种即附带的基础造型，来自 zzz 角色设计稿',
        price: 0,
        assetKey: cat.assetKey,
        assetPath: cat.assetPath,
        accentColor: 0x397a62,
        rarity: 'standard',
        isDefault: true,
      }
    : {
        id: `${cat.id}:classic`,
        catId: cat.id,
        displayName: '原装造型',
        description: `保留${cat.displayName}最自然的品种特征`,
        price: 0,
        assetKey: cat.assetKey,
        assetPath: cat.assetPath,
        accentColor: cat.accentColor,
        rarity: 'standard',
        isDefault: true,
      };

export const CAT_SKIN_DEFINITIONS: readonly CatSkinDefinition[] = [
  ...CAT_DEFINITIONS.map(makeDefaultSkin),
  {
    id: 'abyssinian:river-scout',
    catId: 'abyssinian',
    displayName: '河岸侦察',
    description: '轻便捕鱼背心与河岸配色，适合长时间守候',
    price: 360,
    assetKey: 'cat-abyssinian-river-scout-idle-v2',
    assetPath: 'assets/v2/cats/abyssinian/river-scout/idle.webp',
    accentColor: 0x2d8b82,
    rarity: 'rare',
  },
  {
    id: 'abyssinian:coral-dream',
    catId: 'abyssinian',
    displayName: '珊瑚轻歌',
    description: '明快的珊瑚色装束，为河面增添轻盈活力',
    price: 520,
    assetKey: 'cat-abyssinian-coral-dream-idle-v2',
    assetPath: 'assets/v2/cats/abyssinian/coral-dream/idle.webp',
    accentColor: 0xde8068,
    rarity: 'rare',
  },
  {
    id: 'abyssinian:moonlight-tide',
    catId: 'abyssinian',
    displayName: '月潮礼服',
    description: '深海蓝与月光银交织的典藏礼服',
    price: 680,
    assetKey: 'cat-abyssinian-moonlight-tide-idle-v2',
    assetPath: 'assets/v2/cats/abyssinian/moonlight-tide/idle.webp',
    accentColor: 0x686fa1,
    rarity: 'epic',
  },
] as const;

export function getCatDefinition(id: string): CatDefinition {
  return (
    CAT_DEFINITIONS.find((definition) => definition.id === id) ??
    CAT_DEFINITIONS[0]
  );
}

export function getCatSkinDefinition(id: string): CatSkinDefinition | undefined {
  return CAT_SKIN_DEFINITIONS.find((definition) => definition.id === id);
}

export function getDefaultCatSkin(catId: string): CatSkinDefinition {
  return (
    CAT_SKIN_DEFINITIONS.find(
      (definition) => definition.catId === catId && definition.isDefault,
    ) ?? CAT_SKIN_DEFINITIONS[0]
  );
}

export function getCatSkins(catId: string): readonly CatSkinDefinition[] {
  return CAT_SKIN_DEFINITIONS.filter((definition) => definition.catId === catId);
}
