# CatCast 生成素材记录

> 批次：2026-07-20 / `v1` 视觉探索批次  
> 生成方式：Codex 内置 Imagegen 参考图模式  
> 风格锚点：`art-source/inbox/` 中用户提供的橘猫、河岸、鱼与 UI 参考图

## 产物结构

- `art-source/characters/cats/<id>/`：带纯品红键色背景的生成源图，保留用于重新抠图。
- `art-source/backgrounds/riverbank-day/`：无角色、鱼、网和 UI 的河岸场景源图。
- `art-source/fish/<id>/`、`art-source/tools/`、`art-source/environment/props/`：鱼、发射器和木质操作台的键色生成源图。
- `art-source/processed/public-master-archive/assets/v1/`：抠图后的 RGBA 透明母版归档，不进入生产包。
- `public/assets/v1/cats/<id>/*-game-v1.webp`：统一到 1024×1024、脚底基线 `y=940` 的运行时透明 WebP。
- `art-source/processed/unused-runtime-archive/assets/v1/backgrounds/riverbank-day/riverbank-day-v1.webp`：历史 1280×720 背景，已由 v2 2K 背景替换。
- `public/assets/v1/fish/`：统一朝右的三类透明鱼素材；向左游动由 Phaser 水平翻转。
- `public/assets/v1/tools/net-launcher/`、`public/assets/v1/props/fishing-platform/`：透明捕鱼装置和操作台。
- `public/assets/v1/cats/catalog.json`：品种、展示名、能力主题和资源路径清单。

## 通用角色提示词

以下中文说明是实际生成提示的可复用版本；生成时使用对应参考图并转写为详细英文提示，以提高构图稳定性。

```text
为原创 PC 网页游戏 CatCast 生成单只全身猫咪角色立绘。严格沿用参考图的儿童绘本式数字水粉风格：柔和可见的笔触、温暖深棕描边、大而有神的眼睛、圆润友善的轮廓、青绿色捕鱼队服装与少量橄榄绿点缀。角色采用轻微 3/4 正面站姿或坐姿，完整显示耳朵、尾巴和双脚，脚底在同一水平线上，适合游戏角色选择和后续动画拆分。只画一个角色，不画渔网、鱼竿、地面阴影、场景、文字、标志或 UI。背景必须是完全均匀的 #ff00ff 纯品红键色，不允许渐变、纹理、阴影或其他物体。正方形画布，角色居中并保留安全边距。
```

### 品种变化词

- `mikan` / 蜜柑：橘色虎斑，青绿色渔夫帽与背心，橄榄绿围巾、鱼形帽饰和小鱼挂件；亲切、均衡的默认队长体型。
- `abyssinian` / 阿比：阿比西尼亚猫，红褐色 ticking 毛、巨大直立耳、修长四肢与长尾；青绿色背心和小鱼徽章，体现敏捷和收线速度。
- `american-shorthair` / 银浪：银黑经典虎斑美国短毛猫，宽胸、结实体型、清晰额头 M 纹；青绿色背心和围巾，体现稳定连击。
- `british-shorthair-blue` / 时芽：蓝灰色英国短毛猫，圆脸、短耳、琥珀眼、敦实体型；叶片形青绿计时挂坠，体现刷新或延长关卡时间。
- `british-shorthair-golden` / 金栗：英短金渐层，金色 shaded 毛、圆脸和绿色眼睛；金色鱼形挂件，体现金币倍率。
- `lihua` / 山纹：中华狸花猫，棕黑鱼骨纹、清晰额头 M 纹、黄绿色眼睛、运动型体格与长尾；鱼和叶片徽章，体现稀有鱼运气。
- `ragdoll` / 云团：布偶猫，奶油长毛、重点色面罩、湛蓝眼睛与蓬松尾巴；体现扩大网口。
- `siamese` / 暹夜：暹罗猫，修长体型、大耳、深色重点色和蓝眼睛；体现慢速精准瞄准。
- `maine-coon` / 松塔：缅因猫，大体型、耳尖毛簇、浓密鬃毛与长尾；体现强力绞盘。
- `calico` / 花火：三花猫，橙、黑、白三色清晰分区；体现幸运双倍金币。

## 河岸背景提示词

```text
为原创 PC 网页游戏 CatCast 绘制一张明亮治愈的 16:9 横版河岸关卡背景，沿用参考图的儿童绘本式数字水粉风格。上方约 30% 是浅蓝天空、柔和云朵、远山、圆润树木与黄绿色草岸，水平岸线约位于 y=250/720；下方约 65% 是清澈的蓝绿色水下区域，带柔和深浅层次、少量石头和水草，但中央大面积保持低细节，供鱼、渔网与特效活动。禁止出现猫、鱼、捕鱼工具、按钮、HUD、文字、水印或边框。画面必须可直接作为 1280×720 游戏背景。
```

## 鱼、发射器与操作台提示词

```text
为 CatCast 生成单条朝右的侧视游戏鱼角色，沿用已确认的儿童绘本数字水粉风格、暖深棕轮廓和清晰大眼睛。根据类型分别设计：圆润浅蓝普通鱼、细长珊瑚红快速鱼、明亮琥珀金稀有鱼。完整显示所有鱼鳍和尾巴，轮廓在蓝绿色水中必须清晰。只画一条鱼，不画水、气泡、阴影、文字或 UI；使用完全均匀的 #ff00ff 键色背景。
```

```text
为 CatCast 生成一台猫咪双爪可握持的正面捕鱼网发射器：横向青绿色软质握把、木质圆形旋转轴、中央木质机身、侧面卷绳器、朝正下方的炮口和收纳状态圆网。保持儿童绘本数字水粉风，结构清晰、上下轴线严格居中，适合围绕顶部轴心左右旋转。禁止出现猫、鱼、场景、文字和 UI；使用完全均匀的 #ff00ff 键色背景。
```

```text
生成一个独立的河岸木质捕鱼操作台：三块蜂蜜色宽木板、圆润前沿、两个短支架、青绿色绳结和中央发射器安装孔。侧视带轻微 3/4 透视，顶面必须形成明确的猫咪脚底基线，前沿略伸到河水上方。禁止出现猫、鱼、水、草、发射器、阴影、文字和 UI；使用完全均匀的 #ff00ff 键色背景。
```

## 透明与规格处理

Imagegen 本批次采用纯 `#ff00ff` 键色背景生成，再使用 Imagegen skill 自带的 `remove_chroma_key.py` 去色并导出透明 PNG。之后统一裁切透明包围盒、等比缩放、水平居中，并将十只猫的脚底对齐到 1024×1024 画布的 `y=940`；运行时导出透明 WebP，保留 PNG 母版供后续制作动画帧。

已检查：十张游戏版猫咪图片均为 1024×1024，四角 alpha 为 0，角色没有残留纯品红像素。鱼素材统一为 384×192，发射器为 512×512。生成图仍应在正式上线前进行一次人工边缘、服装一致性和品种特征验收。

发射器母版保留了完整收纳网兜，游戏中只裁切显示握把与机身；实际伸出、碰撞和回收的网由 `FishingTool` 独立绘制和移动，避免画面出现两个同时存在的网。

---

## 2026-07-21 / `v2` 清晰度与内容扩展批次

生成方式：Codex 内置 Imagegen（参考图生成模式），没有使用 CLI/API fallback。透明素材先生成在完全均匀的 `#ff00ff` 键色背景，再使用 skill 自带 `remove_chroma_key.py` 执行 soft matte、despill 和 `edge-contract=1`。生成源图保存在 `art-source/generated/v2/`，PNG 母版保存在 `art-source/processed/`，`public/assets/v2/` 只保留实际运行 WebP。

风格参考：

- 鱼：`art-source/processed/public-master-archive/assets/v1/fish/blue-fish/fish-blue-fish-master-v1.png`
- 宝物/杂物：上述蓝鱼与 `art-source/processed/public-master-archive/assets/v1/tools/net-launcher/net-launcher-master-v1.png`
- 新版发射器：旧版发射器与用户提供的 `art-source/inbox/zzz.png`

### 最终产物

- 新鱼：`koi`、`puffer`、`catfish`
- 宝物：`message-bottle`、`treasure-chest`
- 杂物：`seaweed`、`old-boot`
- 背景：`public/assets/v2/backgrounds/riverbank-day/riverbank-day-game-v2.webp`（2560×1440）
- 工具：`public/assets/v2/tools/net-launcher/net-launcher-base-game-v2.webp` 与 `net-launcher-barrel-game-v2.webp`
- 阿比服装动作：`public/assets/v2/cats/abyssinian/<skin>/`（商店 `idle` 与实战 `gameplay-*`）

阿比四套服装没有重新生成角色，而是严格使用用户原稿：`zzz.png` 对应 `forest-ranger`，并作为购买阿比品种即附带的默认服装；同批 `(1)`、`(2)`、`(4)` 分别对应 `coral-dream`、`river-scout`、`moonlight-tide`。每张 2×2 设计稿确定性拆为 `idle`、`cast`、`celebrate`、`catch`，并额外导出移除大网圈/鱼的 `gameplay-*` 发射器友好帧。实战待机与收网引用 `catch` 双爪操纵帧，让原稿中的短操纵杆直接对齐绞盘轴心；发射引用 `cast`，高价值捕获和过关引用 `celebrate`。完整 PNG 动作母版保存在 `art-source/processed/v2/cats/`；生产目录只保留商店 idle 以及实战实际引用的 cast/catch/celebrate。全部 gameplay 帧在 512×660 画布内统一 alpha 基线 `y=650`，月潮抛网帧使用独立左边距以保留完整尾巴。处理脚本是 `tmp/process_abyssinian_actions.py`。

### 2K 河岸背景最终提示词

```text
Create a polished high-resolution 16:9 PC game background for CatCast, using the attached riverbank scene as the exact art-direction and composition reference. Preserve the same clean side-on layout: bright cyan sky and soft painterly clouds in the upper third, a lush flowered grassy riverbank with rounded stones at the waterline near y=40% of frame, and a large clear turquoise underwater play area extending to a detailed pebble riverbed. Refine every leaf, stone, water caustic, ray, bubble and color transition for crisp 2K display while keeping a gentle premium storybook mobile-game illustration style, smooth painterly edges, no pixel art and no harsh outlines. Keep the central bank and underwater middle relatively uncluttered so gameplay characters, launcher, fish and UI remain readable. No cat, no platform, no launcher, no fish, no treasure, no text, no logo, no UI. Edge-to-edge scene, no border, no letterboxing. Final composition must be 16:9 landscape and safe to center-crop to 2560x1440.
```

生成源图为 1672×941，使用高质量 Lanczos 中心适配到 2560×1440，并以 quality 95 WebP 输出；处理脚本是 `tmp/process_background_v2.py`。

### 新鱼最终提示词组

三张鱼分别单独调用 Imagegen；以下为共享提示与三条主体差异，均以现有蓝鱼作为“只参考质感、不修改原图”的 Image 1：

```text
Use case: stylized-concept
Asset type: high-resolution 2D game catchable sprite
Scene/backdrop: perfectly flat solid #ff00ff chroma-key background for local background removal.
Style/medium: premium hand-painted casual-game illustration matching the reference finish; crisp dark warm outline; finely layered texture; smooth non-pixelated edges.
Composition/framing: one subject centered, side profile facing right, fully visible, generous even padding, no cropping.
Lighting/mood: soft cheerful daylight highlights.
Constraints: one fish only; uniform #ff00ff backdrop with no shadow, gradient, texture, floor or reflection; do not use #ff00ff in subject; no text, bubbles, water, border, watermark or extra props.

koi: friendly plump red-and-ivory koi, vermilion patches, pearly scales, elegant short fins and one expressive amber eye.
puffer: cheerful round golden-yellow pufferfish, soft short rounded spines, teal spots, tiny fins and a cautious expression.
catfish: cute long turquoise river catfish, pale cream belly, two elegant whiskers, broad head and an expressive olive-brown eye.
```

### 宝物与负面物最终提示词组

四张素材分别单独调用 Imagegen；共享要求如下：

```text
Use case: stylized-concept
Asset type: high-resolution 2D CatCast game catchable sprite
Input images: current launcher and blue fish are material, outline and painterly finish references only.
Scene/backdrop: perfectly flat solid #ff00ff chroma-key background for local background removal.
Style/medium: premium hand-painted cozy casual-game illustration, tactile material detail, dark warm outline, smooth non-pixelated edges and a silhouette readable at small size.
Composition/framing: one isolated subject centered, fully visible, generous padding, no cropping.
Constraints: uniform #ff00ff background with no shadow, gradient, floor, reflection or texture; no text, water scene, bubbles, border, logo, watermark or extra props.

message-bottle: chunky opaque pale-aqua stylized bottle, cork wrapped with twine, visible rolled parchment and two small brass charms.
treasure-chest: rounded cedar chest in three-quarter view, teal enamel corner plates, brass lock, lid slightly open with large gold coins and contained golden glow.
seaweed: dense tangled olive/deep-teal riverweed clump, roots wrapped around a small stone and frayed rope, heavy and troublesome rather than frightening.
old-boot: funny waterlogged chestnut ankle boot, teal patched toe, loose lace and two rounded barnacles.
```

### 新版发射器最终提示词

```text
Use case: stylized-concept
Asset type: high-resolution 2D game prop sprite for a pivoting net launcher
Input images: old CatCast launcher is the material reference; zzz.png establishes the cozy world and paw-sized ergonomics.
Primary request: redesign it as a clearly cat-operated spring-and-winch net cannon, refined and mechanically readable while remaining friendly and original.
Subject: front-facing upright device with a wide padded teal T-grip, brass-and-cedar aiming pivot, layered teal enamel barrel, visible rope spool, right-side crank, brass status studs and an open reinforced lower muzzle; no built-in net or loose cable.
Style/medium: premium hand-painted cozy casual-game illustration with tactile wood grain, braided rope, brushed teal enamel, warm brass and crisp dark-warm outline.
Composition/framing: one centered upright device, full silhouette, generous padding; grip near upper 18%, pivot near 29%, muzzle near lower 86%.
Scene/backdrop: perfectly flat solid #ff00ff chroma-key background.
Constraints: no cat, paws, net, projectile, water, platform, text, numbers, UI, floor, shadow, reflection, logo or watermark; do not use #ff00ff in the subject.
```

---

## 2026-07-21 / `v3` 猫咪—发射器操作骨架

本批次解决“猫咪和机器像两个独立物体”的问题。运行时不再按猫脚底对齐动作，而是让角色帧、固定控制组件和旋转炮管共享同一个 `machinePivot`。共为 9 个品种和阿比西尼亚 4 套服装制作 13 套操作配置，每套包含 6 张独立关键姿态：

| 动作 | 触发条件 | 交互重点 |
|---|---|---|
| `ready` | 发射器自动摆动、等待点击 | 双爪稳定握住 T 形把手，只有围绕轴心的极轻呼吸 |
| `cast` | 点击后 155ms 蓄力以及渔网伸出 | 身体前压、扣动/推压控制件，随后炮管产生短促后坐 |
| `reel` | 普通鱼或中低阻力物体回收 | 重心后移并持续稳住绞盘，不让手爪脱离控制件 |
| `strain` | 回收阻力 `>= 1.9`，包括宝箱、海草和旧雨靴 | 双脚分开、肩背发力，循环幅度比普通收网更明显 |
| `miss` | 空网，或低价值杂物完成结算 | 耳朵、眉眼与身体表现失落；机器保持可见，短暂停顿后复位 |
| `celebrate` | 传奇鱼、宝箱、幸运双倍或过关 | 一爪继续接触设备，另一爪庆祝；不会隐藏机器或闪回待机帧 |

关键姿态之外还按品种设置低幅 motion profile：阿比/狸花/三花反应更敏捷，英短蓝/布偶更从容，暹罗幅度最小且瞄准更稳，缅因发力幅度最大但节奏更沉。所有补间都只围绕控制盘轴心缩放或旋转，不允许平移 socket，因此个性差异不会换来手爪滑脱。

### 身份保真与阿比素材

- `abyssinian:forest-ranger` 以用户的 `art-source/inbox/zzz.png` 为角色身份锚点；六个新姿态必须保留大耳、眼型与绿色眼妆、叶饰头带、米白衬衫、绿色分层裙、腰带与小包。
- `river-scout`、`coral-dream`、`moonlight-tide` 分别沿用同批用户原稿的五官和完整服装，不把服装属性混入品种能力。
- 其他品种分别锁定原有毛色、体型、面部比例、制服和挂件，而不是套用同一只猫换色。

### 动作母图提示模板

```text
Use case: identity-preserve 2D game animation key poses.
Use the supplied cat image as the strict identity and costume reference and the CatCast launcher images as the mechanical design reference. Create one 1536x1024 sheet with exactly six complete 512x512 cells in a clean 3x2 order: ready, cast/trigger, light reel, heavy reel/strain, miss, celebrate. Preserve the character's breed anatomy, face, markings, makeup, outfit, accessories and color placement. In every pose the paws must physically wrap the padded teal T-grip, control hub or crank; elbows, shoulders, spine, feet and tail must show a believable force chain. Celebration keeps one paw in contact with the machine. Do not reuse a neutral standing pose. No hand net, fish, platform, UI, text, grid or watermark. Perfectly flat solid magenta chroma background with generous cell padding.
```

部分初稿把整台炮身烘焙进角色帧，会与运行时旋转炮管重复。因此正式运行帧还执行一次 `precise-object-edit`：保留猫、爪位、T 形握把和正面控制盘，移除长炮身、炮口、立柱、落地底座与大型卷轴壳，再自然补全被遮挡的腹部、衣摆和腿。源图分别保存在：

```text
art-source/generated/v3/operator-sheets/
art-source/generated/v3/operator-overlays/
art-source/processed/v3/operator-sheets-alpha/
```

珊瑚轻歌的 `strain` 初稿因前臂遮挡漏画控制盘。第二次生成式局部修改会重绘整表，未采用；最终 `v3b` 使用同一张净化表内的控制盘做确定性局部合成，只改左下格 `(172,150)–(409,290)`，并把原双爪/前臂重新压到圆盘上层，其余五格保持零像素变化。缅因 `miss` 的漏盘也使用同表已审核圆盘补齐。这样修复的是机械连续性，不改变角色身份。

运行时 78 张透明 WebP 与逐配置 socket 数据位于：

```text
public/assets/v3/cats/<breed>/<skin>/<action>.webp
public/assets/v3/cats/<breed>/<skin>/rig.json
src/data/operatorProfiles.generated.ts
```

`tmp/process_operator_sheets_v3.py` 负责色键、切帧、控制盘轴心识别、人工 socket 覆盖、WebP 输出和 TypeScript 数据生成。每个动作都以自己的控制盘中心作为图片 origin，再统一吸附到游戏世界 `(640, 205)`；动作切换不再依赖浏览器像素或猫脚底位置。脚底由该主轴反向校准到操作台前沿，避免角色悬空或踩进水面。

旋转炮管单独生成并去掉了 T 把、正面控制盘、卷轴与曲柄，只保留铰链颈、蓝绿炮筒和黄铜炮口：

```text
art-source/generated/v3/tools/net-launcher-barrel-runtime-v3.png
public/assets/v3/tools/net-launcher/net-launcher-barrel-runtime-v3.webp
```

Phaser 使用 origin `(0.5, 0.089)`、显示尺寸 `112×168`，保留母图 2:3 比例，不再横向拉宽成独立的矮胖道具。炮管在角色操作层后方旋转，绳索与渔网在前方移动，从而只有一个可见炮管，同时保持猫爪覆盖关系自然。

---

## 2026-07-21 / `v4` 侧坐操作台与偏置炮塔

`v3` 虽然把手爪和机器对齐到了同一轴心，但正面站姿仍会让炮管从双腿之间向下延伸，视觉上像“炮口在裆部”。`v4` 改用两级机械关系：猫咪侧坐在控制轮左后方，身体、骨盆、后腿和尾巴全部离开炮管中线；控制轮通过一根短传动杆连接木台中央的独立旋转炮塔。

- 控制轮世界坐标：`(600, 220)`
- 炮塔世界坐标：`(640, 270)`
- 运行炮管显示尺寸：`88×132`
- 顶部 HUD 视觉安全线：`y=100`（比 HUD 实际下沿额外留 6 像素）
- 角色视觉底线：`y=315`
- 每套角色显示尺寸：`185–226`，按品种体型和安全区分别锁定

场景层级为木台 `15`、传动杆 `18`、炮管 `19`、猫咪与控制轮 `20`、绳索/渔网 `24`。因此猫爪始终压在手轮上方，炮管却可以在其右前方独立摆动，不会穿过裙摆、腹部或腿部。

### 生成方式与产物

本批全部使用 Codex 内置 Imagegen 的参考图编辑模式生成，没有使用 CLI/API fallback。每张源图为 `1536×1024` 的 3×2 六格动作表，背景统一规整为纯 `#ff00ff`；随后使用 Imagegen skill 自带的 `remove_chroma_key.py` 执行 `border` 自动取色、soft matte、despill，再导出 78 张透明 WebP。

```text
art-source/generated/v4/operator-seated-sheets/
art-source/processed/v4/operator-seated-sheets-alpha/
public/assets/v4/cats/<breed>/<skin>/<action>.webp
public/assets/v4/cats/<breed>/<skin>/rig.json
src/data/operatorProfiles.generated.ts
```

`tmp/process_operator_seated_sheets_v4.py` 负责切帧、透明处理、HUD/木台安全区计算、WebP 输出和 TypeScript 数据生成。78 个控制轮 socket 已逐帧视觉复核并冻结在脚本中，避免重复构建时自动识别器逐渐漂向猫爪、纽扣或服装饰品。蜜柑 `miss` 与河流侦察员 `strain` 的两处误识别使用人工审定坐标修正，其余 76 帧直接通过。

### 六状态触发语义

| 动作 | 游戏触发 | 姿态设计 |
|---|---|---|
| `ready` | 自动瞄准与等待点击 | 稳定侧坐，双爪轻扶手轮，呼吸幅度最低 |
| `cast` | 155ms 蓄力与渔网发射 | 身体前压，肩肘带动双爪推轮，炮管单独后坐 |
| `reel` | 普通回收 | 重心后移，一爪稳轮、一爪持续收线 |
| `strain` | 高阻力鱼、宝箱、海草或旧靴 | 后仰发力，脊柱、肩肘和后腿形成连续受力线 |
| `miss` | 空网或低价值杂物结算 | 耳朵与眉眼失落，但至少一爪仍留在控制器上 |
| `celebrate` | 传奇鱼、宝箱、幸运双倍或过关 | 一爪举起庆祝，另一爪保留设备接触，不切回站立照 |

### 最终共享提示词

以下提示词作为 13 套动作表的共享骨架；每次调用都会额外加入对应品种的毛色、体型、五官、妆造、服装和配饰锁定描述。`abyssinian:forest-ranger` 继续以用户的 `art-source/inbox/zzz.png` 为最高优先级身份参考。

```text
Use case: identity-preserving 2D game animation key-pose sheet.
Create one exact 1536x1024 sprite sheet with a clean 3x2 layout and exactly six complete 512x512 cells in this order: ready, cast/trigger, light reel, heavy reel/strain, miss, celebrate.

Preserve the supplied character's breed anatomy, face proportions, eye shape and makeup, fur markings, outfit construction, accessories, hairstyle/headwear and exact color placement. Redesign only the pose and body mechanics.

In every cell the cat is elegantly side-seated or in a low seated working pose. The hips, pelvis, tucked hind legs and tail must stay clearly on the left or back-left side. Place a compact teal-and-brass circular hand-control hub at the cat's right-front side, outside the pelvis and never between the legs. Both paws operate the padded horizontal grip or hub during ready/cast/reel/strain. Miss and celebrate keep at least one paw physically touching the control. Show believable force transfer through paws, elbows, shoulders, spine and planted/tucked hind legs.

The control is only a compact hand wheel and short grip. Do not draw a long cannon, muzzle, barrel, launcher pedestal, floor mount, platform, fish, water, scenery, UI, text, labels, borders or grid. Do not make the character stand astride or sit on the device. No object may emerge from the crotch or pass between the legs.

Premium polished cozy storybook casual-game illustration, smooth high-resolution painterly edges, crisp readable silhouette, no pixel art. Every figure is fully visible with generous padding inside its own cell. Perfectly uniform solid #ff00ff chroma background with no shadow, gradient, floor, texture or reflection; do not use #ff00ff in the subject.
```

美短 `strain` 首版漏画控制轮，最终使用局部精确修订版 `american-shorthair-operator-seated-sheet-v4b.png`，只补回该动作的圆盘和爪位，其余五格身份与构图保持不变。森林猎手的六帧继续保留 `zzz.png` 中的大耳、绿色眼妆与黑色眼线、叶果头巾、米白卷袖上衣、绿色分层裙、腰带和工具袋；河流侦察、珊瑚轻歌、月潮薄纱也各自保留原有五官与完整服装，不互相混用。
