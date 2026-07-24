import Phaser from 'phaser';

import {
  getLevelDefinition,
  type LevelDefinition,
} from '../data/levels';

export type LevelState = 'ready' | 'running' | 'won' | 'lost';

export interface LevelConfig {
  readonly level?: number;
  readonly definition?: LevelDefinition;
  readonly durationSeconds?: number;
  readonly targetCoins?: number;
  readonly finishImmediatelyOnTarget?: boolean;
}

export interface LevelSnapshot {
  readonly level: number;
  readonly state: LevelState;
  readonly durationSeconds: number;
  readonly remainingSeconds: number;
  readonly targetCoins: number;
  readonly currentCoins: number;
  readonly progress: number;
}

export const LEVEL_EVENTS = {
  STARTED: 'level-started',
  TICK: 'level-tick',
  STATE_CHANGED: 'level-state-changed',
  COMPLETED: 'level-completed',
} as const;

/** A Scene.update-driven, data-configured level timer and win/loss state machine. */
export class LevelSystem extends Phaser.Events.EventEmitter {
  private readonly level: number;
  private readonly definition?: LevelDefinition;
  private readonly durationSeconds: number;
  private readonly targetCoins: number;
  private readonly finishImmediatelyOnTarget: boolean;
  private state: LevelState = 'ready';
  private remainingMs: number;
  private currentCoins = 0;
  private lastEmittedSecond: number;

  public constructor(config: LevelConfig) {
    super();

    this.definition =
      config.definition ??
      (config.level === undefined ? undefined : getLevelDefinition(config.level));
    this.level = config.level ?? this.definition?.level ?? 1;
    this.durationSeconds =
      config.durationSeconds ?? this.definition?.durationSeconds ?? 60;
    this.targetCoins = config.targetCoins ?? this.definition?.targetCoins ?? 0;
    this.finishImmediatelyOnTarget = config.finishImmediatelyOnTarget ?? true;

    if (!Number.isInteger(this.level) || this.level <= 0) {
      throw new RangeError('Level number must be a positive integer.');
    }
    if (!Number.isFinite(this.durationSeconds) || this.durationSeconds <= 0) {
      throw new RangeError('Level duration must be a finite positive number.');
    }
    if (!Number.isFinite(this.targetCoins) || this.targetCoins <= 0) {
      throw new RangeError('Level target coins must be a finite positive number.');
    }

    this.remainingMs = this.durationSeconds * 1000;
    this.lastEmittedSecond = Math.ceil(this.durationSeconds);
  }

  public start(currentCoins = 0): LevelSnapshot {
    this.remainingMs = this.durationSeconds * 1000;
    this.currentCoins = currentCoins;
    this.lastEmittedSecond = Math.ceil(this.durationSeconds);
    this.setState('running');
    const snapshot = this.getSnapshot();
    this.emit(LEVEL_EVENTS.STARTED, snapshot);
    this.emit(LEVEL_EVENTS.TICK, snapshot);
    this.evaluateTarget();
    return this.getSnapshot();
  }

  public update(deltaMs: number, currentCoins: number): LevelSnapshot {
    if (this.state !== 'running') {
      return this.getSnapshot();
    }
    if (!Number.isFinite(deltaMs) || deltaMs < 0) {
      throw new RangeError('Level delta time must be a finite non-negative number.');
    }

    this.currentCoins = currentCoins;
    if (this.evaluateTarget()) {
      return this.getSnapshot();
    }

    this.remainingMs = Math.max(0, this.remainingMs - deltaMs);
    const displayedSecond = Math.ceil(this.remainingMs / 1000);
    if (displayedSecond !== this.lastEmittedSecond) {
      this.lastEmittedSecond = displayedSecond;
      this.emit(LEVEL_EVENTS.TICK, this.getSnapshot());
    }

    if (this.remainingMs === 0) {
      this.complete(this.currentCoins >= this.targetCoins ? 'won' : 'lost');
    }

    return this.getSnapshot();
  }

  public reset(): LevelSnapshot {
    this.remainingMs = this.durationSeconds * 1000;
    this.currentCoins = 0;
    this.lastEmittedSecond = Math.ceil(this.durationSeconds);
    this.setState('ready');
    return this.getSnapshot();
  }

  public getSnapshot(): LevelSnapshot {
    return {
      level: this.level,
      state: this.state,
      durationSeconds: this.durationSeconds,
      remainingSeconds: this.remainingMs / 1000,
      targetCoins: this.targetCoins,
      currentCoins: this.currentCoins,
      progress: Phaser.Math.Clamp(this.currentCoins / this.targetCoins, 0, 1),
    };
  }

  public isRunning(): boolean {
    return this.state === 'running';
  }

  public getDefinition(): LevelDefinition | undefined {
    return this.definition;
  }

  public destroy(): void {
    this.removeAllListeners();
  }

  private evaluateTarget(): boolean {
    if (
      this.finishImmediatelyOnTarget &&
      this.currentCoins >= this.targetCoins
    ) {
      this.complete('won');
      return true;
    }
    return false;
  }

  private complete(result: Extract<LevelState, 'won' | 'lost'>): void {
    if (this.state !== 'running') {
      return;
    }
    this.setState(result);
    this.emit(LEVEL_EVENTS.COMPLETED, this.getSnapshot());
  }

  private setState(state: LevelState): void {
    if (this.state === state) {
      return;
    }
    this.state = state;
    this.emit(LEVEL_EVENTS.STATE_CHANGED, state, this.getSnapshot());
  }
}
