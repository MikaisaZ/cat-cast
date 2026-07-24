import Phaser from 'phaser';

import { sharpenText } from '../config/display';
import { RoundedButton } from './RoundedButton';

export interface HudState {
  readonly level: number;
  readonly roundCoins: number;
  readonly targetCoins: number;
  readonly walletCoins: number;
  readonly secondsLeft: number;
  readonly combo: number;
}

const FONT_FAMILY = '"Microsoft YaHei", "PingFang SC", sans-serif';

export class HUD extends Phaser.GameObjects.Container {
  private readonly walletText: Phaser.GameObjects.Text;
  private readonly roundText: Phaser.GameObjects.Text;
  private readonly levelText: Phaser.GameObjects.Text;
  private readonly targetText: Phaser.GameObjects.Text;
  private readonly timeText: Phaser.GameObjects.Text;
  private readonly comboText: Phaser.GameObjects.Text;
  private readonly hintText: Phaser.GameObjects.Text;
  private readonly progressFill: Phaser.GameObjects.Rectangle;

  public constructor(scene: Phaser.Scene, onOpenShop: () => void) {
    super(scene, 0, 0);
    scene.add.existing(this);
    this.setDepth(1000);

    const topBackdrop = scene.add.graphics();
    topBackdrop.fillStyle(0x082f38, 0.52);
    topBackdrop.fillRoundedRect(18, 16, 1244, 78, 24);
    topBackdrop.lineStyle(2, 0xf7f0d3, 0.3);
    topBackdrop.strokeRoundedRect(18, 16, 1244, 78, 24);

    const walletPanel = this.makePanel(scene, 32, 27, 214, 56, 0xfff8df);
    const objectivePanel = this.makePanel(scene, 262, 27, 546, 56, 0xeaf8ee);
    const timePanel = this.makePanel(scene, 824, 27, 182, 56, 0xfff2dc);

    this.walletText = this.makeText(scene, 48, 36, '钱包 500', 17, '#5c4a28');
    this.roundText = this.makeText(scene, 48, 59, '本局 0', 18, '#174f4d', true);
    this.levelText = this.makeText(scene, 280, 35, '第 1 关', 19, '#174f4d', true);
    this.targetText = this.makeText(scene, 790, 38, '0 / 200', 16, '#245f5b').setOrigin(
      1,
      0,
    );

    const progressTrack = scene.add
      .rectangle(280, 67, 510, 9, 0xb9d7ce, 0.9)
      .setOrigin(0, 0.5);
    this.progressFill = scene.add
      .rectangle(280, 67, 510, 9, 0xf1aa45, 1)
      .setOrigin(0, 0.5);

    this.timeText = this.makeText(scene, 915, 45, '60', 28, '#8a5525', true).setOrigin(
      0.5,
    );
    const secondsLabel = this.makeText(scene, 915, 72, '秒', 12, '#8a6b46').setOrigin(
      0.5,
    );

    const shopButton = new RoundedButton(
      scene,
      1129,
      55,
      218,
      54,
      '猫咪商店',
      onOpenShop,
      { fillColor: 0xd96f49, hoverColor: 0xeb825b, strokeColor: 0x8e412f },
    );

    // Keep transient combo feedback clear of the centered cat and launcher.
    this.comboText = this.makeText(scene, 1040, 112, '', 22, '#fff3bf', true)
      .setOrigin(0.5)
      .setStroke('#174f4d', 4)
      .setVisible(false);

    const hintBackdrop = scene.add.graphics();
    hintBackdrop.fillStyle(0x062e35, 0.62);
    hintBackdrop.fillRoundedRect(444, 670, 392, 36, 18);
    this.hintText = this.makeText(
      scene,
      640,
      679,
      '点击水面 · 锁定角度并发射渔网',
      16,
      '#fff8df',
      true,
    ).setOrigin(0.5, 0);

    this.add([
      topBackdrop,
      walletPanel,
      objectivePanel,
      timePanel,
      this.walletText,
      this.roundText,
      this.levelText,
      this.targetText,
      progressTrack,
      this.progressFill,
      this.timeText,
      secondsLabel,
      shopButton,
      hintBackdrop,
      this.hintText,
      this.comboText,
    ]);
  }

  public updateState(state: HudState): void {
    this.walletText.setText(`钱包 ${state.walletCoins}`);
    this.roundText.setText(`本局 ${state.roundCoins}`);
    this.levelText.setText(`第 ${state.level} 关  ·  目标金币`);
    this.targetText.setText(`${state.roundCoins} / ${state.targetCoins}`);
    this.timeText.setText(String(Math.max(0, Math.ceil(state.secondsLeft))));
    this.timeText.setColor(state.secondsLeft <= 10 ? '#c94f3d' : '#8a5525');

    const progress = Phaser.Math.Clamp(state.roundCoins / state.targetCoins, 0, 1);
    this.progressFill.setScale(progress, 1);

    const hasCombo = state.combo >= 2;
    this.comboText.setVisible(hasCombo);
    if (hasCombo) {
      this.comboText.setText(`${state.combo} 连击！`);
    }
  }

  public setHint(text: string): void {
    this.hintText.setText(text);
  }

  private makePanel(
    scene: Phaser.Scene,
    x: number,
    y: number,
    width: number,
    height: number,
    color: number,
  ): Phaser.GameObjects.Graphics {
    const panel = scene.add.graphics();
    panel.fillStyle(0x102f30, 0.13);
    panel.fillRoundedRect(x + 2, y + 3, width, height, 16);
    panel.fillStyle(color, 0.94);
    panel.fillRoundedRect(x, y, width, height, 16);
    panel.lineStyle(2, 0x276d68, 0.38);
    panel.strokeRoundedRect(x, y, width, height, 16);
    return panel;
  }

  private makeText(
    scene: Phaser.Scene,
    x: number,
    y: number,
    text: string,
    fontSize: number,
    color: string,
    bold = false,
  ): Phaser.GameObjects.Text {
    return sharpenText(
      scene.add.text(x, y, text, {
        color,
        fontFamily: FONT_FAMILY,
        fontSize: `${fontSize}px`,
        fontStyle: bold ? 'bold' : 'normal',
      }),
    );
  }
}
