import Phaser from 'phaser';

import {
  configureDesignCamera,
  pointerToDesignPoint,
  sharpenText,
} from '../config/display';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/game';
import {
  CAT_ACTION_ASSET_MANIFEST,
  getCatActionTextures,
} from '../data/catActions';
import {
  CAT_DEFINITIONS,
  CAT_SKIN_DEFINITIONS,
  getCatDefinition,
  type CatDefinition,
  type CatSkinDefinition,
} from '../data/cats';
import { getCatchableAssetManifest } from '../data/catchables';
import { getLevelDefinition } from '../data/levels';
import { Cat } from '../entities/Cat';
import { Fish } from '../entities/Fish';
import {
  FISHING_TOOL_EVENTS,
  FishingTool,
  type FishingToolResult,
  type FishingToolState,
} from '../entities/FishingTool';
import { LevelSystem, LEVEL_EVENTS, type LevelSnapshot } from '../systems/LevelSystem';
import { PlayerStore } from '../systems/PlayerStore';
import { ScoreSystem } from '../systems/ScoreSystem';
import { SpawnSystem } from '../systems/SpawnSystem';
import { HUD } from '../ui/HUD';
import { ResultPanel, type RoundResultView } from '../ui/ResultPanel';
import { ShopPanel } from '../ui/ShopPanel';

const BACKGROUND_KEY = 'riverbank-day-game-v2';
const PLATFORM_KEY = 'fishing-platform-game-v1';
const LAUNCHER_BASE_KEY = 'net-launcher-base-game-v2';
const LAUNCHER_BARREL_KEY = 'net-launcher-barrel-runtime-v3';

// V4 separates the hand control from the launcher turret. The cat sits left
// of the control wheel; a short transmission arm reaches the platform's centre
// mount, where the barrel can sweep below the seated silhouette without ever
// crossing the pelvis or tucked hind legs.
const OPERATOR_CONTROL_PIVOT = { x: 600, y: 220 } as const;
const LAUNCHER_PIVOT = { x: GAME_WIDTH / 2, y: 270 } as const;
// Result poses are feedback, not a punishment. Input resumes quickly while
// the valuable-catch particles are allowed to finish independently.
const CELEBRATION_INPUT_LOCK_MS = 600;
const CELEBRATION_EFFECT_DURATION_MS = 820;
const MISS_REACTION_DURATION_MS = 360;
const JUNK_REACTION_DURATION_MS = 520;
const SETTLE_REACTION_DURATION_MS = 180;
const WATER_BOUNDS = new Phaser.Geom.Rectangle(44, 350, 1192, 315);

const assetUrl = (relativePath: string): string =>
  `${import.meta.env.BASE_URL}${relativePath}`;

export class GameScene extends Phaser.Scene {
  private playerStore!: PlayerStore;
  private cat!: Cat;
  private hud!: HUD;
  private shopPanel!: ShopPanel;
  private resultPanel!: ResultPanel;
  private fishingTool?: FishingTool;
  private spawnSystem?: SpawnSystem;
  private scoreSystem?: ScoreSystem;
  private levelSystem?: LevelSystem;
  private currentCat!: CatDefinition;
  private currentSkin!: CatSkinDefinition;
  private currentLevel = 1;
  private pausedForOverlay = false;
  private roundEnded = false;
  private roundCelebrationPlayed = false;
  private goalAnnounced = false;
  private equippedDuringRound = false;
  private reactionLockUntil = 0;
  private celebrationEffects?: Phaser.GameObjects.Container;
  private celebrationResumeTimer?: Phaser.Time.TimerEvent;
  private celebrationCleanupTimer?: Phaser.Time.TimerEvent;
  private reactionResumeTimer?: Phaser.Time.TimerEvent;
  private delayedRoundFinishTimer?: Phaser.Time.TimerEvent;
  private lastResult?: RoundResultView;

  public constructor() {
    super('GameScene');
  }

  public preload(): void {
    this.load.image(
      BACKGROUND_KEY,
      assetUrl('assets/v2/backgrounds/riverbank-day/riverbank-day-game-v2.webp'),
    );
    this.load.image(
      PLATFORM_KEY,
      assetUrl('assets/v1/props/fishing-platform/fishing-platform-game-v1.webp'),
    );
    this.load.image(
      LAUNCHER_BASE_KEY,
      assetUrl('assets/v2/tools/net-launcher/net-launcher-base-game-v2.webp'),
    );
    this.load.image(
      LAUNCHER_BARREL_KEY,
      assetUrl(
        'assets/v3/tools/net-launcher/net-launcher-barrel-runtime-v3.webp',
      ),
    );

    const loadedKeys = new Set<string>();
    const loadOnce = (key: string, path: string): void => {
      if (loadedKeys.has(key)) {
        return;
      }
      loadedKeys.add(key);
      this.load.image(key, assetUrl(path));
    };

    CAT_DEFINITIONS.forEach((definition) =>
      loadOnce(definition.assetKey, definition.assetPath),
    );
    CAT_SKIN_DEFINITIONS.forEach((definition) =>
      loadOnce(definition.assetKey, definition.assetPath),
    );
    CAT_ACTION_ASSET_MANIFEST.forEach(({ key, path }) => loadOnce(key, path));
    getCatchableAssetManifest().forEach(({ textureKey, assetPath }) =>
      loadOnce(textureKey, assetPath),
    );
  }

  public create(): void {
    configureDesignCamera(this.cameras.main);

    this.add
      .image(GAME_WIDTH / 2, GAME_HEIGHT / 2, BACKGROUND_KEY)
      .setDisplaySize(GAME_WIDTH, GAME_HEIGHT)
      .setDepth(0);

    this.createWaterAmbience();

    this.add
      .ellipse(GAME_WIDTH / 2, 328, 310, 18, 0xd8ffff, 0.2)
      .setDepth(13)
      .setStrokeStyle(2, 0xedffff, 0.2);
    this.add
      .image(GAME_WIDTH / 2, 270, PLATFORM_KEY)
      .setDisplaySize(470, 235)
      .setDepth(15);
    this.createOperatorLinkage();

    this.playerStore = new PlayerStore();
    this.currentLevel = this.playerStore.snapshot.unlockedLevel;
    this.currentCat = getCatDefinition(
      this.playerStore.snapshot.equippedBreedId,
    );
    this.currentSkin = this.playerStore.getEquippedSkin(this.currentCat.id);
    const initialAppearance = getCatActionTextures(
      this.currentSkin.id,
      this.currentSkin.assetKey,
    );
    this.cat = new Cat(
      this,
      OPERATOR_CONTROL_PIVOT.x,
      OPERATOR_CONTROL_PIVOT.y,
      initialAppearance.poses.ready.textureKey,
    );
    this.cat.setAppearance(initialAppearance);

    this.hud = new HUD(this, () => this.openShop());
    this.resultPanel = new ResultPanel(this, {
      onPrimary: () => this.handlePrimaryResultAction(),
      onOpenShop: () => this.openShop(),
    });
    this.shopPanel = new ShopPanel(this, this.playerStore, {
      onClose: () => this.closeShop(),
      onEquip: (definition) => this.handleCatEquipped(definition),
      onEquipSkin: (breed, skin) => this.handleSkinEquipped(breed, skin),
    });

    this.startRound(this.currentLevel);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.handleShutdown, this);
  }

  public update(_time: number, delta: number): void {
    if (
      this.pausedForOverlay ||
      !this.levelSystem?.isRunning() ||
      !this.spawnSystem ||
      !this.fishingTool ||
      !this.scoreSystem
    ) {
      return;
    }

    const statusBeforeUpdate = this.fishingTool.getStatus();
    this.spawnSystem.update(delta);
    this.fishingTool.update(delta, this.spawnSystem.getFish());
    const statusAfterUpdate = this.fishingTool.getStatus();
    const resultPoseActive =
      statusBeforeUpdate.state === 'resolving' ||
      statusAfterUpdate.state === 'resolving';
    const haulingCatch = [statusBeforeUpdate, statusAfterUpdate].some(
      (status) => status.state === 'retracting' && status.hasCatch,
    );

    // Use both sides of this frame's state transition. A catch on a long frame
    // must not spend the combo window just before entering haul/result mode,
    // and a result that resumes this frame must not consume its whole delta.
    this.scoreSystem.update(resultPoseActive || haulingCatch ? 0 : delta);

    const score = this.scoreSystem.getSnapshot();
    const level = this.levelSystem.update(
      resultPoseActive ? 0 : delta,
      score.coins,
    );

    if (this.roundEnded) {
      return;
    }

    if (!this.goalAnnounced && score.coins >= level.targetCoins) {
      this.goalAnnounced = true;
      this.hud.setHint('目标达成！继续捕鱼可以带走更多金币');
    }

    this.updateHud(level);
  }

  private startRound(level: number): void {
    this.destroyRoundSystems();
    this.resultPanel.close();

    this.currentLevel = level;
    this.currentCat = getCatDefinition(
      this.playerStore.snapshot.equippedBreedId,
    );
    this.currentSkin = this.playerStore.getEquippedSkin(this.currentCat.id);
    this.cat.setAppearance(
      getCatActionTextures(this.currentSkin.id, this.currentSkin.assetKey),
    );
    this.cat.setPosition(
      OPERATOR_CONTROL_PIVOT.x,
      OPERATOR_CONTROL_PIVOT.y,
    );
    this.pausedForOverlay = false;
    this.roundEnded = false;
    this.roundCelebrationPlayed = false;
    this.goalAnnounced = false;
    this.equippedDuringRound = false;
    this.reactionLockUntil = 0;
    this.lastResult = undefined;

    const modifiers = this.currentCat.modifiers;
    this.scoreSystem = new ScoreSystem({
      coinMultiplier: modifiers.coinMultiplier ?? 1,
      comboWindowMs: 3_000 * (modifiers.comboWindowMultiplier ?? 1),
    });

    const levelDefinition = getLevelDefinition(level);

    this.spawnSystem = new SpawnSystem({
      scene: this,
      waterBounds: WATER_BOUNDS,
      levelDefinition,
      weightMultipliers: {
        golden: modifiers.goldenFishWeightMultiplier ?? 1,
      },
      boundaryMode: 'recycle',
    });

    this.fishingTool = new FishingTool(
      this,
      LAUNCHER_PIVOT.x,
      LAUNCHER_PIVOT.y,
      {
        minAngleDegrees: -58,
        maxAngleDegrees: 58,
        swingSpeedDegreesPerSecond:
          36 * (modifiers.swingSpeedMultiplier ?? 1),
        retractedLength: 114,
        // The actual length is solved against WATER_BOUNDS for every locked
        // angle. This is only a generous safety cap for the diagonal rays.
        maxLength: 700,
        travelBounds: WATER_BOUNDS,
        extendSpeed: 330,
        retractSpeed: 410 * (modifiers.reelSpeedMultiplier ?? 1),
        windupDurationMs: 155,
        netRadius: 30 * (modifiers.netRadiusMultiplier ?? 1),
        launcherBaseTextureKey: LAUNCHER_BASE_KEY,
        launcherBarrelTextureKey: LAUNCHER_BARREL_KEY,
        // Match the smaller v4 hub while preserving the authored 2:3 barrel.
        launcherDisplayWidth: 88,
        launcherDisplayHeight: 132,
        launcherOriginY: 0.089,
        launcherDepth: 19,
        lineStart: 110,
        canCastFromPointer: (pointer) => {
          const worldPoint = pointerToDesignPoint(pointer, this.cameras.main);
          return (
            Phaser.Geom.Rectangle.Contains(
              WATER_BOUNDS,
              worldPoint.x,
              worldPoint.y,
            ) &&
            !this.pausedForOverlay &&
            !this.shopPanel.opened &&
            !this.resultPanel.visible &&
            this.time.now >= this.reactionLockUntil &&
            (this.levelSystem?.isRunning() ?? false)
          );
        },
        onStateChange: (state) => this.handleToolState(state),
        onResult: (result) => this.handleFishingResult(result),
      },
    );
    this.applyOperatorToolAppearance();
    this.fishingTool.on(FISHING_TOOL_EVENTS.FISH_CAUGHT, (fish: Fish) => {
      this.createCatchBurst(fish.x, fish.y, fish.category);
      this.hud.setHint(
        fish.category === 'junk'
          ? `${fish.displayName}缠住渔网了，绞盘正在吃力回收……`
          : fish.category === 'treasure'
            ? `捞到${fish.displayName}！稳住绞盘……`
            : `抓住${fish.displayName}！正在收网……`,
      );
    });

    this.levelSystem = new LevelSystem({
      level,
      definition: levelDefinition,
      durationSeconds:
        levelDefinition.durationSeconds +
        (modifiers.roundTimeBonusSeconds ?? 0),
      finishImmediatelyOnTarget: false,
    });
    this.levelSystem.once(
      LEVEL_EVENTS.COMPLETED,
      (snapshot: LevelSnapshot) => this.finishRound(snapshot),
    );

    this.spawnSystem.start();
    const levelSnapshot = this.levelSystem.start();
    this.hud.setHint('点击水面 · 锁定角度并发射渔网');
    this.updateHud(levelSnapshot);
  }

  private handleFishingResult(result: FishingToolResult): void {
    if (!this.scoreSystem || !this.spawnSystem || this.roundEnded) {
      return;
    }

    if (!result.success || !result.fish) {
      this.scoreSystem.recordMiss();
      this.startResultReaction('miss', MISS_REACTION_DURATION_MS);
      this.hud.setHint('空网回来啦，再瞄准一次');
      return;
    }

    const luckyChance = this.currentCat.modifiers.luckyDoubleChance ?? 0;
    const lucky = luckyChance > 0 && Math.random() < luckyChance;
    const adjustedValue = result.value * (lucky ? 2 : 1);
    const scored =
      result.category === 'junk'
        ? this.scoreSystem.recordJunk(adjustedValue)
        : this.scoreSystem.recordCatch(adjustedValue);
    const feedbackX = result.fish.x;
    const feedbackY = result.fish.y;
    const caughtName = result.fish.displayName;

    this.spawnSystem.removeFish(result.fish);
    const shouldCelebrate =
      result.reaction === 'celebrate' ||
      result.rarity === 'legendary' ||
      (lucky && result.category !== 'junk');
    if (shouldCelebrate) {
      this.startCelebration(caughtName, scored.earnedCoins);
    } else if (result.category === 'junk' || result.reaction === 'struggle') {
      this.startResultReaction('miss', JUNK_REACTION_DURATION_MS);
    } else {
      this.startResultReaction('settle', SETTLE_REACTION_DURATION_MS);
    }
    this.showCoinFeedback(
      feedbackX,
      feedbackY,
      scored.earnedCoins,
      lucky,
      caughtName,
      result.fish.category,
    );
    this.hud.setHint(
      lucky
        ? `幸运双倍！${caughtName}卖出了 ${scored.earnedCoins} 金币`
        : result.category === 'junk'
          ? `${caughtName}只卖了 ${scored.earnedCoins} 金币，连击中断`
          : shouldCelebrate
            ? `大丰收！${caughtName}价值 ${scored.earnedCoins} 金币`
            : `${caughtName}入网，继续瞄准`,
    );
  }

  private finishRound(levelSnapshot: LevelSnapshot): void {
    if (this.roundEnded || !this.scoreSystem) {
      return;
    }

    const passed = levelSnapshot.state === 'won';
    this.roundEnded = true;
    this.spawnSystem?.stop();
    this.fishingTool?.setEnabled(false);
    // Disabling the launcher can interrupt an infinite cast/reel/strain loop.
    // Return the operator to a stable pose before the result presentation;
    // the success celebration below may immediately replace it.
    this.cat.startIdle();

    // Persist exactly once before any presentation delay. A refresh, HMR or
    // tab close during the celebration must not lose coins or level unlocks.
    const score = this.scoreSystem.getSnapshot();
    this.playerStore.bankRoundCoins(score.coins);
    this.playerStore.recordLevelResult(this.currentLevel, score.coins, passed);
    const profile = this.playerStore.snapshot;

    this.lastResult = {
      passed,
      level: this.currentLevel,
      coins: score.coins,
      targetCoins: levelSnapshot.targetCoins,
      caughtCount: score.catches,
      maxCombo: score.maxCombo,
      bestScore: profile.bestScores[String(this.currentLevel)] ?? score.coins,
    };

    this.updateHud(levelSnapshot);
    this.hud.setHint(
      passed
        ? '本关通过，金币已存入钱包'
        : '时间到，调整瞄准再来一次',
    );

    if (passed && !this.roundCelebrationPlayed) {
      this.roundCelebrationPlayed = true;
      this.startCelebration(
        '本关目标达成',
        score.coins,
        '★ 过关啦！ ★',
        `本局收获 ${score.coins} 金币`,
      );
    }

    const celebrationRemaining = this.reactionLockUntil - this.time.now;
    if (celebrationRemaining > 0) {
      this.delayedRoundFinishTimer?.remove(false);
      this.delayedRoundFinishTimer = this.time.delayedCall(
        celebrationRemaining + 80,
        () => {
          this.delayedRoundFinishTimer = undefined;
          if (this.lastResult && !this.shopPanel.opened) {
            this.resultPanel.open(this.lastResult);
          }
        },
      );
      return;
    }

    this.resultPanel.open(this.lastResult);
  }

  private openShop(): void {
    if (this.shopPanel.opened) {
      return;
    }

    if (this.fishingTool?.isBusy() || this.time.now < this.reactionLockUntil) {
      this.hud.setHint('先等这次收网完成，再打开猫咪商店');
      return;
    }

    this.pausedForOverlay = true;
    this.spawnSystem?.stop();
    this.fishingTool?.setEnabled(false);
    this.cat.startIdle();
    this.resultPanel.close();
    this.shopPanel.open();
  }

  private closeShop(): void {
    this.pausedForOverlay = false;

    if (this.roundEnded && this.lastResult) {
      this.resultPanel.open(this.lastResult);
      return;
    }

    if (this.levelSystem?.isRunning()) {
      this.spawnSystem?.start();
      this.fishingTool?.setEnabled(true);
      this.hud.setHint(
        this.equippedDuringRound
          ? '新造型已穿上；若更换了品种，能力会在下一局生效'
          : '点击水面 · 锁定角度并发射渔网',
      );
    }
  }

  private handleCatEquipped(definition: CatDefinition): void {
    const skin = this.playerStore.getEquippedSkin(definition.id);
    this.cat.setAppearance(getCatActionTextures(skin.id, skin.assetKey));
    this.applyOperatorRig();
    this.equippedDuringRound = definition.id !== this.currentCat.id;
  }

  private handleSkinEquipped(
    breed: CatDefinition,
    skin: CatSkinDefinition,
  ): void {
    this.cat.setAppearance(getCatActionTextures(skin.id, skin.assetKey));
    this.applyOperatorRig();
    this.equippedDuringRound =
      breed.id !== this.currentCat.id || skin.id !== this.currentSkin.id;
  }

  private handlePrimaryResultAction(): void {
    if (!this.lastResult) {
      return;
    }

    const nextLevel = this.lastResult.passed
      ? this.currentLevel + 1
      : this.currentLevel;
    this.startRound(nextLevel);
  }

  private handleToolState(state: FishingToolState): void {
    if (state === 'winding') {
      this.cat.setAction('cast');
      this.hud.setHint('稳住握把，准备发射……');
    } else if (state === 'extending') {
      this.cat.setAction('cast');
      this.hud.setHint('渔网发射！');
    } else if (state === 'retracting') {
      const status = this.fishingTool?.getStatus();
      this.cat.setAction(
        status?.hasCatch && status.reelResistance >= 1.9
          ? 'strain'
          : 'reel',
      );
      this.hud.setHint('正在收网……');
    } else if (
      state === 'swinging' &&
      this.time.now >= this.reactionLockUntil
    ) {
      this.cat.startIdle();
      this.hud.setHint(
        this.goalAnnounced
          ? '目标达成！继续捕鱼可以带走更多金币'
          : '点击水面 · 锁定角度并发射渔网',
      );
    }
  }

  private applyOperatorRig(): void {
    this.cat.setPosition(
      OPERATOR_CONTROL_PIVOT.x,
      OPERATOR_CONTROL_PIVOT.y,
    );
    this.fishingTool?.setPivotPosition(
      LAUNCHER_PIVOT.x,
      LAUNCHER_PIVOT.y,
    );
    this.applyOperatorToolAppearance();
  }

  /** Painted-under linkage joining the cat's wheel to the offset turret. */
  private createOperatorLinkage(): void {
    const start = OPERATOR_CONTROL_PIVOT;
    const end = LAUNCHER_PIVOT;
    const linkage = this.add
      .graphics()
      .setName('operator-transmission-linkage')
      .setDepth(18);

    linkage
      .lineStyle(27, 0x473a31, 1)
      .lineBetween(start.x, start.y, end.x, end.y)
      .lineStyle(18, 0x2d847f, 1)
      .lineBetween(start.x, start.y, end.x, end.y)
      .lineStyle(3, 0xa5ded1, 0.82)
      .lineBetween(start.x - 2, start.y - 2, end.x - 2, end.y - 2)
      .fillStyle(0x473a31, 1)
      .fillCircle(end.x, end.y, 13)
      .fillStyle(0xd6a13f, 1)
      .fillCircle(end.x, end.y, 8)
      .lineStyle(2, 0xffd77d, 0.9)
      .strokeCircle(end.x, end.y, 6);
  }

  private applyOperatorToolAppearance(): void {
    this.fishingTool
      ?.setLauncherVisible(true)
      .setControlGripVisible(!this.cat.usesEmbeddedControls());
  }

  private startResultReaction(
    action: 'miss' | 'settle',
    durationMs: number,
  ): void {
    this.reactionResumeTimer?.remove(false);
    this.reactionResumeTimer = undefined;
    this.reactionLockUntil = this.time.now + durationMs;

    if (action === 'miss') {
      this.cat.playReaction('miss');
    } else {
      this.cat.playSettle();
    }

    this.reactionResumeTimer = this.time.delayedCall(durationMs, () => {
      this.reactionResumeTimer = undefined;
      if (
        this.roundEnded ||
        this.pausedForOverlay ||
        !(this.levelSystem?.isRunning() ?? false)
      ) {
        return;
      }

      this.cat.startIdle();
      this.fishingTool?.resumeAiming();
    });
  }

  private startCelebration(
    itemName: string,
    earnedCoins: number,
    titleText = '★ 珍稀收获！ ★',
    detailText = `${itemName}  +${earnedCoins} 金币`,
  ): void {
    this.clearCelebrationFeedback();
    this.reactionLockUntil = this.time.now + CELEBRATION_INPUT_LOCK_MS;
    this.applyOperatorToolAppearance();
    this.cat.playReaction('celebrate');

    const effects = this.add
      .container(this.cat.x, 0)
      .setName('valuable-catch-celebration')
      .setDepth(120);
    this.celebrationEffects = effects;

    const glow = this.add
      .circle(0, 220, 78, 0xffd65a, 0.16)
      .setStrokeStyle(4, 0xffef9c, 0.82);
    const banner = this.add
      .rectangle(170, 130, 250, 74, 0x174f4d, 0.9)
      .setStrokeStyle(3, 0xffdc72, 1);
    const title = sharpenText(
      this.add.text(170, 115, titleText, {
        color: '#fff4b5',
        fontFamily: '"Microsoft YaHei", "PingFang SC", sans-serif',
        fontSize: '27px',
        fontStyle: 'bold',
      }),
    )
      .setOrigin(0.5)
      .setStroke('#6b3b15', 4);
    const value = sharpenText(
      this.add.text(170, 146, detailText, {
        color: '#fff8db',
        fontFamily: '"Microsoft YaHei", "PingFang SC", sans-serif',
        fontSize: '17px',
        fontStyle: 'bold',
      }),
    )
      .setOrigin(0.5)
      .setStroke('#174f4d', 3);
    effects.add([glow, banner, title, value]);

    this.tweens.add({
      targets: glow,
      scale: 1.22,
      alpha: 0.04,
      duration: 260,
      ease: 'Sine.InOut',
      yoyo: true,
    });
    this.tweens.add({
      targets: [banner, title, value],
      scaleX: { from: 0.78, to: 1 },
      scaleY: { from: 0.78, to: 1 },
      duration: 260,
      ease: 'Back.Out',
    });
    this.tweens.add({
      targets: [glow, banner, title, value],
      alpha: 0,
      duration: 200,
      delay: 570,
      ease: 'Sine.In',
    });

    for (let index = 0; index < 12; index += 1) {
      const angle = (Math.PI * 2 * index) / 12;
      const startRadius = 52 + (index % 3) * 9;
      const star = this.add
        .star(
          Math.cos(angle) * startRadius,
          220 + Math.sin(angle) * startRadius * 0.72,
          5,
          3,
          7,
          index % 2 === 0 ? 0xffdf62 : 0xffffff,
          0.94,
        )
        .setAngle(index * 17);
      effects.add(star);
      this.tweens.add({
        targets: star,
        x: Math.cos(angle) * (112 + (index % 3) * 12),
        y: 220 + Math.sin(angle) * (82 + (index % 2) * 12),
        angle: star.angle + 130,
        scale: 0.25,
        alpha: 0,
        duration: 480 + index * 10,
        delay: index * 12,
        ease: 'Cubic.Out',
      });
    }

    this.celebrationResumeTimer = this.time.delayedCall(
      CELEBRATION_INPUT_LOCK_MS,
      () => {
        this.celebrationResumeTimer = undefined;
        this.applyOperatorToolAppearance();
        if (
          !this.roundEnded &&
          !this.pausedForOverlay &&
          (this.levelSystem?.isRunning() ?? false)
        ) {
          this.cat.startIdle();
          this.fishingTool?.resumeAiming();
        }
      },
    );
    this.celebrationCleanupTimer = this.time.delayedCall(
      CELEBRATION_EFFECT_DURATION_MS,
      () => {
        this.celebrationCleanupTimer = undefined;
        this.clearCelebrationEffectsOnly();
      },
    );
  }

  private clearCelebrationEffectsOnly(): void {
    if (!this.celebrationEffects) {
      return;
    }
    const children = [...this.celebrationEffects.list];
    this.tweens.killTweensOf(children);
    this.tweens.killTweensOf(this.celebrationEffects);
    this.celebrationEffects.destroy(true);
    this.celebrationEffects = undefined;
  }

  private clearCelebrationFeedback(): void {
    this.reactionResumeTimer?.remove(false);
    this.reactionResumeTimer = undefined;
    this.celebrationResumeTimer?.remove(false);
    this.celebrationResumeTimer = undefined;
    this.celebrationCleanupTimer?.remove(false);
    this.celebrationCleanupTimer = undefined;
    this.delayedRoundFinishTimer?.remove(false);
    this.delayedRoundFinishTimer = undefined;
    this.clearCelebrationEffectsOnly();
    if (this.fishingTool?.active) {
      this.applyOperatorToolAppearance();
    }
  }

  private updateHud(levelSnapshot = this.levelSystem?.getSnapshot()): void {
    if (!levelSnapshot || !this.scoreSystem) {
      return;
    }

    const score = this.scoreSystem.getSnapshot();
    this.hud.updateState({
      level: this.currentLevel,
      roundCoins: score.coins,
      targetCoins: levelSnapshot.targetCoins,
      walletCoins: this.playerStore.snapshot.walletCoins,
      secondsLeft: levelSnapshot.remainingSeconds,
      combo: score.combo,
    });
  }

  private showCoinFeedback(
    x: number,
    y: number,
    earnedCoins: number,
    lucky: boolean,
    itemName: string,
    category: NonNullable<FishingToolResult['category']>,
  ): void {
    const label = sharpenText(
      this.add.text(
        x,
        y - 16,
        lucky ? `幸运 ×2  +${earnedCoins}` : `${itemName}  +${earnedCoins}`,
        {
          color:
            category === 'junk'
              ? '#d7e1b0'
              : category === 'treasure' || lucky
                ? '#fff0a6'
                : '#ffffff',
          fontFamily: '"Microsoft YaHei", "PingFang SC", sans-serif',
          fontSize: lucky ? '24px' : '21px',
          fontStyle: 'bold',
        },
      ),
    )
      .setOrigin(0.5)
      .setStroke('#174f4d', 5)
      .setDepth(900);

    this.tweens.add({
      targets: label,
      y: y - 64,
      alpha: 0,
      duration: 850,
      ease: 'Cubic.Out',
      onComplete: () => label.destroy(),
    });
  }

  private createCatchBurst(
    x: number,
    y: number,
    category: Fish['category'],
  ): void {
    const particleCount = category === 'treasure' ? 10 : 7;
    const fillColor =
      category === 'treasure'
        ? 0xffd36a
        : category === 'junk'
          ? 0xa7bb72
          : 0xd9ffff;
    for (let index = 0; index < particleCount; index += 1) {
      const angle = (Math.PI * 2 * index) / particleCount;
      const bubble = this.add
        .circle(x, y, 4 + (index % 3), fillColor, 0.78)
        .setStrokeStyle(1, 0xffffff, 0.7)
        .setDepth(25);

      this.tweens.add({
        targets: bubble,
        x: x + Math.cos(angle) * 42,
        y: y + Math.sin(angle) * 32 - 10,
        scale: 0.25,
        alpha: 0,
        duration: 520,
        ease: 'Cubic.Out',
        onComplete: () => bubble.destroy(),
      });
    }
  }

  private createWaterAmbience(): void {
    for (let index = 0; index < 10; index += 1) {
      const x = 90 + ((index * 127) % 1_100);
      const startY = 405 + ((index * 73) % 245);
      const bubble = this.add
        .circle(x, startY, 2 + (index % 4), 0xdbffff, 0.18)
        .setStrokeStyle(1, 0xf2ffff, 0.35)
        .setDepth(3);

      this.tweens.add({
        targets: bubble,
        y: startY - 72,
        alpha: 0.02,
        scale: 1.45,
        duration: 2_600 + index * 130,
        delay: index * 170,
        repeat: -1,
        ease: 'Sine.InOut',
      });
    }
  }

  private destroyRoundSystems(): void {
    this.clearCelebrationFeedback();
    this.fishingTool?.destroy();
    this.fishingTool = undefined;
    this.spawnSystem?.destroy();
    this.spawnSystem = undefined;
    this.scoreSystem?.destroy();
    this.scoreSystem = undefined;
    this.levelSystem?.destroy();
    this.levelSystem = undefined;
  }

  private handleShutdown(): void {
    this.destroyRoundSystems();
    this.playerStore.destroy();
  }
}
