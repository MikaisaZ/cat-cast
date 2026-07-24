import Phaser from 'phaser';

import {
  Fish,
  type CatchableCategory,
  type CatchableRarity,
  type CatchReaction,
} from './Fish';

export type FishingToolState =
  | 'swinging'
  | 'winding'
  | 'extending'
  | 'retracting'
  | 'resolving'
  | 'disabled';

export interface FishingToolResult {
  readonly success: boolean;
  readonly fish: Fish | null;
  readonly value: number;
  readonly category: CatchableCategory | null;
  readonly rarity: CatchableRarity | null;
  readonly reaction: CatchReaction;
  readonly reelResistance: number;
  readonly angleDegrees: number;
}

export interface FishingToolStatus {
  readonly state: FishingToolState;
  readonly angleDegrees: number;
  readonly length: number;
  readonly extensionProgress: number;
  readonly hasCatch: boolean;
  readonly reelResistance: number;
}

export interface FishingToolConfig {
  readonly minAngleDegrees?: number;
  readonly maxAngleDegrees?: number;
  readonly swingSpeedDegreesPerSecond?: number;
  readonly retractedLength?: number;
  readonly maxLength?: number;
  /** World-space playfield used to derive an angle-aware cast distance. */
  readonly travelBounds?: Phaser.Geom.Rectangle;
  /** Keeps the net ring inside travelBounds; defaults to netRadius. */
  readonly travelBoundaryPadding?: number;
  readonly extendSpeed?: number;
  readonly retractSpeed?: number;
  readonly windupDurationMs?: number;
  readonly celebrationValueThreshold?: number;
  readonly netRadius?: number;
  readonly launcherTextureKey?: string;
  readonly launcherBaseTextureKey?: string;
  readonly launcherBarrelTextureKey?: string;
  readonly launcherDisplayWidth?: number;
  readonly launcherDisplayHeight?: number;
  readonly launcherOriginY?: number;
  readonly launcherCropHeight?: number;
  /** Draws the solid launcher behind the operator while cable and net stay in front. */
  readonly launcherDepth?: number;
  readonly lineStart?: number;
  readonly listenToSceneInput?: boolean;
  readonly canCastFromPointer?: (pointer: Phaser.Input.Pointer) => boolean;
  readonly onStateChange?: (state: FishingToolState) => void;
  readonly onResult?: (result: FishingToolResult) => void;
}

export const FISHING_TOOL_EVENTS = {
  STATE_CHANGED: 'fishing-tool-state-changed',
  FISH_CAUGHT: 'fishing-tool-fish-caught',
  CATCHABLE_CAUGHT: 'fishing-tool-fish-caught',
  RESULT: 'fishing-tool-result',
} as const;

const DEFAULT_MIN_ANGLE = -55;
const DEFAULT_MAX_ANGLE = 55;
const RAY_EPSILON = 1e-6;

/**
 * Returns the distance from a launcher pivot to the far edge of an inset
 * world-space rectangle. Angle zero points down; positive angles point right.
 */
export const calculateCastLengthToBounds = (
  pivotX: number,
  pivotY: number,
  angleDegrees: number,
  bounds: Phaser.Geom.Rectangle,
  padding = 0,
): number => {
  const left = bounds.left + padding;
  const right = bounds.right - padding;
  const top = bounds.top + padding;
  const bottom = bounds.bottom - padding;
  if (left >= right || top >= bottom) {
    throw new RangeError('FishingTool travel bounds are too small for their padding.');
  }

  const angle = Phaser.Math.DegToRad(angleDegrees);
  const directionX = Math.sin(angle);
  const directionY = Math.cos(angle);
  let enterDistance = 0;
  let exitDistance = Number.POSITIVE_INFINITY;

  const intersectAxis = (
    origin: number,
    direction: number,
    minimum: number,
    maximum: number,
  ): boolean => {
    if (Math.abs(direction) <= RAY_EPSILON) {
      return origin >= minimum && origin <= maximum;
    }

    const first = (minimum - origin) / direction;
    const second = (maximum - origin) / direction;
    const near = Math.min(first, second);
    const far = Math.max(first, second);
    enterDistance = Math.max(enterDistance, near);
    exitDistance = Math.min(exitDistance, far);
    return enterDistance <= exitDistance;
  };

  const intersects =
    intersectAxis(pivotX, directionX, left, right) &&
    intersectAxis(pivotY, directionY, top, bottom) &&
    exitDistance > 0;
  if (!intersects) {
    throw new RangeError('FishingTool cast ray does not intersect its travel bounds.');
  }
  return exitDistance;
};

/**
 * A pivot-based net launcher. Angle zero points straight down into the water.
 * Call update() from Scene.update and pass the current fish collection.
 */
export class FishingTool extends Phaser.GameObjects.Container {
  private readonly minAngleDegrees: number;
  private readonly maxAngleDegrees: number;
  private readonly swingSpeedDegreesPerSecond: number;
  private readonly retractedLength: number;
  private readonly maxLength: number;
  private readonly travelBounds?: Phaser.Geom.Rectangle;
  private readonly travelBoundaryPadding: number;
  private readonly extendSpeed: number;
  private readonly retractSpeed: number;
  private readonly windupDurationMs: number;
  private readonly celebrationValueThreshold: number;
  private readonly netRadius: number;
  private readonly lineStart: number;
  private readonly canCastFromPointer?: (pointer: Phaser.Input.Pointer) => boolean;
  private readonly onStateChange?: (state: FishingToolState) => void;
  private readonly onResult?: (result: FishingToolResult) => void;
  private readonly launcherBaseLayer: Phaser.GameObjects.Container;
  private readonly launcherAimLayer: Phaser.GameObjects.Container;
  private readonly aimLayer: Phaser.GameObjects.Container;
  private readonly lineGraphic: Phaser.GameObjects.Graphics;
  private readonly netVisual: Phaser.GameObjects.Container;
  private readonly previousTip = new Phaser.Math.Vector2();
  private readonly currentTip = new Phaser.Math.Vector2();

  private toolState: FishingToolState = 'swinging';
  private angleDegrees: number;
  private lockedAngleDegrees = 0;
  private swingDirection: 1 | -1 = 1;
  private currentLength: number;
  private castLengthLimit: number;
  private stateElapsedMs = 0;
  private carriedFish?: Fish;
  private inputAttached = false;
  private launcherVisible = true;
  private controlGripVisible = true;

  public constructor(
    scene: Phaser.Scene,
    pivotX: number,
    pivotY: number,
    config: FishingToolConfig = {},
  ) {
    super(scene, pivotX, pivotY);

    this.minAngleDegrees = config.minAngleDegrees ?? DEFAULT_MIN_ANGLE;
    this.maxAngleDegrees = config.maxAngleDegrees ?? DEFAULT_MAX_ANGLE;
    this.swingSpeedDegreesPerSecond = config.swingSpeedDegreesPerSecond ?? 48;
    this.retractedLength = config.retractedLength ?? 54;
    this.maxLength = config.maxLength ?? 430;
    this.travelBounds = config.travelBounds
      ? Phaser.Geom.Rectangle.Clone(config.travelBounds)
      : undefined;
    this.extendSpeed = config.extendSpeed ?? 340;
    this.retractSpeed = config.retractSpeed ?? 420;
    this.windupDurationMs = config.windupDurationMs ?? 145;
    this.celebrationValueThreshold = config.celebrationValueThreshold ?? 80;
    this.netRadius = config.netRadius ?? 29;
    this.travelBoundaryPadding =
      config.travelBoundaryPadding ?? this.netRadius;
    this.lineStart = config.lineStart ?? 48;
    this.canCastFromPointer = config.canCastFromPointer;
    this.onStateChange = config.onStateChange;
    this.onResult = config.onResult;
    this.angleDegrees = this.minAngleDegrees;
    this.currentLength = this.retractedLength;
    this.castLengthLimit = this.maxLength;

    this.validateConfig();

    scene.add.existing(this);
    this.setName('fishing-tool');
    this.setDepth(24);

    const launcherDepth = config.launcherDepth ?? 19;
    this.launcherBaseLayer = scene.add
      .container(pivotX, pivotY)
      .setName('fishing-tool-fixed-grip')
      .setDepth(launcherDepth);
    const launcherBase = this.createLauncherBaseVisual(config);
    if (launcherBase) {
      this.launcherBaseLayer.add(launcherBase);
    }

    this.launcherAimLayer = scene.add
      .container(pivotX, pivotY)
      .setName('fishing-tool-barrel')
      .setDepth(launcherDepth);
    const launcherVisual = this.createLauncherVisual(config);
    this.launcherAimLayer.add(launcherVisual);

    this.aimLayer = scene.add.container();
    this.lineGraphic = scene.add.graphics();
    this.netVisual = this.createNetVisual();
    this.aimLayer.add([this.lineGraphic, this.netVisual]);
    this.add(this.aimLayer);

    this.updateRotation();
    this.updateVisuals();

    if (config.listenToSceneInput ?? true) {
      this.attachInput();
    }

    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, this.handleSceneShutdown, this);
  }

  /** Locks the current swing angle and lets the operator pull the trigger. */
  public cast(): boolean {
    if (this.toolState !== 'swinging') {
      return false;
    }

    this.lockedAngleDegrees = this.angleDegrees;
    this.castLengthLimit = this.resolveCastLengthLimit(
      this.lockedAngleDegrees,
    );
    this.transitionTo('winding');
    return true;
  }

  public update(deltaMs: number, fish: Iterable<Fish>): void {
    if (!this.active || deltaMs <= 0 || this.toolState === 'disabled') {
      return;
    }

    if (this.toolState === 'swinging') {
      this.updateSwing(deltaMs);
      return;
    }

    if (this.toolState === 'winding') {
      this.stateElapsedMs += deltaMs;
      if (this.stateElapsedMs >= this.windupDurationMs) {
        this.transitionTo('extending');
      }
      return;
    }

    if (this.toolState === 'extending') {
      this.updateExtension(deltaMs, fish);
      return;
    }

    if (this.toolState === 'retracting') {
      this.updateRetraction(deltaMs);
    }
  }

  public getStatus(): FishingToolStatus {
    const activeLimit =
      this.toolState === 'swinging'
        ? this.resolveCastLengthLimit(this.angleDegrees)
        : this.castLengthLimit;
    const travel = activeLimit - this.retractedLength;

    return {
      state: this.toolState,
      angleDegrees:
        this.toolState === 'swinging' ? this.angleDegrees : this.lockedAngleDegrees,
      length: this.currentLength,
      extensionProgress:
        travel <= 0
          ? 1
          : Phaser.Math.Clamp(
              (this.currentLength - this.retractedLength) / travel,
              0,
              1,
            ),
      hasCatch: this.carriedFish !== undefined,
      reelResistance: this.carriedFish?.reelResistance ?? 1,
    };
  }

  public isBusy(): boolean {
    return this.toolState !== 'swinging' && this.toolState !== 'disabled';
  }

  /**
   * Result callbacks deliberately leave the tool in `resolving`.  The scene
   * calls this only after the cat's miss/success/celebration pose has landed,
   * preventing a one-frame return to a disconnected idle stance.
   */
  public resumeAiming(): boolean {
    if (this.toolState !== 'resolving') {
      return false;
    }

    this.currentLength = this.retractedLength;
    this.angleDegrees = this.lockedAngleDegrees;
    this.transitionTo('swinging');
    this.updateRotation();
    this.updateVisuals();
    return true;
  }

  /** Keeps the parentless launcher art aligned when the active cat pose changes. */
  public setPivotPosition(x: number, y: number): this {
    this.setPosition(x, y);
    this.launcherBaseLayer.setPosition(x, y);
    this.launcherAimLayer.setPosition(x, y);
    return this;
  }

  /**
   * The supplied Abyssinian action frames already contain a short two-paw
   * control lever. Hiding the generic T-grip lets that authored lever meet the
   * winch pivot instead of drawing two incompatible handles on top of it.
   */
  public setControlGripVisible(visible: boolean): this {
    this.controlGripVisible = visible;
    this.applyLauncherVisibility();
    return this;
  }

  /** Temporarily clears the solid device while a full-body reaction is shown. */
  public setLauncherVisible(visible: boolean): this {
    this.launcherVisible = visible;
    this.applyLauncherVisibility();
    return this;
  }

  /**
   * Enables or disables casting. Disabling releases an in-flight fish and
   * returns it so the caller can decide whether to keep or remove it.
   */
  public setEnabled(enabled: boolean): Fish | null {
    if (enabled) {
      if (this.toolState === 'disabled') {
        this.currentLength = this.retractedLength;
        this.transitionTo('swinging');
        this.updateVisuals();
      }
      return null;
    }

    const releasedFish = this.carriedFish ?? null;
    releasedFish?.releaseCaught();
    this.carriedFish = undefined;
    this.currentLength = this.retractedLength;
    this.scene.tweens.killTweensOf(this.launcherAimLayer);
    this.launcherAimLayer.setScale(1);
    this.transitionTo('disabled');
    this.updateVisuals();
    return releasedFish;
  }

  public override destroy(fromScene?: boolean): void {
    if (!this.scene) {
      return;
    }

    this.detachInput();
    this.scene.events.off(
      Phaser.Scenes.Events.SHUTDOWN,
      this.handleSceneShutdown,
      this,
    );
    this.carriedFish?.releaseCaught();
    this.carriedFish = undefined;
    this.scene.tweens.killTweensOf(this.launcherAimLayer);
    this.launcherBaseLayer.destroy(true);
    this.launcherAimLayer.destroy(true);
    super.destroy(fromScene);
  }

  private updateSwing(deltaMs: number): void {
    this.angleDegrees +=
      this.swingDirection * this.swingSpeedDegreesPerSecond * (deltaMs / 1000);

    while (
      this.angleDegrees < this.minAngleDegrees ||
      this.angleDegrees > this.maxAngleDegrees
    ) {
      if (this.angleDegrees > this.maxAngleDegrees) {
        this.angleDegrees =
          this.maxAngleDegrees - (this.angleDegrees - this.maxAngleDegrees);
        this.swingDirection = -1;
      } else if (this.angleDegrees < this.minAngleDegrees) {
        this.angleDegrees =
          this.minAngleDegrees + (this.minAngleDegrees - this.angleDegrees);
        this.swingDirection = 1;
      }
    }

    this.updateRotation();
  }

  private updateExtension(deltaMs: number, fish: Iterable<Fish>): void {
    this.getTipPosition(this.previousTip);
    this.currentLength = Math.min(
      this.castLengthLimit,
      this.currentLength + this.extendSpeed * (deltaMs / 1000),
    );
    this.updateVisuals();
    this.getTipPosition(this.currentTip);

    const caughtFish = this.findFirstCollision(
      fish,
      this.previousTip,
      this.currentTip,
    );

    if (caughtFish?.markCaught()) {
      this.carriedFish = caughtFish;
      caughtFish.setCaughtPosition(this.currentTip.x, this.currentTip.y);
      caughtFish.setDepth(this.depth + 1);
      this.transitionTo('retracting');
      this.emit(FISHING_TOOL_EVENTS.FISH_CAUGHT, caughtFish);
      return;
    }

    if (this.currentLength >= this.castLengthLimit) {
      this.transitionTo('retracting');
    }
  }

  private updateRetraction(deltaMs: number): void {
    const reelResistance = this.carriedFish?.reelResistance ?? 1;
    const effectiveRetractSpeed = this.retractSpeed / reelResistance;
    this.currentLength = Math.max(
      this.retractedLength,
      this.currentLength - effectiveRetractSpeed * (deltaMs / 1000),
    );
    this.updateVisuals();

    if (this.carriedFish) {
      this.getTipPosition(this.currentTip);
      this.carriedFish.setCaughtPosition(this.currentTip.x, this.currentTip.y);
    }

    if (this.currentLength <= this.retractedLength) {
      this.finishCast();
    }
  }

  private finishCast(): void {
    const fish = this.carriedFish ?? null;
    const reaction: CatchReaction =
      fish === null
        ? 'normal'
        : fish.catchReaction !== 'normal'
          ? fish.catchReaction
          : fish.value >= this.celebrationValueThreshold
            ? 'celebrate'
            : 'normal';
    const result: FishingToolResult = {
      success: fish !== null,
      fish,
      value: fish?.value ?? 0,
      category: fish?.category ?? null,
      rarity: fish?.rarity ?? null,
      reaction,
      reelResistance: fish?.reelResistance ?? 1,
      angleDegrees: this.lockedAngleDegrees,
    };

    this.carriedFish = undefined;
    this.angleDegrees = this.lockedAngleDegrees;
    this.transitionTo('resolving');
    this.emit(FISHING_TOOL_EVENTS.RESULT, result);
    this.onResult?.(result);
  }

  private findFirstCollision(
    fish: Iterable<Fish>,
    segmentStart: Phaser.Math.Vector2,
    segmentEnd: Phaser.Math.Vector2,
  ): Fish | undefined {
    let firstFish: Fish | undefined;
    let firstProjection = Number.POSITIVE_INFINITY;

    for (const candidate of fish) {
      if (!candidate.active || !candidate.visible || candidate.isCaught()) {
        continue;
      }

      const area = candidate.getCatchArea();
      const projection = this.segmentProjection(
        area.x,
        area.y,
        segmentStart,
        segmentEnd,
      );
      const closestX = Phaser.Math.Linear(segmentStart.x, segmentEnd.x, projection);
      const closestY = Phaser.Math.Linear(segmentStart.y, segmentEnd.y, projection);
      const combinedRadius = this.netRadius + area.radius;
      const distanceSquared = Phaser.Math.Distance.Squared(
        area.x,
        area.y,
        closestX,
        closestY,
      );

      if (distanceSquared <= combinedRadius * combinedRadius && projection < firstProjection) {
        firstFish = candidate;
        firstProjection = projection;
      }
    }

    return firstFish;
  }

  private segmentProjection(
    pointX: number,
    pointY: number,
    start: Phaser.Math.Vector2,
    end: Phaser.Math.Vector2,
  ): number {
    const deltaX = end.x - start.x;
    const deltaY = end.y - start.y;
    const lengthSquared = deltaX * deltaX + deltaY * deltaY;

    if (lengthSquared === 0) {
      return 0;
    }

    return Phaser.Math.Clamp(
      ((pointX - start.x) * deltaX + (pointY - start.y) * deltaY) /
        lengthSquared,
      0,
      1,
    );
  }

  private getTipPosition(output: Phaser.Math.Vector2): Phaser.Math.Vector2 {
    this.aimLayer
      .getWorldTransformMatrix()
      .transformPoint(0, this.currentLength, output);
    return output;
  }

  private resolveCastLengthLimit(angleDegrees: number): number {
    if (!this.travelBounds) {
      return this.maxLength;
    }

    const boundaryDistance = calculateCastLengthToBounds(
      this.x,
      this.y,
      angleDegrees,
      this.travelBounds,
      this.travelBoundaryPadding,
    );
    return Phaser.Math.Clamp(
      boundaryDistance,
      this.retractedLength + 1,
      this.maxLength,
    );
  }

  private updateRotation(): void {
    const rotation = Phaser.Math.DegToRad(-this.angleDegrees);
    this.aimLayer.setRotation(rotation);
    this.launcherAimLayer.setRotation(rotation);
  }

  private applyLauncherVisibility(): void {
    this.launcherBaseLayer.setVisible(
      this.launcherVisible && this.controlGripVisible,
    );
    this.launcherAimLayer.setVisible(this.launcherVisible);
  }

  private updateVisuals(): void {
    this.lineGraphic
      .clear()
      .lineStyle(7, 0x173f3d, 0.3)
      .beginPath()
      .moveTo(0, this.lineStart)
      .lineTo(0, this.currentLength)
      .strokePath()
      .lineStyle(3, 0xe9cf9e, 0.98)
      .beginPath()
      .moveTo(0, this.lineStart)
      .lineTo(0, this.currentLength)
      .strokePath();
    this.netVisual
      .setPosition(0, this.currentLength)
      .setVisible(this.currentLength > this.retractedLength + 4);
  }

  private createLauncherVisual(
    config: FishingToolConfig,
  ): Phaser.GameObjects.GameObject {
    const launcherTextureKey =
      config.launcherBarrelTextureKey ?? config.launcherTextureKey;
    if (
      launcherTextureKey &&
      this.scene.textures.exists(launcherTextureKey)
    ) {
      const image = this.scene.add
        .image(0, 0, launcherTextureKey)
        .setOrigin(0.5, config.launcherOriginY ?? 0.18)
        .setDisplaySize(
          config.launcherDisplayWidth ?? 112,
          config.launcherDisplayHeight ?? 112,
        );

      if (config.launcherCropHeight !== undefined) {
        image.setCrop(
          0,
          0,
          image.width,
          Phaser.Math.Clamp(config.launcherCropHeight, 1, image.height),
        );
      }

      return image;
    }

    return this.scene.add
      .graphics()
      .fillStyle(0x5b9e95)
      .fillRoundedRect(-10, -15, 20, 61, 8)
      .lineStyle(4, 0x51463d)
      .strokeRoundedRect(-10, -15, 20, 61, 8)
      .fillStyle(0xe3bd7f)
      .fillCircle(0, -12, 8);
  }

  private createLauncherBaseVisual(
    config: FishingToolConfig,
  ): Phaser.GameObjects.Image | undefined {
    if (
      !config.launcherBaseTextureKey ||
      !this.scene.textures.exists(config.launcherBaseTextureKey)
    ) {
      return undefined;
    }

    return this.scene.add
      .image(0, 0, config.launcherBaseTextureKey)
      .setOrigin(0.5, config.launcherOriginY ?? 0.18)
      .setDisplaySize(
        config.launcherDisplayWidth ?? 112,
        config.launcherDisplayHeight ?? 112,
      );
  }

  private createNetVisual(): Phaser.GameObjects.Container {
    const net = this.scene.add.container();
    const graphic = this.scene.add.graphics();
    const radius = this.netRadius;
    graphic
      .fillStyle(0x153c3b, 0.13)
      .fillCircle(2, 3, radius + 3)
      .lineStyle(7, 0x493c32, 0.98)
      .strokeCircle(0, 0, radius)
      .lineStyle(4, 0xb8793e, 1)
      .strokeCircle(0, 0, radius)
      .lineStyle(2, 0xf1c277, 0.92)
      .strokeCircle(0, 0, radius - 4)
      .lineStyle(1.7, 0xe8e2bd, 0.88)
      .lineBetween(-radius * 0.72, -radius * 0.42, radius * 0.72, radius * 0.42)
      .lineBetween(-radius * 0.72, 0, radius * 0.72, radius * 0.62)
      .lineBetween(-radius * 0.58, -radius * 0.68, radius * 0.72, 0)
      .lineBetween(radius * 0.72, -radius * 0.42, -radius * 0.72, radius * 0.42)
      .lineBetween(radius * 0.72, 0, -radius * 0.72, radius * 0.62)
      .lineBetween(radius * 0.58, -radius * 0.68, -radius * 0.72, 0)
      .fillStyle(0xf3d9a3, 1)
      .fillCircle(0, 0, 2.5)
      .fillCircle(-radius * 0.34, -radius * 0.2, 2)
      .fillCircle(radius * 0.34, -radius * 0.2, 2)
      .fillCircle(-radius * 0.34, radius * 0.2, 2)
      .fillCircle(radius * 0.34, radius * 0.2, 2);
    net.add(graphic);
    return net;
  }

  private transitionTo(state: FishingToolState): void {
    if (this.toolState === state) {
      return;
    }

    this.toolState = state;
    this.stateElapsedMs = 0;
    if (state === 'extending') {
      this.scene.tweens.killTweensOf(this.launcherAimLayer);
      this.launcherAimLayer.setScale(1);
      this.scene.tweens.add({
        targets: this.launcherAimLayer,
        scaleX: 1.025,
        scaleY: 0.965,
        duration: 75,
        ease: 'Cubic.Out',
        yoyo: true,
      });
    }
    this.emit(FISHING_TOOL_EVENTS.STATE_CHANGED, state);
    this.onStateChange?.(state);
  }

  private validateConfig(): void {
    if (
      !Number.isFinite(this.minAngleDegrees) ||
      !Number.isFinite(this.maxAngleDegrees) ||
      this.minAngleDegrees >= this.maxAngleDegrees
    ) {
      throw new RangeError('FishingTool minimum angle must be smaller than its maximum angle.');
    }
    if (
      !Number.isFinite(this.swingSpeedDegreesPerSecond) ||
      !Number.isFinite(this.extendSpeed) ||
      !Number.isFinite(this.retractSpeed) ||
      !Number.isFinite(this.windupDurationMs) ||
      !Number.isFinite(this.celebrationValueThreshold) ||
      this.swingSpeedDegreesPerSecond <= 0 ||
      this.extendSpeed <= 0 ||
      this.retractSpeed <= 0 ||
      this.windupDurationMs < 0 ||
      this.celebrationValueThreshold < 0
    ) {
      throw new RangeError('FishingTool movement speeds must be positive.');
    }
    if (
      this.retractedLength < 0 ||
      this.maxLength <= this.retractedLength ||
      this.netRadius <= 0 ||
      !Number.isFinite(this.travelBoundaryPadding) ||
      this.travelBoundaryPadding < 0
    ) {
      throw new RangeError('FishingTool lengths and net radius are invalid.');
    }
    if (this.travelBounds) {
      for (const angle of [
        this.minAngleDegrees,
        0,
        this.maxAngleDegrees,
      ]) {
        calculateCastLengthToBounds(
          this.x,
          this.y,
          angle,
          this.travelBounds,
          this.travelBoundaryPadding,
        );
      }
    }
  }

  private attachInput(): void {
    if (this.inputAttached) {
      return;
    }
    this.scene.input.on('pointerdown', this.handlePointerDown, this);
    this.inputAttached = true;
  }

  private detachInput(): void {
    if (!this.inputAttached || !this.scene) {
      return;
    }
    this.scene.input.off('pointerdown', this.handlePointerDown, this);
    this.inputAttached = false;
  }

  private handlePointerDown(pointer: Phaser.Input.Pointer): void {
    if (this.canCastFromPointer?.(pointer) === false) {
      return;
    }
    this.cast();
  }

  private handleSceneShutdown(): void {
    this.detachInput();
  }
}
