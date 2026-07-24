import Phaser from 'phaser';

export type FishDirection = -1 | 1;
export type FishBoundaryMode = 'bounce' | 'recycle';
export type CatchableCategory = 'fish' | 'treasure' | 'junk';
export type CatchableRarity =
  | 'common'
  | 'uncommon'
  | 'rare'
  | 'epic'
  | 'legendary';
export type CatchReaction = 'normal' | 'celebrate' | 'struggle';
export type CatchableMotion = 'swim' | 'drift';

export interface FishConfig {
  readonly fishType: string;
  readonly textureKey: string;
  readonly displayName?: string;
  readonly category?: CatchableCategory;
  readonly rarity?: CatchableRarity;
  readonly catchReaction?: CatchReaction;
  readonly value: number;
  readonly speed: number;
  /** 1 is a normal catch; values above 1 make the return trip slower. */
  readonly reelResistance?: number;
  readonly direction?: FishDirection;
  readonly displayWidth?: number;
  readonly displayHeight?: number;
  readonly catchRadius?: number;
  readonly boundaryMode?: FishBoundaryMode;
  readonly motion?: CatchableMotion;
  readonly bobAmplitude?: number;
  readonly bobSpeed?: number;
  readonly flipWithDirection?: boolean;
}

export interface FishCatchArea {
  readonly x: number;
  readonly y: number;
  readonly radius: number;
}

/**
 * A single water catchable with deterministic, frame-rate-independent movement.
 *
 * It deliberately has no physics body. FishingTool uses the exposed circular
 * catch area, which keeps collision behaviour identical across Canvas targets.
 */
export class Fish extends Phaser.GameObjects.Container {
  public readonly fishType: string;
  /** Alias used by new code while fishType remains for backwards compatibility. */
  public readonly catchableId: string;
  public readonly displayName: string;
  public readonly category: CatchableCategory;
  public readonly rarity: CatchableRarity;
  public readonly catchReaction: CatchReaction;
  public readonly value: number;
  public readonly speed: number;
  public readonly reelResistance: number;
  public readonly catchRadius: number;
  public readonly boundaryMode: FishBoundaryMode;

  private readonly sprite: Phaser.GameObjects.Image;
  private readonly waterBounds: Phaser.Geom.Rectangle;
  private readonly fishWidth: number;
  private readonly motion: CatchableMotion;
  private readonly bobAmplitude: number;
  private readonly bobSpeed: number;
  private readonly flipWithDirection: boolean;
  private direction: FishDirection;
  private swimPhase: number;
  private caught = false;
  private pendingRecycle = false;
  private depthBeforeCatch = 0;
  private xBeforeCatch = 0;
  private yBeforeCatch = 0;

  public constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    waterBounds: Phaser.Geom.Rectangle,
    config: FishConfig,
  ) {
    super(scene, x, y);

    if (
      !Number.isFinite(config.value) ||
      config.value < 0 ||
      !Number.isFinite(config.speed) ||
      config.speed <= 0 ||
      !Number.isFinite(config.reelResistance ?? 1) ||
      (config.reelResistance ?? 1) <= 0
    ) {
      throw new RangeError(
        'Catchable value must be non-negative; speed and reel resistance must be positive.',
      );
    }

    const displayWidth = config.displayWidth ?? 96;
    const displayHeight = config.displayHeight ?? 56;
    const catchRadius =
      config.catchRadius ?? Math.min(displayWidth, displayHeight) * 0.42;

    if (
      !Number.isFinite(displayWidth) ||
      displayWidth <= 0 ||
      !Number.isFinite(displayHeight) ||
      displayHeight <= 0 ||
      !Number.isFinite(catchRadius) ||
      catchRadius <= 0
    ) {
      throw new RangeError('Catchable dimensions and catch radius must be positive.');
    }

    this.fishType = config.fishType;
    this.catchableId = config.fishType;
    this.displayName = config.displayName ?? config.fishType;
    this.category = config.category ?? 'fish';
    this.rarity = config.rarity ?? 'common';
    this.catchReaction = config.catchReaction ?? 'normal';
    this.value = config.value;
    this.speed = config.speed;
    this.reelResistance = config.reelResistance ?? 1;
    this.catchRadius = catchRadius;
    this.boundaryMode = config.boundaryMode ?? 'bounce';
    this.motion = config.motion ?? 'swim';
    this.bobAmplitude = config.bobAmplitude ?? (this.motion === 'drift' ? 4 : 2.2);
    this.bobSpeed = config.bobSpeed ?? (this.motion === 'drift' ? 0.0021 : 0.0045);
    this.flipWithDirection = config.flipWithDirection ?? this.motion === 'swim';
    this.direction = config.direction ?? 1;
    this.waterBounds = Phaser.Geom.Rectangle.Clone(waterBounds);
    this.fishWidth = displayWidth;
    this.swimPhase = (x * 0.013 + y * 0.021) % (Math.PI * 2);

    scene.add.existing(this);
    this.setName(`catchable-${this.catchableId}`);
    this.setSize(displayWidth, displayHeight);

    this.sprite = scene.add
      .image(0, 0, config.textureKey)
      .setDisplaySize(displayWidth, displayHeight);
    this.add(this.sprite);
    this.applyDirectionVisual();
  }

  public update(deltaMs: number): void {
    if (!this.active || this.caught || this.pendingRecycle || deltaMs <= 0) {
      return;
    }

    this.x += this.direction * this.speed * (deltaMs / 1000);
    this.swimPhase += deltaMs * this.bobSpeed;
    this.sprite.y = Math.sin(this.swimPhase) * this.bobAmplitude;
    this.sprite.angle =
      Math.sin(this.swimPhase * 0.75) * (this.motion === 'drift' ? 2.6 : 1.1);

    if (this.boundaryMode === 'bounce') {
      this.updateBounceBoundary();
      return;
    }

    const outsideLeft = this.x < this.waterBounds.left - this.fishWidth / 2;
    const outsideRight = this.x > this.waterBounds.right + this.fishWidth / 2;
    this.pendingRecycle =
      (this.direction < 0 && outsideLeft) || (this.direction > 0 && outsideRight);
  }

  public setDirection(direction: FishDirection): this {
    this.direction = direction;
    this.applyDirectionVisual();
    return this;
  }

  public getDirection(): FishDirection {
    return this.direction;
  }

  public isCaught(): boolean {
    return this.caught;
  }

  public shouldRecycle(): boolean {
    return this.pendingRecycle;
  }

  /** Returns false when another net already owns this fish. */
  public markCaught(): boolean {
    if (this.caught || this.pendingRecycle || !this.active) {
      return false;
    }

    this.depthBeforeCatch = this.depth;
    this.xBeforeCatch = this.x;
    this.yBeforeCatch = this.y;
    this.caught = true;
    this.pendingRecycle = false;
    return true;
  }

  /** Used when a cast is cancelled before its result is committed. */
  public releaseCaught(): void {
    this.caught = false;
    this.setPosition(this.xBeforeCatch, this.yBeforeCatch);
    this.setDepth(this.depthBeforeCatch);
  }

  public setCaughtPosition(x: number, y: number): void {
    if (this.caught) {
      this.setPosition(x, y);
    }
  }

  public getCatchArea(): FishCatchArea {
    const worldPoint = this.getWorldTransformMatrix().transformPoint(0, 0);

    return {
      x: worldPoint.x,
      y: worldPoint.y,
      radius: this.catchRadius,
    };
  }

  private updateBounceBoundary(): void {
    const left = this.waterBounds.left + this.fishWidth / 2;
    const right = this.waterBounds.right - this.fishWidth / 2;

    if (this.x <= left) {
      this.x = left;
      this.setDirection(1);
    } else if (this.x >= right) {
      this.x = right;
      this.setDirection(-1);
    }
  }

  private applyDirectionVisual(): void {
    this.sprite.setFlipX(this.flipWithDirection && this.direction < 0);
  }
}
