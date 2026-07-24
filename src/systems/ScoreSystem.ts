import Phaser from 'phaser';

export interface ScoreSnapshot {
  readonly coins: number;
  readonly catches: number;
  readonly combo: number;
  readonly maxCombo: number;
  readonly coinMultiplier: number;
}

export interface CatchScoreResult extends ScoreSnapshot {
  readonly baseValue: number;
  readonly earnedCoins: number;
}

export interface ScoreSystemConfig {
  readonly coinMultiplier?: number;
  readonly comboWindowMs?: number;
}

export const SCORE_EVENTS = {
  CHANGED: 'score-changed',
  CATCH: 'score-catch',
  COMBO_BROKEN: 'score-combo-broken',
} as const;

/** Owns score for one run; persistent wallet/shop currency stays elsewhere. */
export class ScoreSystem extends Phaser.Events.EventEmitter {
  private coins = 0;
  private catches = 0;
  private combo = 0;
  private maxCombo = 0;
  private coinMultiplier: number;
  private readonly comboWindowMs: number;
  private comboRemainingMs = 0;

  public constructor(config: ScoreSystemConfig = {}) {
    super();
    this.coinMultiplier = config.coinMultiplier ?? 1;
    this.comboWindowMs = config.comboWindowMs ?? 3_000;
    this.validateMultiplier(this.coinMultiplier);
    if (!Number.isFinite(this.comboWindowMs) || this.comboWindowMs <= 0) {
      throw new RangeError('Combo window must be a finite positive duration.');
    }
  }

  public recordCatch(baseValue: number): CatchScoreResult {
    if (!Number.isFinite(baseValue) || baseValue < 0) {
      throw new RangeError('Catch value must be a finite non-negative number.');
    }

    const earnedCoins = Math.round(baseValue * this.coinMultiplier);
    this.coins += earnedCoins;
    this.catches += 1;
    this.combo += 1;
    this.maxCombo = Math.max(this.maxCombo, this.combo);
    this.comboRemainingMs = this.comboWindowMs;

    const result: CatchScoreResult = {
      ...this.getSnapshot(),
      baseValue,
      earnedCoins,
    };
    this.emit(SCORE_EVENTS.CATCH, result);
    this.emit(SCORE_EVENTS.CHANGED, this.getSnapshot());
    return result;
  }

  /** Junk still sells for a few coins, but immediately breaks the combo. */
  public recordJunk(baseValue: number): CatchScoreResult {
    if (!Number.isFinite(baseValue) || baseValue < 0) {
      throw new RangeError('Junk value must be a finite non-negative number.');
    }

    const previousCombo = this.combo;
    const earnedCoins = Math.round(baseValue * this.coinMultiplier);
    this.coins += earnedCoins;
    this.catches += 1;
    this.combo = 0;
    this.comboRemainingMs = 0;

    const result: CatchScoreResult = {
      ...this.getSnapshot(),
      baseValue,
      earnedCoins,
    };
    this.emit(SCORE_EVENTS.CATCH, result);
    if (previousCombo > 0) {
      this.emit(SCORE_EVENTS.COMBO_BROKEN, previousCombo, this.getSnapshot());
    }
    this.emit(SCORE_EVENTS.CHANGED, this.getSnapshot());
    return result;
  }

  public recordMiss(): ScoreSnapshot {
    return this.breakCombo();
  }

  public update(deltaMs: number): ScoreSnapshot {
    if (!Number.isFinite(deltaMs) || deltaMs < 0) {
      throw new RangeError('Score delta time must be a finite non-negative number.');
    }

    if (this.combo === 0 || deltaMs === 0) {
      return this.getSnapshot();
    }

    this.comboRemainingMs = Math.max(0, this.comboRemainingMs - deltaMs);
    return this.comboRemainingMs === 0 ? this.breakCombo() : this.getSnapshot();
  }

  /** Adds non-catch rewards without affecting the catch or combo counters. */
  public addBonus(coins: number): ScoreSnapshot {
    if (!Number.isFinite(coins) || coins < 0) {
      throw new RangeError('Bonus coins must be a finite non-negative number.');
    }

    this.coins += Math.round(coins);
    const snapshot = this.getSnapshot();
    this.emit(SCORE_EVENTS.CHANGED, snapshot);
    return snapshot;
  }

  public setCoinMultiplier(multiplier: number): void {
    this.validateMultiplier(multiplier);
    this.coinMultiplier = multiplier;
    this.emit(SCORE_EVENTS.CHANGED, this.getSnapshot());
  }

  public reset(): ScoreSnapshot {
    this.coins = 0;
    this.catches = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.comboRemainingMs = 0;
    const snapshot = this.getSnapshot();
    this.emit(SCORE_EVENTS.CHANGED, snapshot);
    return snapshot;
  }

  public getSnapshot(): ScoreSnapshot {
    return {
      coins: this.coins,
      catches: this.catches,
      combo: this.combo,
      maxCombo: this.maxCombo,
      coinMultiplier: this.coinMultiplier,
    };
  }

  public destroy(): void {
    this.removeAllListeners();
  }

  private validateMultiplier(multiplier: number): void {
    if (!Number.isFinite(multiplier) || multiplier <= 0) {
      throw new RangeError('Coin multiplier must be a finite positive number.');
    }
  }

  private breakCombo(): ScoreSnapshot {
    const previousCombo = this.combo;
    this.combo = 0;
    this.comboRemainingMs = 0;
    const snapshot = this.getSnapshot();

    if (previousCombo > 0) {
      this.emit(SCORE_EVENTS.COMBO_BROKEN, previousCombo, snapshot);
    }
    this.emit(SCORE_EVENTS.CHANGED, snapshot);
    return snapshot;
  }
}
