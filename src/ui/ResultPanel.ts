import Phaser from 'phaser';

import { sharpenText } from '../config/display';
import { RoundedButton } from './RoundedButton';

export interface RoundResultView {
  readonly passed: boolean;
  readonly level: number;
  readonly coins: number;
  readonly targetCoins: number;
  readonly caughtCount: number;
  readonly maxCombo: number;
  readonly bestScore: number;
}

export interface ResultPanelCallbacks {
  readonly onPrimary: () => void;
  readonly onOpenShop: () => void;
}

const FONT_FAMILY = '"Microsoft YaHei", "PingFang SC", sans-serif';

export class ResultPanel extends Phaser.GameObjects.Container {
  private readonly titleText: Phaser.GameObjects.Text;
  private readonly summaryText: Phaser.GameObjects.Text;
  private readonly statsText: Phaser.GameObjects.Text;
  private readonly bestText: Phaser.GameObjects.Text;
  private readonly primaryButton: RoundedButton;

  public constructor(scene: Phaser.Scene, callbacks: ResultPanelCallbacks) {
    super(scene, 0, 0);
    scene.add.existing(this);
    this.setDepth(2500);

    const backdrop = scene.add
      .rectangle(640, 360, 1280, 720, 0x06232a, 0.72)
      .setInteractive();
    backdrop.on(
      Phaser.Input.Events.POINTER_DOWN,
      (
        _pointer: Phaser.Input.Pointer,
        _localX: number,
        _localY: number,
        event: Phaser.Types.Input.EventData,
      ) => event.stopPropagation(),
    );

    const shadow = scene.add.graphics();
    shadow.fillStyle(0x00171b, 0.3);
    shadow.fillRoundedRect(386, 151, 520, 430, 34);

    const panel = scene.add.graphics();
    panel.fillStyle(0xfff8e7, 1);
    panel.fillRoundedRect(380, 143, 520, 430, 34);
    panel.lineStyle(4, 0x2d7770, 0.9);
    panel.strokeRoundedRect(380, 143, 520, 430, 34);

    this.titleText = sharpenText(
      scene.add.text(640, 183, '', {
        color: '#174f4d',
        fontFamily: FONT_FAMILY,
        fontSize: '38px',
        fontStyle: 'bold',
      }),
    ).setOrigin(0.5);
    this.summaryText = sharpenText(
      scene.add.text(640, 232, '', {
        align: 'center',
        color: '#61736e',
        fontFamily: FONT_FAMILY,
        fontSize: '17px',
      }),
    ).setOrigin(0.5);

    const statsPanel = scene.add.graphics();
    statsPanel.fillStyle(0xe8f4ea, 1);
    statsPanel.fillRoundedRect(430, 270, 420, 142, 22);
    statsPanel.lineStyle(2, 0x73a69d, 0.45);
    statsPanel.strokeRoundedRect(430, 270, 420, 142, 22);

    this.statsText = sharpenText(
      scene.add.text(640, 295, '', {
        align: 'center',
        color: '#245f5b',
        fontFamily: FONT_FAMILY,
        fontSize: '20px',
        fontStyle: 'bold',
        lineSpacing: 10,
      }),
    ).setOrigin(0.5, 0);
    this.bestText = sharpenText(
      scene.add.text(640, 435, '', {
        color: '#9a642c',
        fontFamily: FONT_FAMILY,
        fontSize: '16px',
      }),
    ).setOrigin(0.5);

    this.primaryButton = new RoundedButton(
      scene,
      530,
      516,
      190,
      50,
      '',
      callbacks.onPrimary,
      { fillColor: 0x2a8a74, hoverColor: 0x36a088 },
    );
    const shopButton = new RoundedButton(
      scene,
      750,
      516,
      190,
      50,
      '去猫咪商店',
      callbacks.onOpenShop,
      { fillColor: 0xd6784d, hoverColor: 0xe78b60, strokeColor: 0x874730 },
    );

    this.add([
      backdrop,
      shadow,
      panel,
      this.titleText,
      this.summaryText,
      statsPanel,
      this.statsText,
      this.bestText,
      this.primaryButton,
      shopButton,
    ]);
    this.setVisible(false);
  }

  public open(result: RoundResultView): void {
    this.titleText
      .setText(result.passed ? '过关啦！' : '再试一次吧')
      .setColor(result.passed ? '#237d68' : '#b45d3f');
    this.summaryText.setText(
      result.passed
        ? `第 ${result.level} 关目标达成，金币已经存入钱包`
        : `还差 ${Math.max(0, result.targetCoins - result.coins)} 金币达到本关目标`,
    );
    this.statsText.setText(
      `本局金币  ${result.coins} / ${result.targetCoins}\n捕获 ${result.caughtCount} 件  ·  最大连击 ${result.maxCombo}`,
    );
    this.bestText.setText(`本关最佳记录  ${result.bestScore}`);
    this.primaryButton.setLabel(result.passed ? '下一关' : '重新挑战');
    this.setVisible(true);
    this.scene.children.bringToTop(this);
  }

  public close(): void {
    this.setVisible(false);
  }
}
