# 天宫云阙 · 双主角

在 Blender 4.5 LTS 中直接打开 `art/blender/Prince.blend` 或 `art/blender/Princess.blend` 即可编辑。角色朝向 Blender 的 −Y 轴，场景以米为单位。纹样贴图已打包在工程中。V12 沿用步态解算与部分权重函数。`likeness.py` 塑造面部、眼睑和口型，`tresses.py` 生成发束与冠饰，`regalia.py` 制作服装、刺绣 UV、手指和飘带。`embroidery.png` 是本项目生成的龙凤纹样图集，打包进源文件，在 GLB 中使用 JPEG。

## 在 Mac 上重建

从仓库根目录运行。重建会覆盖同名 Blender 工程和 GLB。如果已经手工调整过角色，请先另存工作副本。

```bash
BLENDER=/Applications/Blender.app/Contents/MacOS/Blender
SKIP_PORTRAITS=1 "$BLENDER" -b --python-exit-code 1 -P art/tools/royal/build.py
"$BLENDER" -b --python-exit-code 1 -P art/tools/royal/motion_probe.py
npm run pack-models -- Prince Princess
"$BLENDER" -b --python-exit-code 1 -P art/tools/royal/runtime_probe.py
```

- 只重建一人时，给第一条构建命令加环境变量 `ONLY=Prince` 或 `ONLY=Princess`。
- 要输出正面和背面渲染，把 `SKIP_PORTRAITS=1` 换成 `PORTRAIT_DIR=art/previews SAMPLES=8`。设置 `FRONT_ONLY=1` 可只输出正面。
- 检查脚本逐帧报告十一段动画中选定网格之间的相交情况。它检查衣摆与腿、鞋、手，飘带与手、腿，头部与部分挂饰等组合。手工修改权重后还应查看快速转身与动作过渡。

## V12 发束、脸部与布料

- `tresses.py` 中的 `parting` 添加不同长度的发梢。`Hair.bind` 在头部局部坐标里一起调整主发束和细丝，再避让抬眉区域。粗发束用截面放样，最细的发丝用双顶点截带。保留 UV 接缝和方向才能重算切线。
- `likeness.py` 的 `model` 决定眼窝、颧部、鼻翼、人中和下巴的形状。眼球、眼睑、眉毛和嘴唇都沿 `surf` 取点。改脸型后一起重建，再测试半闭眼、单侧笑和侧面轮廓。
- `regalia.py` 中的 `tailoring` 定义上衣、交领和前后襟。`sleeves` 按肘部位置压褶。改网格分段后要同步调整 `weave_uvs` 中用到的环数和每圈顶点数。裙摆和镶边按高度共享 `hem_weights`，每点最多四项骨骼影响。
- 最后一条命令用 Node.js 在临时目录里采样打包后的角色。脚本以 60 Hz 驱动游戏里的动作混合和惯性，每两帧记录一次三角网格。Blender 对两组各 126 帧的网格做相交检查。范围为前后襟与腿脚，排除共用腰缝。若发现相交，控制台输出对应帧号与相交三角形对数。请先在仓库根目录执行 `npm ci` 并确保运行 Blender 的终端能找到 `node`。

## V11 近景与表演

- `tresses.py` 的 `air_layers` 定义额发和两鬓。调整发量先改导向曲线的宽度、弧线和分层，再用 `halo` 添加少量错落的细发。保持 `Filaments` 顶点色和 `Fiber direction` UV，根部须贴合头皮。打包器用标准 glTF 基色系数扩大发色可用的编码范围。
- `likeness.py` 的 `fringe_shade` 按实际发束对额头和耳廓的遮蔽烘焙顶点色。调整发型后从脚本重建以更新阴影。手动修改时请从原始肤色开始，避免重复烘焙使肤色变暗。
- `SmirkL` 和 `SmirkR` 同时牵动嘴角、面颊和雀斑。眼睛的 `WideL/R`、`SquintL/R` 与同侧的眨眼权重配合。点按镜头时的视线和点头由 Three.js 控制，可在游戏内查看。[点按反应](../../previews/Focus-V11.png)
- 宫殿的间接光数据独立于角色，见[重建说明](../../Tiangong.md)。

## 模型与光照数据

- `likeness.py` 中的 `scatter_field` 从皮肤每个顶点向内部投射五条射线，用中位距离估算局部厚度。皮肤网格的 UV 记录归一化光程和有符号曲率。请保留名为 `Thickness and curvature` 的 UV 层。改动脸或耳朵轮廓后应重新计算。
- `tresses.py` 中的 `edge_locks` 定义额头、鬓角与头顶的细束。发束上的 `Fiber direction` UV 用于计算切线，`Filaments` 顶点颜色控制底色。游戏还会生成一张共享发丝纹理，用不同通道调节色素、反光方向与强度。在 Blender 中修改时，先检查曲线和轮廓，再到游戏内检查反光。
- 近景测试建议先复查两人抬头和闭眼时的发际线，再拖动镜头检查逆光下的耳廓、额发与马尾。面部网格的光照参数位于 `dist/v7/silk.js`，镜头柔光和皮肤的屏幕空间扩散位于 `dist/v7/lens.js`。

## 动画与表情

`drape.py` 用发束纵向 UV 为额发和后颈分配权重。麦琪的高马尾从 `Ponytail` 连到 `Plume1–3`。动作编辑器中的循环已包含基础摆动。游戏的 `dist/v7/inertia.js` 在每次采样动作后，按速度变化、转向、垂直位移与步相叠加阻尼响应。下一次采样前恢复姿态。试衣时请同时查看侧面、跑步和减速后的几帧。

`dist/v7/expression.js` 负责视线跟随、面颊和口型的过渡。`silk.js` 使用发束的 UV 与切线计算方向性反光。眼睑网格的 UV 中存有原始皮肤法线的横、纵分量，请保留这些数据。看向镜头、实时染色和加速后的摆动需要在游戏内检查。

伊泽的游戏骨架有 66 根骨骼，麦琪有 74 根，额外控制马尾与两侧垂饰。`Welcome` 是开场合影动作，手势由 `welcome.py` 求解。进入探索后与待机或步态混合。手指各有两节独立关节。腰间飘带分为 `Silk` 和 `Ribbon` 两组三节链，动态从根部逐节延迟。裙摆和后襟分别使用 `Front → HemFront` 与 `Train → HemTrain`，跑步时还会随抬脚跟的相位额外扬起。

两个角色各有 41 个表情名称，分布于多个面部网格。调同名表情时需对所有相关网格同步赋值。眼睛、眉毛的独立控制使用 L 和 R 后缀。唇形可选 `VowelA`、`VowelE`、`VowelI`、`VowelO`、`VowelU`，或用 `Smile`、`Grin`、`SoftSmile`、`SmirkL`、`SmirkR` 等控制表情。同一部位的多种口型适合交叉渐变，权重和控制在 1 以内。
