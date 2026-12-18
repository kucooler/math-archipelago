# 天宫云阙 · 双主角

在 Blender 4.5 LTS 中直接打开 `art/blender/Prince.blend` 或 `art/blender/Princess.blend` 即可编辑。角色朝向 Blender 的 −Y 轴，场景以米为单位。纹样贴图已打包在工程中。模型沿用 V6 的脸部曲面、步态解算与部分权重函数，头饰、汉服、刺绣、浮绸、手指和额外表情由这里的脚本生成。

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
- 检查脚本逐帧报告十段动画中选定网格之间的相交情况。它检查衣摆与腿、鞋、手，飘带与手、腿，头部与部分挂饰等组合。手工修改权重后还应查看快速转身与动作过渡。

## 动画与表情

伊泽使用 63 根骨骼，麦琪使用 64 根，后者多出 `Ponytail`。手指各有两节独立关节。腰间飘带分为 `Silk` 和 `Ribbon` 两组三节链，动态从根部逐节延迟。裙摆和后襟使用 `Front` 与 `Train`，跑步时还会随抬脚跟的相位额外扬起。

两个角色各有 41 个表情名称，分布于多个面部网格。调同名表情时需对所有相关网格同步赋值。眼睛、眉毛的独立控制使用 L 和 R 后缀。唇形可选 `VowelA`、`VowelE`、`VowelI`、`VowelO`、`VowelU`，或用 `Smile`、`Grin`、`SoftSmile`、`SmirkL`、`SmirkR` 等控制表情。同一部位的多种口型适合交叉渐变，权重和控制在 1 以内。
