# 天宫云阙 · 双主角

在 Blender 4.5 LTS 中直接打开 `art/blender/Prince.blend` 或 `art/blender/Princess.blend` 即可编辑。角色朝向 Blender 的 −Y 轴，场景以米为单位。纹样贴图已打包在工程中。V8 沿用步态解算与部分权重函数。`likeness.py` 塑造面部、眼睑和口型，`tresses.py` 生成发束与冠饰，`regalia.py` 制作服装、刺绣 UV、手指和飘带。`embroidery.png` 是本项目生成的龙凤纹样图集，打包进源文件，在 GLB 中使用 JPEG。

## 在 Mac 上重建

从仓库根目录运行。重建会覆盖同名 Blender 工程和 GLB。如果已经手工调整过角色，请先另存工作副本。

```bash
BLENDER=/Applications/Blender.app/Contents/MacOS/Blender
SKIP_PORTRAITS=1 "$BLENDER" -b --python-exit-code 1 -P art/tools/royal/build.py
"$BLENDER" -b --python-exit-code 1 -P art/tools/royal/motion_probe.py
npm run pack-models -- Prince Princess
```

- 只重建一人时，给第一条构建命令加环境变量 `ONLY=Prince` 或 `ONLY=Princess`。
- 要输出正面和背面渲染，把 `SKIP_PORTRAITS=1` 换成 `PORTRAIT_DIR=art/previews SAMPLES=8`。设置 `FRONT_ONLY=1` 可只输出正面。
- 检查脚本逐帧报告十一段动画中选定网格之间的相交情况。它检查衣摆与腿、鞋、手，飘带与手、腿，头部与部分挂饰等组合。手工修改权重后还应查看快速转身与动作过渡。

## 动画与表情

伊泽的游戏骨架有 59 根骨骼，麦琪有 64 根，额外控制马尾与两侧垂饰。`Welcome` 是开场合影动作，手势由 `welcome.py` 求解。进入探索后与待机或步态混合。手指各有两节独立关节。腰间飘带分为 `Silk` 和 `Ribbon` 两组三节链，动态从根部逐节延迟。裙摆和后襟使用 `Front` 与 `Train`，跑步时还会随抬脚跟的相位额外扬起。

两个角色各有 41 个表情名称，分布于多个面部网格。调同名表情时需对所有相关网格同步赋值。眼睛、眉毛的独立控制使用 L 和 R 后缀。唇形可选 `VowelA`、`VowelE`、`VowelI`、`VowelO`、`VowelU`，或用 `Smile`、`Grin`、`SoftSmile`、`SmirkL`、`SmirkR` 等控制表情。同一部位的多种口型适合交叉渐变，权重和控制在 1 以内。
