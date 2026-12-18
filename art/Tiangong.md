# 在 Mac 上制作天宫云阙

建议使用 Blender 4.5 LTS 的 Apple Silicon 版。模型在云端用 4.5.18 LTS 生成。先解压整个工程，保留同一目录里的六个 Blender 文件。

## 打开与修改

先打开 [Tiangong.blend](blender/Tiangong.blend) 看总装，进入相机视角可看「莲台双人」「瑶池全景」和「殿内星图」。总装使用相对路径链接下表中的五份工程。修改细节时打开对应的源工程，保存后在总装中重新加载链接库或重新打开总装。

| Blender 工程 | 内容 | 游戏内位置 |
| --- | --- | --- |
| [Prince](blender/Prince.blend) | 伊泽、青龙刺绣、飘带、发冠、表情和动作 | 莲台左侧 |
| [Princess](blender/Princess.blend) | 麦琪、凤冠、马尾、织锦、表情和动作 | 莲台右侧 |
| [Nantian](blender/Nantian.blend) | 莲台、桥、栏杆、南天门 | z 从 30 到 11 |
| [Yaochi](blender/Yaochi.blend) | 庭院、桃林、池塘、亭子、瀑布和锦鲤 | 门后至阶前 |
| [Lingxiao](blender/Lingxiao.blend) | 十二级白玉阶、凌霄殿、星图、御座 | z 从 0 到 −20 |

Blender 的坐标 (X, Y, Z) 对应游戏的 (X, Z, −Y)，单位为米。角色朝向 Blender 的 −Y。想看头发和刺绣，可在角色工程中切换到材质预览或渲染视图。选中骨架，在动作编辑器或 NLA 中切换动作，选择眼睛或嘴部网格后在数据属性中调整形态键。详见[角色制作说明](tools/royal/README.md)。

## 将手工调整导回游戏

1. 在源工程里另存工作副本。选中对应的模型网格，角色还要选骨架。排除摄影棚、相机、灯光和背景台。保留骨骼、材质、形态键、动作和锦鲤节点的名称。
2. 导出 glTF Binary (.glb)，启用仅选中对象和 +Y 向上。角色携带 UV、纹理、蒙皮、形态键，并按 NLA Tracks 导出十段动画。建筑关闭动画和 UV，保留材质和法线。静态几何沿用源工程的世界坐标，应用变换时保留七尾鱼的独立旋转中心。
3. 覆盖 `dist/v7/` 下对应名称的 GLB。在仓库根目录运行 `npm ci`，再执行 `npm run pack-models -- Prince`，把 Prince 换成刚导出的模型名。可以在一条命令中列出多个名字。打包器会跳过已经压缩的文件。
4. 执行 `npm test` 和 `npm start`，浏览器打开 [http://localhost:3000/v7/](http://localhost:3000/v7/)。改变地形、门和立柱位置时同步调整 `dist/v7/path.js` 的行走及镜头边界。

## 从脚本重建

下列命令会覆盖同名源工程和导出文件。手工改过的文件请先备份。牌匾优先使用 Noto Serif CJK Bold，也可以把环境变量 `PALACE_FONT` 指向能显示中文的字体文件。

```bash
BLENDER=/Applications/Blender.app/Contents/MacOS/Blender
"$BLENDER" -b --python-exit-code 1 -P art/tools/v7_bridge.py
"$BLENDER" -b --python-exit-code 1 -P art/tools/v7_yard.py
"$BLENDER" -b --python-exit-code 1 -P art/tools/v7_palace.py
SKIP_PORTRAITS=1 "$BLENDER" -b --python-exit-code 1 -P art/tools/royal/build.py
"$BLENDER" -b --python-exit-code 1 -P art/tools/v7_assembly.py
"$BLENDER" -b --python-exit-code 1 -P art/tools/royal/motion_probe.py
npm run pack-models -- Nantian Yaochi Lingxiao Prince Princess
npm test
```

## 游戏里的实时效果

- 晨光、天际卷云、山峰、漂浮花瓣、锦鲤游动、水波、仙鹤和神兽由 Three.js 绘制。云海使用离线体积采样得到六种带自阴影的云团，按不同距离布置并随镜头产生视差。生成工具为 [cloud_bake.cpp](tools/cloud_bake.cpp)，仓库已包含烘焙结果。
- 建筑在打包时按材质合批，烘焙环境遮蔽并用 Meshopt 压缩。运行时另外计算方向光阴影。角色以实际位移驱动走跑步态，叠加眨眼、视线、嘴角、眉形和手持道具。技能使用青龙、凤凰与光翼的独立动态网格。
- 界面标题采用 Ma Shan Zheng 字体子集，许可证见 [SIL OFL 1.1](../dist/v7/OFL.txt)。
- [实景演示](previews/Tiangong.mp4) 是游戏代码在离屏 WebGL 2 上逐帧输出的无界面剪辑。片中省略了部分路程，15 帧每秒为视频编码设置。设备实际帧率取决于浏览器和硬件。
