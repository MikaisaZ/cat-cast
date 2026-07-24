import { OPERATOR_PROFILE_DATA } from './operatorProfiles.generated';

export type CatAction =
  | 'ready'
  | 'cast'
  | 'reel'
  | 'strain'
  | 'miss'
  | 'celebrate';

export interface CatActionPose {
  readonly textureKey: string;
  readonly assetPath: string;
  /** Normalized control-hub position inside the source frame. */
  readonly pivotX: number;
  readonly pivotY: number;
}

export type CatActionPoseSet = Readonly<Record<CatAction, CatActionPose>>;

export interface CatMotionProfile {
  /** Multiplies motion around the fixed hub; never translates the socket. */
  readonly amplitude: number;
  /** Multiplies tween duration. Values below one feel quicker. */
  readonly tempo: number;
  readonly idleDurationMs: number;
}

export interface CatActionTextureSet {
  readonly poses: CatActionPoseSet;
  readonly displayWidth: number;
  readonly displayHeight: number;
  /** True when every frame is authored around the launcher's world pivot. */
  readonly machineAligned: boolean;
  /** The fixed yoke, control hub and paw overlap are painted into each pose. */
  readonly embeddedControls: boolean;
  readonly motion: CatMotionProfile;
}

export interface CatActionAsset {
  readonly key: string;
  readonly path: string;
}

interface GeneratedOperatorProfile {
  readonly displaySize: number;
  readonly embeddedControls: boolean;
  readonly poses: CatActionPoseSet;
}

export const CAT_ACTIONS: readonly CatAction[] = [
  'ready',
  'cast',
  'reel',
  'strain',
  'miss',
  'celebrate',
];

const GENERATED_PROFILES = OPERATOR_PROFILE_DATA as unknown as Readonly<
  Record<string, GeneratedOperatorProfile>
>;

const DEFAULT_MOTION: CatMotionProfile = {
  amplitude: 1,
  tempo: 1,
  idleDurationMs: 800,
};

const BREED_MOTION: Readonly<Record<string, CatMotionProfile>> = {
  abyssinian: { amplitude: 1.06, tempo: 0.86, idleDurationMs: 720 },
  'american-shorthair': {
    amplitude: 0.88,
    tempo: 1.06,
    idleDurationMs: 820,
  },
  'british-shorthair-blue': {
    amplitude: 0.74,
    tempo: 1.22,
    idleDurationMs: 880,
  },
  'british-shorthair-golden': {
    amplitude: 0.9,
    tempo: 1.08,
    idleDurationMs: 840,
  },
  lihua: { amplitude: 1.08, tempo: 0.9, idleDurationMs: 740 },
  ragdoll: { amplitude: 0.8, tempo: 1.18, idleDurationMs: 880 },
  siamese: { amplitude: 0.7, tempo: 1.26, idleDurationMs: 900 },
  'maine-coon': { amplitude: 1.14, tempo: 1.12, idleDurationMs: 850 },
  calico: { amplitude: 1.1, tempo: 0.92, idleDurationMs: 750 },
};

export const CAT_ACTION_ASSET_MANIFEST: readonly CatActionAsset[] =
  Object.values(GENERATED_PROFILES).flatMap((profile) =>
    CAT_ACTIONS.map((action) => ({
      key: profile.poses[action].textureKey,
      path: profile.poses[action].assetPath,
    })),
  );

function createFallbackProfile(textureKey: string): CatActionTextureSet {
  const pose: CatActionPose = {
    textureKey,
    assetPath: '',
    pivotX: 0.5,
    pivotY: 940 / 1024,
  };

  return {
    poses: {
      ready: pose,
      cast: pose,
      reel: pose,
      strain: pose,
      miss: pose,
      celebrate: pose,
    },
    displayWidth: 230,
    displayHeight: 230,
    machineAligned: false,
    embeddedControls: false,
    motion: DEFAULT_MOTION,
  };
}

export function getCatActionTextures(
  skinId: string,
  fallbackTextureKey: string,
): CatActionTextureSet {
  const profile = GENERATED_PROFILES[skinId];
  if (!profile) {
    return createFallbackProfile(fallbackTextureKey);
  }

  return {
    poses: profile.poses,
    displayWidth: profile.displaySize,
    displayHeight: profile.displaySize,
    machineAligned: true,
    embeddedControls: profile.embeddedControls,
    motion: BREED_MOTION[skinId.split(':')[0]] ?? DEFAULT_MOTION,
  };
}
