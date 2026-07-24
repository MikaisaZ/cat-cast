import Phaser from 'phaser';

import {
  type CatAction,
  type CatActionTextureSet,
  getCatActionTextures,
} from '../data/catActions';

type WorkingAction = Extract<CatAction, 'cast' | 'reel' | 'strain'>;
type ResultAction = Extract<CatAction, 'miss' | 'celebrate'>;

/**
 * Control-wheel socket character rig.
 *
 * V4 pose frames carry their own hand-control socket. The image origin moves
 * to that socket before every texture switch, so paws and the painted wheel
 * remain locked even when breeds have different seated proportions. A short
 * transmission arm connects this socket to the separate launcher pivot;
 * character motion is allowed around the control, never across it.
 */
export class Cat extends Phaser.GameObjects.Container {
  private readonly visualLayer: Phaser.GameObjects.Container;
  private readonly portrait: Phaser.GameObjects.Image;
  private readonly actionFx: Phaser.GameObjects.Graphics;
  private actionTextures: CatActionTextureSet;
  private currentAction: CatAction = 'ready';
  private idleTween?: Phaser.Tweens.Tween;
  private actionTween?: Phaser.Tweens.Tween;
  private reactionTween?: Phaser.Tweens.Tween;

  public constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    textureKey = 'cat-mikan-game-v1',
  ) {
    super(scene, x, y);

    scene.add.existing(this);
    this.setName('cat-player');
    this.setSize(230, 230);
    this.setDepth(20);

    this.actionTextures = getCatActionTextures('', textureKey);
    this.portrait = scene.add.image(0, 0, textureKey);
    this.actionFx = scene.add.graphics();
    this.visualLayer = scene.add.container(0, 0, [
      this.portrait,
      this.actionFx,
    ]);
    this.add(this.visualLayer);

    this.applyAppearance();
    this.startIdle();
  }

  public setAppearance(actionTextures: CatActionTextureSet): void {
    this.actionTextures = actionTextures;
    this.currentAction = 'ready';
    this.clearTweens();
    this.applyAppearance();
    this.startIdle();
  }

  public setCatTexture(textureKey: string): void {
    this.setAppearance(getCatActionTextures('', textureKey));
  }

  public usesEmbeddedControls(): boolean {
    return this.actionTextures.embeddedControls;
  }

  /** Neutral aiming pose. Contact poses only breathe around the hub socket. */
  public startIdle(): void {
    this.actionTween?.remove();
    this.actionTween = undefined;
    this.reactionTween?.remove();
    this.reactionTween = undefined;

    if (this.currentAction === 'ready' && this.idleTween?.isPlaying()) {
      return;
    }

    this.idleTween?.remove();
    this.resetVisualTransform();
    this.setActionTexture('ready');
    this.idleTween = this.scene.tweens.add(
      this.actionTextures.machineAligned
        ? {
            targets: this.visualLayer,
            scaleX: this.motionScale(1.002),
            scaleY: this.motionScale(1.004),
            duration: this.actionTextures.motion.idleDurationMs,
            ease: 'Sine.InOut',
            yoyo: true,
            repeat: -1,
          }
        : {
            targets: this.visualLayer,
            y: -4,
            scaleX: 1.006,
            scaleY: 1.018,
            angle: 0.28,
            duration: 900,
            ease: 'Sine.InOut',
            yoyo: true,
            repeat: -1,
          },
    );
  }

  public stopIdle(): void {
    this.idleTween?.remove();
    this.idleTween = undefined;
    this.resetVisualTransform();
  }

  /** Holds the authored force pose for the matching tool phase. */
  public setAction(action: WorkingAction): void {
    if (this.currentAction === action && this.actionTween?.isPlaying()) {
      return;
    }

    this.clearTweens();
    this.resetVisualTransform();
    this.setActionTexture(action);

    if (this.actionTextures.machineAligned) {
      const motion =
        action === 'strain'
          ? { scaleX: 0.994, scaleY: 1.008, angle: 0.55, duration: 125 }
          : action === 'reel'
            ? { scaleX: 1.004, scaleY: 0.998, angle: -0.24, duration: 235 }
            : { scaleX: 1.006, scaleY: 0.994, angle: 0.18, duration: 210 };
      this.actionTween = this.scene.tweens.add({
        targets: this.visualLayer,
        scaleX: this.motionScale(motion.scaleX),
        scaleY: this.motionScale(motion.scaleY),
        angle: motion.angle * this.actionTextures.motion.amplitude,
        duration: this.motionDuration(motion.duration),
        ease: 'Sine.InOut',
        yoyo: true,
        repeat: -1,
      });
      return;
    }

    const isStrain = action === 'strain';
    const isReeling = action === 'reel';
    this.actionTween = this.scene.tweens.add({
      targets: this.visualLayer,
      x: isStrain ? 9 : isReeling ? -12 : 12,
      y: isStrain ? 3 : isReeling ? 1 : -5,
      angle: isStrain ? 8 : isReeling ? -7 : 6,
      scaleX: isStrain ? 0.975 : isReeling ? 0.99 : 1.025,
      scaleY: isStrain ? 1.025 : isReeling ? 1.015 : 0.97,
      duration: isStrain ? 105 : isReeling ? 230 : 280,
      ease: 'Sine.InOut',
      yoyo: true,
      repeat: -1,
    });
  }

  /** Plays a compact result beat, then returns to the live aiming pose. */
  public playReaction(action: ResultAction): void {
    this.clearTweens();
    this.resetVisualTransform();
    this.setActionTexture(action);

    const aligned = this.actionTextures.machineAligned;
    this.reactionTween = this.scene.tweens.add(
      action === 'celebrate'
        ? {
            targets: this.visualLayer,
            scaleX: aligned ? this.motionScale(1.008) : 1.08,
            scaleY: aligned ? this.motionScale(1.012) : 0.94,
            angle: aligned
              ? 0.45 * this.actionTextures.motion.amplitude
              : 6,
            y: aligned ? 0 : -30,
            duration: aligned ? this.motionDuration(190) : 190,
            ease: 'Sine.InOut',
            yoyo: true,
            hold: 70,
            onComplete: () => this.completeReaction(action),
          }
        : {
            targets: this.visualLayer,
            scaleX: aligned ? this.motionScale(0.996) : 0.98,
            scaleY: aligned ? this.motionScale(1.006) : 1.02,
            angle: aligned
              ? -0.5 * this.actionTextures.motion.amplitude
              : -4,
            y: aligned ? 0 : 4,
            duration: aligned ? this.motionDuration(120) : 120,
            ease: 'Sine.InOut',
            yoyo: true,
            onComplete: () => this.completeReaction(action),
          },
    );
  }

  /** Small success beat for ordinary catches, without breaking paw contact. */
  public playSettle(): void {
    this.clearTweens();
    this.resetVisualTransform();
    this.setActionTexture('ready');
    this.reactionTween = this.scene.tweens.add({
      targets: this.visualLayer,
      scaleX: this.motionScale(1.003),
      scaleY: this.motionScale(0.997),
      angle: 0.2 * this.actionTextures.motion.amplitude,
      duration: this.motionDuration(55),
      ease: 'Sine.Out',
      yoyo: true,
      onComplete: () => this.completeReaction('ready'),
    });
  }

  public playHappy(): void {
    this.playReaction('celebrate');
  }

  public override destroy(fromScene?: boolean): void {
    this.clearTweens();
    super.destroy(fromScene);
  }

  private applyAppearance(): void {
    this.setActionTexture('ready');
  }

  private setActionTexture(action: CatAction): void {
    const pose = this.actionTextures.poses[action];
    this.currentAction = action;
    this.portrait
      .setTexture(pose.textureKey)
      .setOrigin(pose.pivotX, pose.pivotY)
      .setDisplaySize(
        this.actionTextures.displayWidth,
        this.actionTextures.displayHeight,
      );
    this.drawActionFx(action);
  }

  private drawActionFx(action: CatAction): void {
    this.actionFx.clear();

    if (action === 'cast') {
      this.actionFx
        .lineStyle(3, 0xffd77c, 0.82)
        .lineBetween(-43, -17, -30, -9)
        .lineBetween(43, -17, 30, -9);
      return;
    }

    if (action === 'reel') {
      this.actionFx
        .lineStyle(2.5, 0xb8fff2, 0.68)
        .beginPath()
        .arc(0, 0, 34, -0.72, 0.72)
        .strokePath();
      return;
    }

    if (action === 'strain') {
      this.actionFx
        .lineStyle(3, 0xffc15c, 0.88)
        .lineBetween(-48, -11, -38, -3)
        .lineBetween(48, -11, 38, -3);
      return;
    }

    if (action === 'miss') {
      this.actionFx
        .fillStyle(0xbff5ff, 0.88)
        .fillEllipse(-72, -83, 7, 13);
      return;
    }

    if (action === 'celebrate') {
      this.actionFx
        .fillStyle(0xffd760, 0.95)
        .fillCircle(-105, -116, 5)
        .fillCircle(105, -101, 4)
        .lineStyle(3, 0xfff1a6, 0.92)
        .lineBetween(-105, -128, -105, -104)
        .lineBetween(-117, -116, -93, -116)
        .lineBetween(105, -111, 105, -91)
        .lineBetween(95, -101, 115, -101);
    }
  }

  private clearTweens(): void {
    this.idleTween?.remove();
    this.idleTween = undefined;
    this.actionTween?.remove();
    this.actionTween = undefined;
    this.reactionTween?.remove();
    this.reactionTween = undefined;
  }

  private motionScale(target: number): number {
    return 1 + (target - 1) * this.actionTextures.motion.amplitude;
  }

  private motionDuration(baseDurationMs: number): number {
    return Math.round(baseDurationMs * this.actionTextures.motion.tempo);
  }

  /**
   * Result frames must not sit frozen until the scene input lock expires.
   * Returning to idle here gives every breed a natural recovery beat while
   * GameScene independently decides when the launcher accepts another cast.
   */
  private completeReaction(expectedAction: CatAction): void {
    if (this.currentAction !== expectedAction) {
      return;
    }

    this.reactionTween = undefined;
    this.startIdle();
  }

  private resetVisualTransform(): void {
    this.visualLayer.setPosition(0, 0).setScale(1).setAngle(0);
    this.actionFx.clear();
  }
}
