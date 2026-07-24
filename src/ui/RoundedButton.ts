import Phaser from 'phaser';

import { sharpenText } from '../config/display';

export interface RoundedButtonOptions {
  readonly fillColor?: number;
  readonly hoverColor?: number;
  readonly disabledColor?: number;
  readonly strokeColor?: number;
  readonly textColor?: string;
  readonly fontSize?: number;
  readonly radius?: number;
}

export class RoundedButton extends Phaser.GameObjects.Container {
  private readonly background: Phaser.GameObjects.Graphics;
  private readonly hitTarget: Phaser.GameObjects.Rectangle;
  private readonly label: Phaser.GameObjects.Text;
  private readonly buttonWidth: number;
  private readonly buttonHeight: number;
  private readonly options: Required<RoundedButtonOptions>;
  private enabled = true;
  private hovered = false;

  public constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    width: number,
    height: number,
    text: string,
    onClick: () => void,
    options: RoundedButtonOptions = {},
  ) {
    super(scene, x, y);
    scene.add.existing(this);

    this.buttonWidth = width;
    this.buttonHeight = height;
    this.options = {
      fillColor: options.fillColor ?? 0x277f7a,
      hoverColor: options.hoverColor ?? 0x32958e,
      disabledColor: options.disabledColor ?? 0x9aaba8,
      strokeColor: options.strokeColor ?? 0x174f4d,
      textColor: options.textColor ?? '#fffaf0',
      fontSize: options.fontSize ?? 20,
      radius: options.radius ?? 14,
    };

    this.background = scene.add.graphics();
    this.hitTarget = scene.add
      .rectangle(0, 0, width, height, 0xffffff, 0.001)
      .setInteractive({ useHandCursor: true });
    this.label = sharpenText(
      scene.add.text(0, 0, text, {
        color: this.options.textColor,
        fontFamily: '"Microsoft YaHei", "PingFang SC", sans-serif',
        fontSize: `${this.options.fontSize}px`,
        fontStyle: 'bold',
      }),
    ).setOrigin(0.5);

    this.add([this.background, this.hitTarget, this.label]);
    this.setSize(width, height);

    this.hitTarget.on(Phaser.Input.Events.POINTER_OVER, () => {
      this.hovered = true;
      this.draw();
    });
    this.hitTarget.on(Phaser.Input.Events.POINTER_OUT, () => {
      this.hovered = false;
      this.draw();
    });
    this.hitTarget.on(
      Phaser.Input.Events.POINTER_DOWN,
      (
        _pointer: Phaser.Input.Pointer,
        _localX: number,
        _localY: number,
        event: Phaser.Types.Input.EventData,
      ) => {
        event.stopPropagation();
        if (this.enabled) {
          onClick();
        }
      },
    );

    this.draw();
  }

  public setLabel(text: string): this {
    this.label.setText(text);
    return this;
  }

  public setEnabled(enabled: boolean): this {
    this.enabled = enabled;
    this.hovered = false;
    if (enabled) {
      this.hitTarget.setInteractive({ useHandCursor: true });
    } else {
      this.hitTarget.disableInteractive();
    }
    this.setAlpha(enabled ? 1 : 0.72);
    this.draw();
    return this;
  }

  private draw(): void {
    const fillColor = this.enabled
      ? this.hovered
        ? this.options.hoverColor
        : this.options.fillColor
      : this.options.disabledColor;

    this.background.clear();
    this.background.fillStyle(0x0e3d3b, 0.16);
    this.background.fillRoundedRect(
      -this.buttonWidth / 2 + 2,
      -this.buttonHeight / 2 + 4,
      this.buttonWidth,
      this.buttonHeight,
      this.options.radius,
    );
    this.background.fillStyle(fillColor, 1);
    this.background.fillRoundedRect(
      -this.buttonWidth / 2,
      -this.buttonHeight / 2,
      this.buttonWidth,
      this.buttonHeight,
      this.options.radius,
    );
    this.background.lineStyle(2, this.options.strokeColor, 0.75);
    this.background.strokeRoundedRect(
      -this.buttonWidth / 2,
      -this.buttonHeight / 2,
      this.buttonWidth,
      this.buttonHeight,
      this.options.radius,
    );
  }
}
