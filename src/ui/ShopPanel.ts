import Phaser from 'phaser';

import { sharpenText } from '../config/display';
import {
  CAT_DEFINITIONS,
  CAT_SKIN_DEFINITIONS,
  getCatDefinition,
  type CatDefinition,
  type CatSkinDefinition,
} from '../data/cats';
import { PlayerStore, type PlayerSnapshot } from '../systems/PlayerStore';
import { RoundedButton } from './RoundedButton';

type ShopTab = 'breeds' | 'skins';
type ShopItem =
  | { readonly kind: 'breed'; readonly definition: CatDefinition }
  | { readonly kind: 'skin'; readonly definition: CatSkinDefinition };

interface ShopCard {
  readonly root: Phaser.GameObjects.Container;
  readonly background: Phaser.GameObjects.Graphics;
  readonly portrait: Phaser.GameObjects.Image;
  readonly nameText: Phaser.GameObjects.Text;
  readonly metaText: Phaser.GameObjects.Text;
  readonly statusPill: Phaser.GameObjects.Graphics;
  readonly statusText: Phaser.GameObjects.Text;
  item?: ShopItem;
  hovered: boolean;
}

interface ShopTabControl {
  readonly background: Phaser.GameObjects.Graphics;
  readonly label: Phaser.GameObjects.Text;
}

export interface ShopPanelCallbacks {
  readonly onClose: () => void;
  readonly onEquip: (definition: CatDefinition) => void;
  readonly onEquipSkin?: (
    breed: CatDefinition,
    skin: CatSkinDefinition,
  ) => void;
}

const FONT_FAMILY = '"Microsoft YaHei", "PingFang SC", sans-serif';
const ITEMS_PER_PAGE = 6;
const CARD_WIDTH = 208;
const CARD_HEIGHT = 198;

const setHighResolution = <T extends Phaser.GameObjects.Text>(text: T): T =>
  sharpenText(text);

const getRarityLabel = (skin: CatSkinDefinition): string => {
  if (skin.isDefault) {
    return '随品种解锁';
  }

  return skin.rarity === 'epic' ? '典藏服装' : '精选服装';
};

export class ShopPanel extends Phaser.GameObjects.Container {
  private readonly store: PlayerStore;
  private readonly callbacks: ShopPanelCallbacks;
  private readonly walletText: Phaser.GameObjects.Text;
  private readonly sectionHintText: Phaser.GameObjects.Text;
  private readonly pageText: Phaser.GameObjects.Text;
  private readonly toastText: Phaser.GameObjects.Text;
  private readonly cards: ShopCard[] = [];
  private readonly tabs: Record<ShopTab, ShopTabControl>;
  private readonly previousButton: RoundedButton;
  private readonly nextButton: RoundedButton;
  private readonly detailBackground: Phaser.GameObjects.Graphics;
  private readonly detailPortrait: Phaser.GameObjects.Image;
  private readonly detailTypeText: Phaser.GameObjects.Text;
  private readonly detailNameText: Phaser.GameObjects.Text;
  private readonly detailMetaText: Phaser.GameObjects.Text;
  private readonly detailAbilityNameText: Phaser.GameObjects.Text;
  private readonly detailDescriptionText: Phaser.GameObjects.Text;
  private readonly detailRuleText: Phaser.GameObjects.Text;
  private readonly detailActionButton: RoundedButton;
  private readonly unsubscribe: () => void;
  private currentSnapshot: PlayerSnapshot;
  private currentTab: ShopTab = 'breeds';
  private readonly pages: Record<ShopTab, number> = { breeds: 0, skins: 0 };
  private readonly selectedItemIds: Record<ShopTab, string> = {
    breeds: CAT_DEFINITIONS[0].id,
    skins: CAT_SKIN_DEFINITIONS[0].id,
  };
  private skinBreedFilterId = CAT_DEFINITIONS[0].id;

  public constructor(
    scene: Phaser.Scene,
    store: PlayerStore,
    callbacks: ShopPanelCallbacks,
  ) {
    super(scene, 0, 0);
    scene.add.existing(this);
    this.setDepth(3000);

    this.store = store;
    this.callbacks = callbacks;
    this.currentSnapshot = store.snapshot;

    const backdrop = scene.add
      .rectangle(640, 360, 1280, 720, 0x041c24, 0.86)
      .setInteractive({ useHandCursor: false });
    backdrop.on(
      Phaser.Input.Events.POINTER_DOWN,
      (
        _pointer: Phaser.Input.Pointer,
        _localX: number,
        _localY: number,
        event: Phaser.Types.Input.EventData,
      ) => event.stopPropagation(),
    );

    const panelShadow = scene.add.graphics();
    panelShadow.fillStyle(0x001619, 0.42);
    panelShadow.fillRoundedRect(50, 31, 1188, 674, 30);

    const panel = scene.add.graphics();
    panel.fillStyle(0xfffbef, 1);
    panel.fillRoundedRect(42, 22, 1196, 674, 30);
    panel.lineStyle(4, 0x2a726b, 0.92);
    panel.strokeRoundedRect(42, 22, 1196, 674, 30);
    panel.fillStyle(0xeaf3e8, 1);
    panel.fillRoundedRect(46, 26, 1188, 104, {
      tl: 27,
      tr: 27,
      bl: 8,
      br: 8,
    });

    const title = setHighResolution(
      scene.add.text(76, 45, '猫咪收藏屋', {
        color: '#174f4d',
        fontFamily: FONT_FAMILY,
        fontSize: '30px',
        fontStyle: 'bold',
      }),
    );
    const subtitle = setHighResolution(
      scene.add.text(78, 83, '品种决定捕鱼能力 · 服装只改变外观', {
        color: '#58716d',
        fontFamily: FONT_FAMILY,
        fontSize: '14px',
      }),
    );

    const walletChip = scene.add.graphics();
    walletChip.fillStyle(0xfff4d4, 1);
    walletChip.fillRoundedRect(904, 48, 190, 48, 16);
    walletChip.lineStyle(2, 0xdcb879, 0.6);
    walletChip.strokeRoundedRect(904, 48, 190, 48, 16);
    this.walletText = setHighResolution(
      scene.add
        .text(999, 60, '', {
          align: 'center',
          color: '#85552a',
          fontFamily: FONT_FAMILY,
          fontSize: '19px',
          fontStyle: 'bold',
        })
        .setOrigin(0.5, 0),
    );

    const closeButton = new RoundedButton(scene, 1170, 72, 94, 48, '关闭', () => {
      this.close();
    });

    this.add([
      backdrop,
      panelShadow,
      panel,
      title,
      subtitle,
      walletChip,
      this.walletText,
      closeButton,
    ]);

    this.tabs = {
      breeds: this.createTab(142, 153, 166, '猫咪品种', 'breeds'),
      skins: this.createTab(324, 153, 166, '服装衣橱', 'skins'),
    };
    this.sectionHintText = setHighResolution(
      scene.add
        .text(734, 144, '', {
          color: '#67807a',
          fontFamily: FONT_FAMILY,
          fontSize: '13px',
        })
        .setOrigin(1, 0),
    );

    const divider = scene.add.graphics();
    divider.lineStyle(2, 0x9ebdb4, 0.36);
    divider.lineBetween(64, 180, 744, 180);

    const cardXs = [174, 397, 620];
    const cardYs = [292, 508];
    cardYs.forEach((y) => {
      cardXs.forEach((x) => this.createCard(x, y));
    });

    this.previousButton = new RoundedButton(
      scene,
      294,
      659,
      86,
      34,
      '上一页',
      () => this.changePage(-1),
      { fontSize: 13, radius: 11 },
    );
    this.pageText = setHighResolution(
      scene.add
        .text(397, 650, '', {
          color: '#4e6d68',
          fontFamily: FONT_FAMILY,
          fontSize: '14px',
          fontStyle: 'bold',
        })
        .setOrigin(0.5, 0),
    );
    this.nextButton = new RoundedButton(
      scene,
      500,
      659,
      86,
      34,
      '下一页',
      () => this.changePage(1),
      { fontSize: 13, radius: 11 },
    );

    this.detailBackground = scene.add.graphics();
    this.detailPortrait = scene.add
      .image(979, 277, CAT_DEFINITIONS[0].assetKey)
      .setDisplaySize(178, 178);
    this.detailTypeText = setHighResolution(
      scene.add
        .text(790, 201, '', {
          color: '#ffffff',
          fontFamily: FONT_FAMILY,
          fontSize: '12px',
          fontStyle: 'bold',
          backgroundColor: '#2a7b70',
          padding: { left: 10, right: 10, top: 5, bottom: 5 },
        })
        .setOrigin(0, 0.5),
    );
    this.detailNameText = setHighResolution(
      scene.add
        .text(979, 391, '', {
          align: 'center',
          color: '#174f4d',
          fontFamily: FONT_FAMILY,
          fontSize: '27px',
          fontStyle: 'bold',
        })
        .setOrigin(0.5),
    );
    this.detailMetaText = setHighResolution(
      scene.add
        .text(979, 421, '', {
          align: 'center',
          color: '#71817d',
          fontFamily: FONT_FAMILY,
          fontSize: '14px',
        })
        .setOrigin(0.5),
    );
    this.detailAbilityNameText = setHighResolution(
      scene.add.text(800, 451, '', {
        color: '#236b62',
        fontFamily: FONT_FAMILY,
        fontSize: '17px',
        fontStyle: 'bold',
      }),
    );
    this.detailDescriptionText = setHighResolution(
      scene.add.text(800, 480, '', {
        color: '#536864',
        fontFamily: FONT_FAMILY,
        fontSize: '14px',
        lineSpacing: 5,
        wordWrap: { width: 356 },
      }),
    );
    this.detailRuleText = setHighResolution(
      scene.add.text(800, 522, '', {
        color: '#8a6c43',
        fontFamily: FONT_FAMILY,
        fontSize: '12px',
        wordWrap: { width: 356 },
      }),
    );
    this.detailActionButton = new RoundedButton(
      scene,
      979,
      589,
      330,
      48,
      '',
      () => this.handleDetailAction(),
      {
        fillColor: 0x287f73,
        hoverColor: 0x32988a,
        strokeColor: 0x15544e,
        fontSize: 17,
      },
    );

    this.toastText = setHighResolution(
      scene.add
        .text(979, 654, '', {
          align: 'center',
          color: '#9b4e37',
          fontFamily: FONT_FAMILY,
          fontSize: '14px',
          fontStyle: 'bold',
        })
        .setOrigin(0.5)
        .setVisible(false),
    );

    this.add([
      this.tabs.breeds.background,
      this.tabs.breeds.label,
      this.tabs.skins.background,
      this.tabs.skins.label,
      this.sectionHintText,
      divider,
      this.previousButton,
      this.pageText,
      this.nextButton,
      this.detailBackground,
      this.detailPortrait,
      this.detailTypeText,
      this.detailNameText,
      this.detailMetaText,
      this.detailAbilityNameText,
      this.detailDescriptionText,
      this.detailRuleText,
      this.detailActionButton,
      this.toastText,
    ]);

    this.selectedItemIds.breeds = this.currentSnapshot.equippedBreedId;
    this.skinBreedFilterId = this.currentSnapshot.equippedBreedId;
    this.selectedItemIds.skins = this.currentSnapshot.equippedSkinId;
    this.unsubscribe = this.store.subscribe((snapshot) => {
      this.currentSnapshot = snapshot;
      this.refresh();
    });
    this.setVisible(false);
  }

  public get opened(): boolean {
    return this.visible;
  }

  private get selectedItemId(): string {
    return this.selectedItemIds[this.currentTab];
  }

  private set selectedItemId(value: string) {
    this.selectedItemIds[this.currentTab] = value;
  }

  public open(): void {
    this.toastText.setVisible(false);
    this.setVisible(true);
    this.scene.children.bringToTop(this);
    this.refresh();
  }

  public close(): void {
    if (!this.visible) {
      return;
    }

    this.setVisible(false);
    this.callbacks.onClose();
  }

  public override destroy(fromScene?: boolean): void {
    this.unsubscribe();
    super.destroy(fromScene);
  }

  private createTab(
    x: number,
    y: number,
    width: number,
    label: string,
    tab: ShopTab,
  ): ShopTabControl {
    const background = this.scene.add.graphics();
    const hitArea = this.scene.add
      .rectangle(x, y, width, 40, 0xffffff, 0.001)
      .setInteractive({ useHandCursor: true });
    const labelText = setHighResolution(
      this.scene.add
        .text(x, y, label, {
          color: '#4f6c67',
          fontFamily: FONT_FAMILY,
          fontSize: '16px',
          fontStyle: 'bold',
        })
        .setOrigin(0.5),
    );

    hitArea.on(
      Phaser.Input.Events.POINTER_DOWN,
      (
        _pointer: Phaser.Input.Pointer,
        _localX: number,
        _localY: number,
        event: Phaser.Types.Input.EventData,
      ) => {
        event.stopPropagation();
        this.switchTab(tab);
      },
    );
    this.add(hitArea);
    return { background, label: labelText };
  }

  private createCard(x: number, y: number): void {
    const root = this.scene.add.container(x, y);
    const hitArea = this.scene.add
      .rectangle(0, 0, CARD_WIDTH, CARD_HEIGHT, 0xffffff, 0.001)
      .setInteractive({ useHandCursor: true });
    const background = this.scene.add.graphics();
    const portrait = this.scene.add
      .image(0, -43, CAT_DEFINITIONS[0].assetKey)
      .setDisplaySize(104, 104);
    const nameText = setHighResolution(
      this.scene.add
        .text(0, 28, '', {
          align: 'center',
          color: '#174f4d',
          fontFamily: FONT_FAMILY,
          fontSize: '18px',
          fontStyle: 'bold',
        })
        .setOrigin(0.5),
    );
    const metaText = setHighResolution(
      this.scene.add
        .text(0, 52, '', {
          align: 'center',
          color: '#71817d',
          fontFamily: FONT_FAMILY,
          fontSize: '12px',
        })
        .setOrigin(0.5),
    );
    const statusPill = this.scene.add.graphics();
    const statusText = setHighResolution(
      this.scene.add
        .text(0, 79, '', {
          align: 'center',
          color: '#6d5231',
          fontFamily: FONT_FAMILY,
          fontSize: '12px',
          fontStyle: 'bold',
        })
        .setOrigin(0.5),
    );

    const card: ShopCard = {
      root,
      background,
      portrait,
      nameText,
      metaText,
      statusPill,
      statusText,
      hovered: false,
    };

    hitArea.on(Phaser.Input.Events.POINTER_OVER, () => {
      card.hovered = true;
      this.drawCard(card);
    });
    hitArea.on(Phaser.Input.Events.POINTER_OUT, () => {
      card.hovered = false;
      this.drawCard(card);
    });
    hitArea.on(
      Phaser.Input.Events.POINTER_DOWN,
      (
        _pointer: Phaser.Input.Pointer,
        _localX: number,
        _localY: number,
        event: Phaser.Types.Input.EventData,
      ) => {
        event.stopPropagation();
        if (card.item) {
          this.selectedItemId = card.item.definition.id;
          this.refresh();
        }
      },
    );

    root.add([
      background,
      hitArea,
      portrait,
      nameText,
      metaText,
      statusPill,
      statusText,
    ]);
    this.add(root);
    this.cards.push(card);
  }

  private switchTab(tab: ShopTab): void {
    if (tab === this.currentTab) {
      return;
    }

    if (tab === 'skins' && this.currentTab === 'breeds') {
      this.skinBreedFilterId = this.selectedItemIds.breeds;
    }

    this.currentTab = tab;
    const selectedItems = this.getItems();
    if (!selectedItems.some((item) => item.definition.id === this.selectedItemId)) {
      const preferredId =
        tab === 'skins'
          ? (this.currentSnapshot.equippedSkinByBreed[this.skinBreedFilterId] ??
            selectedItems[0].definition.id)
          : this.currentSnapshot.equippedBreedId;
      const preferredIndex = Math.max(
        0,
        selectedItems.findIndex((item) => item.definition.id === preferredId),
      );
      this.selectedItemId = selectedItems[preferredIndex].definition.id;
      this.pages[tab] = Math.floor(preferredIndex / ITEMS_PER_PAGE);
    }
    this.refresh();
  }

  private changePage(direction: -1 | 1): void {
    const pageCount = this.getPageCount();
    this.pages[this.currentTab] = Phaser.Math.Clamp(
      this.pages[this.currentTab] + direction,
      0,
      pageCount - 1,
    );
    const firstItem = this.getVisibleItems()[0];
    if (firstItem) {
      this.selectedItemId = firstItem.definition.id;
    }
    this.refresh();
  }

  private getItems(): readonly ShopItem[] {
    return this.currentTab === 'breeds'
      ? CAT_DEFINITIONS.map((definition) => ({
          kind: 'breed' as const,
          definition,
        }))
      : CAT_SKIN_DEFINITIONS.filter(
          (definition) => definition.catId === this.skinBreedFilterId,
        ).map((definition) => ({
          kind: 'skin' as const,
          definition,
        }));
  }

  private getPageCount(): number {
    return Math.max(1, Math.ceil(this.getItems().length / ITEMS_PER_PAGE));
  }

  private getVisibleItems(): readonly ShopItem[] {
    const start = this.pages[this.currentTab] * ITEMS_PER_PAGE;
    return this.getItems().slice(start, start + ITEMS_PER_PAGE);
  }

  private getSelectedItem(): ShopItem {
    const items = this.getItems();
    return (
      items.find((item) => item.definition.id === this.selectedItemId) ?? items[0]
    );
  }

  private refresh(): void {
    this.walletText.setText(`金币  ${this.currentSnapshot.walletCoins}`);
    this.refreshTabs();

    const pageCount = this.getPageCount();
    this.pages[this.currentTab] = Phaser.Math.Clamp(
      this.pages[this.currentTab],
      0,
      pageCount - 1,
    );
    const visibleItems = this.getVisibleItems();
    const allItems = this.getItems();

    if (!allItems.some((item) => item.definition.id === this.selectedItemId)) {
      this.selectedItemId = allItems[0].definition.id;
    }

    this.cards.forEach((card, index) => {
      const item = visibleItems[index];
      card.item = item;
      card.root.setVisible(Boolean(item));
      if (item) {
        this.refreshCardContent(card, item);
        this.drawCard(card);
      }
    });

    const page = this.pages[this.currentTab];
    this.pageText.setText(`${page + 1} / ${pageCount}`);
    this.previousButton.setEnabled(page > 0);
    this.nextButton.setEnabled(page < pageCount - 1);
    this.refreshDetail(this.getSelectedItem());
  }

  private refreshTabs(): void {
    (['breeds', 'skins'] as const).forEach((tab) => {
      const active = tab === this.currentTab;
      const control = this.tabs[tab];
      const x = tab === 'breeds' ? 142 : 324;
      control.background.clear();
      control.background.fillStyle(active ? 0x2c8175 : 0xdceae4, 1);
      control.background.fillRoundedRect(x - 83, 133, 166, 40, 13);
      control.background.lineStyle(2, active ? 0x1c625a : 0x9ab8ae, 0.7);
      control.background.strokeRoundedRect(x - 83, 133, 166, 40, 13);
      control.label.setColor(active ? '#fffaf0' : '#4f6c67');
    });

    this.sectionHintText.setText(
      this.currentTab === 'breeds'
        ? '选择品种查看专属技能，能力在下一局生效'
        : `${getCatDefinition(this.skinBreedFilterId).displayName}衣橱 · 服装只改变外观`,
    );
  }

  private refreshCardContent(card: ShopCard, item: ShopItem): void {
    const breed =
      item.kind === 'breed'
        ? item.definition
        : getCatDefinition(item.definition.catId);
    const previewKey = this.getPreviewKey(item);
    card.portrait.setTexture(previewKey).setDisplaySize(104, 104);
    card.nameText.setText(item.definition.displayName);
    card.metaText.setText(item.kind === 'breed' ? breed.breed : breed.displayName);

    const status = this.getCardStatus(item);
    card.statusText.setText(status.label).setColor(status.textColor);
    card.statusPill.clear();
    card.statusPill.fillStyle(status.fillColor, 1);
    card.statusPill.fillRoundedRect(-70, 67, 140, 25, 12);
  }

  private getCardStatus(item: ShopItem): {
    readonly label: string;
    readonly fillColor: number;
    readonly textColor: string;
  } {
    if (item.kind === 'breed') {
      const owned = this.currentSnapshot.ownedBreedIds.includes(item.definition.id);
      const equipped = this.currentSnapshot.equippedBreedId === item.definition.id;
      if (equipped) {
        return { label: '当前品种', fillColor: 0xd9eee5, textColor: '#277260' };
      }
      if (owned) {
        return { label: '已拥有', fillColor: 0xe8eee9, textColor: '#586d67' };
      }
      return {
        label: `${item.definition.price} 金币`,
        fillColor: 0xffefd3,
        textColor: '#8b5a27',
      };
    }

    const breedOwned = this.currentSnapshot.ownedBreedIds.includes(
      item.definition.catId,
    );
    const owned = this.currentSnapshot.ownedSkinIds.includes(item.definition.id);
    const equipped =
      this.currentSnapshot.equippedBreedId === item.definition.catId &&
      this.currentSnapshot.equippedSkinId === item.definition.id;
    if (equipped) {
      return { label: '使用中', fillColor: 0xd9eee5, textColor: '#277260' };
    }
    if (owned) {
      return { label: '已拥有', fillColor: 0xe8eee9, textColor: '#586d67' };
    }
    if (!breedOwned) {
      return { label: '需先解锁品种', fillColor: 0xeee8df, textColor: '#806d58' };
    }
    return {
      label: `${item.definition.price} 金币`,
      fillColor: 0xffefd3,
      textColor: '#8b5a27',
    };
  }

  private drawCard(card: ShopCard): void {
    if (!card.item) {
      return;
    }

    const selected = card.item.definition.id === this.selectedItemId;
    const accentColor = card.item.definition.accentColor;
    card.background.clear();
    card.background.fillStyle(0x173f3d, card.hovered || selected ? 0.16 : 0.09);
    card.background.fillRoundedRect(
      -CARD_WIDTH / 2 + 3,
      -CARD_HEIGHT / 2 + 5,
      CARD_WIDTH,
      CARD_HEIGHT,
      18,
    );
    card.background.fillStyle(selected ? 0xf1f8ef : 0xfffdf7, 1);
    card.background.fillRoundedRect(
      -CARD_WIDTH / 2,
      -CARD_HEIGHT / 2,
      CARD_WIDTH,
      CARD_HEIGHT,
      18,
    );
    card.background.lineStyle(
      selected ? 3 : 2,
      selected ? 0x2a8a74 : accentColor,
      selected ? 1 : card.hovered ? 0.72 : 0.36,
    );
    card.background.strokeRoundedRect(
      -CARD_WIDTH / 2,
      -CARD_HEIGHT / 2,
      CARD_WIDTH,
      CARD_HEIGHT,
      18,
    );
  }

  private refreshDetail(item: ShopItem): void {
    const breed =
      item.kind === 'breed'
        ? item.definition
        : getCatDefinition(item.definition.catId);
    const accentColor = item.definition.accentColor;
    this.detailBackground.clear();
    this.detailBackground.fillStyle(0x173f3d, 0.12);
    this.detailBackground.fillRoundedRect(766, 187, 420, 444, 24);
    this.detailBackground.fillStyle(0xf5f8ed, 1);
    this.detailBackground.fillRoundedRect(760, 181, 420, 444, 24);
    this.detailBackground.lineStyle(3, accentColor, 0.6);
    this.detailBackground.strokeRoundedRect(760, 181, 420, 444, 24);
    this.detailBackground.lineStyle(1, 0x9ab8ae, 0.38);
    this.detailBackground.lineBetween(800, 436, 1140, 436);

    this.detailPortrait
      .setTexture(this.getPreviewKey(item))
      .setDisplaySize(178, 178);
    this.detailNameText.setText(item.definition.displayName);
    this.detailMetaText.setText(
      item.kind === 'breed'
        ? item.definition.breed
        : `${breed.displayName} · ${getRarityLabel(item.definition)}`,
    );

    if (item.kind === 'breed') {
      this.detailTypeText.setText('品种能力').setBackgroundColor('#2a7b70');
      this.detailAbilityNameText.setText(item.definition.abilityName);
      this.detailDescriptionText.setText(item.definition.abilityDescription);
      this.detailRuleText.setText('技能与品种绑定，更换服装不会改变捕鱼数值。');
    } else {
      this.detailTypeText.setText('纯外观服装').setBackgroundColor('#9a693c');
      this.detailAbilityNameText.setText(item.definition.displayName);
      this.detailDescriptionText.setText(item.definition.description);
      this.detailRuleText.setText(
        `穿着后仍使用「${breed.abilityName}」：${breed.abilityDescription}`,
      );
    }

    this.refreshDetailButton(item, breed);
  }

  private refreshDetailButton(item: ShopItem, breed: CatDefinition): void {
    if (item.kind === 'breed') {
      const owned = this.currentSnapshot.ownedBreedIds.includes(item.definition.id);
      const equipped = this.currentSnapshot.equippedBreedId === item.definition.id;
      if (equipped) {
        this.detailActionButton.setLabel('当前使用的品种').setEnabled(false);
      } else if (owned) {
        this.detailActionButton.setLabel('装备这个品种').setEnabled(true);
      } else {
        const affordable = this.currentSnapshot.walletCoins >= item.definition.price;
        this.detailActionButton
          .setLabel(`购买品种 · ${item.definition.price} 金币`)
          .setEnabled(affordable);
      }
      return;
    }

    const breedOwned = this.currentSnapshot.ownedBreedIds.includes(breed.id);
    const owned = this.currentSnapshot.ownedSkinIds.includes(item.definition.id);
    const equipped =
      this.currentSnapshot.equippedBreedId === breed.id &&
      this.currentSnapshot.equippedSkinId === item.definition.id;
    if (!breedOwned) {
      this.detailActionButton.setLabel(`先解锁「${breed.displayName}」`).setEnabled(true);
    } else if (equipped) {
      this.detailActionButton.setLabel('当前使用的服装').setEnabled(false);
    } else if (owned) {
      this.detailActionButton
        .setLabel(`装备${breed.displayName} · ${item.definition.displayName}`)
        .setEnabled(true);
    } else {
      const affordable = this.currentSnapshot.walletCoins >= item.definition.price;
      this.detailActionButton
        .setLabel(`购买服装 · ${item.definition.price} 金币`)
        .setEnabled(affordable);
    }
  }

  private handleDetailAction(): void {
    const item = this.getSelectedItem();
    if (item.kind === 'breed') {
      this.handleBreedAction(item.definition);
    } else {
      this.handleSkinAction(item.definition);
    }
  }

  private handleBreedAction(definition: CatDefinition): void {
    const owned = this.currentSnapshot.ownedBreedIds.includes(definition.id);
    if (!owned) {
      if (!this.store.purchaseBreed(definition.id)) {
        this.showToast('金币不足，完成关卡后再来看看吧');
        return;
      }
      this.showToast(`已解锁品种「${definition.displayName}」及原装造型`);
      return;
    }

    if (this.store.equipBreed(definition.id)) {
      this.callbacks.onEquip(definition);
      this.showToast(`${definition.displayName} 将在下一局启用专属能力`);
    }
  }

  private handleSkinAction(definition: CatSkinDefinition): void {
    const breed = getCatDefinition(definition.catId);
    if (!this.currentSnapshot.ownedBreedIds.includes(breed.id)) {
      this.currentTab = 'breeds';
      this.pages.breeds = Math.floor(
        CAT_DEFINITIONS.findIndex((cat) => cat.id === breed.id) / ITEMS_PER_PAGE,
      );
      this.selectedItemId = breed.id;
      this.showToast(`请先购买品种「${breed.displayName}」`);
      this.refresh();
      return;
    }

    const owned = this.currentSnapshot.ownedSkinIds.includes(definition.id);
    if (!owned) {
      if (!this.store.purchaseSkin(definition.id)) {
        this.showToast('金币不足，这套服装还不能带回家');
        return;
      }
      this.showToast(`已收藏服装「${definition.displayName}」`);
      return;
    }

    if (this.store.equipSkin(definition.id)) {
      if (this.callbacks.onEquipSkin) {
        this.callbacks.onEquipSkin(breed, definition);
      } else {
        this.callbacks.onEquip(breed);
      }
      this.showToast(
        `${breed.displayName} 已换上「${definition.displayName}」，品种能力下局生效`,
      );
    }
  }

  private getPreviewKey(item: ShopItem): string {
    const requestedKey = item.definition.assetKey;
    if (this.scene.textures.exists(requestedKey)) {
      return requestedKey;
    }

    return item.kind === 'skin'
      ? getCatDefinition(item.definition.catId).assetKey
      : CAT_DEFINITIONS[0].assetKey;
  }

  private showToast(message: string): void {
    this.toastText.setText(message).setVisible(true).setAlpha(1);
    this.scene.tweens.killTweensOf(this.toastText);
    this.scene.tweens.add({
      targets: this.toastText,
      alpha: 0,
      delay: 1_900,
      duration: 420,
      onComplete: () => this.toastText.setVisible(false),
    });
  }
}
