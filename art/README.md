# 星趣学院 · Mac 建模指南

工程用 Blender 4.5.18 LTS 制作。M 系列 Mac 可在[Blender 官方下载目录](https://download.blender.org/release/Blender4.5/)选择带 `macos-arm64.dmg` 的安装包，打开 DMG 后把 Blender.app 拖入「应用程序」。第一次启动按 macOS 提示确认。只修改模型时无需 Node.js 或额外插件。

## 打开工程

在仓库根目录打开 `art/blender`，选择文件。Blender 中按鼠标中键拖动可以离开相机视图。触控板可以拖动右上角的坐标轴旋转。初始视图隐藏了辅助线，点击视图右上方两个重叠圆的「叠加层」按钮可以显示网格、选中轮廓和骨架。在渲染菜单选择「渲染图像」可查看灯光效果。

| 工程 | 建议先改的部分 | 预览 |
| --- | --- | --- |
| [Archipelago.blend](blender/Archipelago.blend) | 10 外墙、11 塔楼与星盘、12 图书馆、13 广场、20–23 四座游戏岛 | [全景](previews/Archipelago.png) · [入口](previews/Academy.png) · [室内](previews/Library.png) |
| [Yize.blend](blender/Yize.blend) | 03 发型和护目镜、04 蓝色校服、05 装备、07 日轮羽翼 | [正面](previews/Yize.png) · [背面](previews/Yize-rear.png) |
| [Maiqi.blend](blender/Maiqi.blend) | 03 发型和头饰、04 紫色校服、05 装备、07 月蝶翼 | [正面](previews/Maiqi.png) · [背面](previews/Maiqi-rear.png) |
| [Together.blend](blender/Together.blend) | 双人跑向城堡的独立镜头，含两套可编辑骨架和星光轨迹 | [双人场景](previews/Together.png) |

![主城堡](previews/Academy.png)

- 场景内有 Atlas、Academy entrance、Reading hall 三台相机。在「场景属性」中切换相机。在大纲里选中物件，按 Tab 进入编辑模式，鼠标指向某个部件按 L 可选中相连的网格。材质使用 Principled BSDF，颜色和金属度可以直接调整。
- 两名角色使用骨骼绑定，披肩与外套通过权重跟随关节。未使用实时布料模拟，也未逐根绑定手指。按空格播放待机。切换到动画工作区，选中 01 集合的骨架，在动作编辑器切换 Idle、Walk、Run、Jump、Cast、Wave、Cheer、Dance、Think、Bow。动作在原地播放，移动由游戏控制。
- 在面部集合中，皮肤、雀斑、眉毛、眼睛和 Mouth 都带形态键。调整 Smile、Think 或 Wonder 时请同步这些对象。Eye.L 和 Eye.R 支持 LookLeft、LookRight、LookUp、LookDown 和各自的 BlinkL 或 BlinkR。预览眨眼时，闭合权重为 b，眼睛上其余表情与视线权重乘以 1 − b，LidArc 设为 4 × b × (1 − b) 以避开眼球。游戏会自动计算这些权重。[伊泽表情](previews/Yize-expressions.png) · [麦琪表情](previews/Maiqi-expressions.png)
- 建议保留角色骨架的 Yize、Maiqi 名称以及十条 NLA 轨道及其名称。导出时会读取各轨道，动作编辑器中暂时预览的动作不会叠加。衣橱的探索配色对应 Blue、Plum 和 Violet 材质。
- `90 ·` 开头的集合存放摄影棚或渲染背景，导出脚本会跳过。新增的普通网格请放在其他集合，并保证集合未被排除。保留角色脚下的原点和模型比例。移动建筑、桥梁或岛屿后请同步修改 [roam.js](../dist/roam.js) 的 ports 和 canWalk。Blender 的 (X, Y, Z) 转到 Three.js 为 (X, Z, −Y)。

## 调整步态与翅膀

- 每个角色有 24 根骨骼。外套前片由 Front.L 和 Front.R 带动，后摆由 Train.L 和 Train.R 带动。移动刺绣网格时请一并检查权重，确保金边紧贴布面。
- 每套 Walk 和 Run 动作循环一圈走两步，第一帧从左脚着地开始。伊泽走路和奔跑一圈的距离分别为 1.02 米、1.94 米，麦琪分别为 1.16 米、2.19 米。修改步幅时请同步 [stride.py](tools/stride.py) 和 [stage.js](../dist/stage.js) 中的步幅数值。导出时动画起点会对齐到零。
- Wing.L 和 Wing.R 控制两侧翅膀。Tip.L 和 Tip.R 的骨骼头是游戏中的翼尖光源。保留 Aurora 材质名和 Dye 顶点色，衣橱才能继续为翼面换色。
- 在仓库根目录运行下面的命令，逐帧检查外套与靴子、手掌与面部、羽翼与披风等容易相交的网格。脚本会列出每组相交次数，供逐帧复查。测试不包含有意重叠的衣内接缝、实时混合动作或两人之间的碰撞。

```sh
/Applications/Blender.app/Contents/MacOS/Blender -b --python-exit-code 1 -P art/tools/check_motion.py
```

## 将修改带回游戏

保存修改，保持文件名不变。直接打开 `scripts/export-mac.command` 并选择要导出的工程，也可在仓库根目录的终端执行以下命令。参数可为 Yize、Maiqi、Archipelago，亦可一次传入多个名字。

```sh
bash scripts/export-mac.command Yize
bash scripts/export-mac.command --check
```

如果安装了 Node.js 22 或更新版本，首次在根目录运行 `npm ci`。导出脚本随后会自动执行游戏模型合批与 Meshopt 压缩，并为群岛生成 `Atlas.glb` 远景和 `Library.glb` 衣橱内景。编辑图书馆时请保留 `Masonry wings` 和 `Reading • ` 开头的对象名称，打包脚本据此提取内景。未安装 Node.js 时仍可直接导出标准 GLB，远景会暂时使用与近景相同的精度，衣橱沿用上次打包的内景。安装 Node.js 后执行 `npm ci` 和 `npm run pack-models` 可同步内景并压缩。重新编辑请使用原始 Blender 文件，游戏 GLB 已合并材质和网格。双人镜头是独立快照，直接编辑游戏角色请打开对应的角色工程。

第一行只更新 `dist/models/Yize.glb`。第二行只检查三份源文件和游戏资产的结构。导出前可先用 Git 保存一份模型版本。若 Blender 不在默认位置，可在命令前设置 `BLENDER_BIN` 指向应用包中 Contents/MacOS/Blender 可执行文件。

已安装 Python 3 时，在仓库根目录运行以下命令，然后打开 [本地游戏](http://localhost:3000/)，选择对应角色，点击「自由探索」。修改后刷新页面。结束时在终端按 Control+C。

```sh
python3 -m http.server 3000 --bind 127.0.0.1 --directory dist
```

确认满意后，提交对应的 .blend 和 .glb。若要同步到自己的 GitHub 仓库，可在 Mac 的终端执行下列命令。下面以伊泽为例。

```sh
git add art/blender/Yize.blend dist/models/Yize.glb
git commit -m "修改伊泽校服"
git push origin main
```

## 保留手工修改

[概念图](references/)用于美术参考，[预览图](previews/)由当前 Blender 模型渲染。需要更新渲染图时，请在 Blender 中渲染后另存到预览目录。

日常编辑使用 `export.py`。开发用的 `tools/build.py` 会从生成脚本**重建并覆盖对应的 .blend、GLB 和预览图**，只在准备恢复程序生成的初始造型时使用。支持的参数为小写 yize、maiqi、islands。

双人场景可用 `art/tools/duo.py` 从三份已保存的源工程重新装配，重新运行会覆盖 Together.blend 和对应预览。使用 `art/tools/portrait_gallery.py` 可重画四联表情预览。
