# 在 Mac 上制作天宫云阙

建议使用 Blender 4.5 LTS 的 Apple Silicon 版。模型在云端用 4.5.18 LTS 生成。先解压整个工程，保留同一目录里的七个 Blender 文件。

## 打开与修改

先打开 [Tiangong.blend](blender/Tiangong.blend) 看总装，进入相机视角可看「莲台双人」「瑶池全景」和「殿内星图」。总装使用相对路径链接下表中的六份工程。修改细节时打开对应的源工程，保存后在总装中重新加载链接库或重新打开总装。

| Blender 工程 | 内容 | 游戏内位置 |
| --- | --- | --- |
| [Prince](blender/Prince.blend) | 伊泽、青龙刺绣、飘带、发冠、表情和动作 | 莲台左侧 |
| [Princess](blender/Princess.blend) | 麦琪、凤冠、马尾、织锦、表情和动作 | 莲台右侧 |
| [Nantian](blender/Nantian.blend) | 莲台、桥、栏杆、南天门 | z 从 30 到 11 |
| [Yaochi](blender/Yaochi.blend) | 庭院、桃林、池塘、亭子、瀑布和锦鲤 | 门后至阶前 |
| [Lingxiao](blender/Lingxiao.blend) | 六十级登云阶、十二级殿阶、凌霄殿、星图、御座 | z 从 0 到 −44 |
| [Tiantai](blender/Tiantai.blend) | 远处群山、飞瀑、拱桥和殿阁 | 主殿两翼 |

Blender 的坐标 (X, Y, Z) 对应游戏的 (X, Z, −Y)，单位为米。角色朝向 Blender 的 −Y。想看头发和刺绣，可在角色工程中切换到材质预览或渲染视图。选中骨架，在动作编辑器或 NLA 中切换动作，选择眼睛或嘴部网格后在数据属性中调整形态键。详见[角色制作说明](tools/royal/README.md)。

## 将手工调整导回游戏

1. 在源工程里另存工作副本。选中对应的模型网格，角色还要选骨架。排除摄影棚、相机、灯光和背景台。保留骨骼、材质、形态键、动作和锦鲤节点的名称。
2. 导出 glTF Binary (.glb)，启用仅选中对象和 +Y 向上。角色携带 UV、纹理、蒙皮、形态键，并按 NLA Tracks 导出十一段动画。建筑关闭动画和 UV，保留材质和法线。从各个独立工程导出静态几何。保留七尾鱼的旋转中心及南天门物体的 `Gate_` 前缀。总装和 Three.js 分别处理南天门缩放、天台与主殿偏移，切勿导出已经挪过位置的总装再套用一次。
3. 覆盖 `dist/v7/` 下对应名称的 GLB。在仓库根目录运行 `npm ci`，再执行 `npm run pack-models -- Prince`，把 Prince 换成刚导出的模型名。可以在一条命令中列出多个名字。打包器会跳过已经压缩的文件。改动建筑后再运行 `npm run pack-mobile`，从四份打包后的场景生成 `dist/v7/lite/`。只改角色时无需执行这一步。
4. 执行 `npm test` 和 `npm start`，浏览器打开 [http://localhost:3000/v7/](http://localhost:3000/v7/)。改变地形、门和立柱位置时同步调整 `dist/v7/path.js` 的行走及镜头边界。

## 从脚本重建

下列命令会覆盖同名源工程和导出文件。手工改过的文件请先备份。牌匾优先使用 Noto Serif CJK Bold，也可以把环境变量 `PALACE_FONT` 指向能显示中文的字体文件。

```bash
BLENDER=/Applications/Blender.app/Contents/MacOS/Blender
"$BLENDER" -b --python-exit-code 1 -P art/tools/v7_bridge.py
"$BLENDER" -b --python-exit-code 1 -P art/tools/v7_yard.py
"$BLENDER" -b --python-exit-code 1 -P art/tools/v7_palace.py
"$BLENDER" -b --python-exit-code 1 -P art/tools/immortals.py
SKIP_PORTRAITS=1 "$BLENDER" -b --python-exit-code 1 -P art/tools/royal/build.py
"$BLENDER" -b --python-exit-code 1 -P art/tools/v7_assembly.py
"$BLENDER" -b --python-exit-code 1 -P art/tools/royal/motion_probe.py
npm run pack-models -- Nantian Yaochi Lingxiao Tiantai Prince Princess
npm run pack-mobile
npm test
```

## V10 柔光、发丝和皮肤

[角色对照](previews/Faces-V10.png) 从左到右依次是概念图局部、V9 和 V10 的同机位模型特写。[合影近景对照](previews/Light-V10.png) 使用游戏内相机。[演示](previews/Tiangong-V10.mp4) 使用流畅画质，离屏录制合影、转动镜头、表情和云桥走跑，省略了部分过场。视频编码为每秒 24 帧。

- 精细档在支持浮点颜色附件的设备上用半精度光照缓冲。流畅档和缺少该扩展的设备使用 sRGB 颜色缓冲。两档都保留深度信息，近景只对焦点后方做景深处理。太阳被屋顶或远山遮挡时，镜头中的光晕也随之减弱。
- `lens.js` 在缩小后的两张纹理上扩散亮部，再合成画面。流畅档将这两张纹理的边长分别缩到主画面的三分之一和九分之一。皮肤用透明度通道标记区域，减少光线扩散到眼眶和唇线外。
- `shadows.js` 为投影生成单独的简化索引。骨骼、动画和顶点数据保持共用。桥面倒影也复用部分简化索引。正常机位始终使用完整角色，六个 GLB 在精细档合计 22.01 MB，在流畅档合计 16.70 MB。

下表使用离屏 WebGL 2 的绘制统计。每次采样前重置 Three.js 的 `renderer.info`，直到该帧所有绘制完成后再读取三角形总数。与下面 V9 部分仅统计主画面的方式不同，这里包括阴影、触发更新的倒影和后期绘制。两版的开场都采样首个合影画面。流畅档使用同样的四组精简建筑。三角形数量无法衡量像素着色开销，也不能代表设备实际帧率。

| 档位与机位 | V9 全帧 | V10 全帧 |
| --- | ---: | ---: |
| 精细档 · 莲台合影 | 3,012,010 | 2,494,216 |
| 精细档 · 伊泽近景 | 2,238,510 | 1,946,967 |
| 768 × 1024 流畅档 · 莲台合影 | 2,054,799 | 1,747,872 |
| 768 × 1024 流畅档 · 南天门 | 1,661,415 | 1,408,021 |
| 768 × 1024 流畅档 · 殿内近景 | 1,051,906 | 898,273 |

## V9 画面检查

[面部对照](previews/Faces-V9.png) 的左栏为概念图裁切，中、右栏采用相同的独立角色机位，分别加载 V8 和 V9 游戏模型。[动作分解](previews/Motion-V9.png) 使用相同的侧机位和速度输入。站立、走跑和刹车的响应见 [V9 游戏演示](previews/Tiangong-V9.mp4)。演示使用流畅画质，省略了部分过场，视频编码为每秒 20 帧。

两档共用人物模型。六个 GLB 的总大小在精细档约 21.62 MB，在流畅档约 16.31 MB。对相同的 768 × 1024 竖屏路线，离屏 WebGL 2 的主画面统计如下。这里记录的是 Three.js 每次主画面绘制提交的三角形数，不含反射和阴影等额外绘制。设备帧率需在真实浏览器和硬件上测量。

| 机位 | V8 流畅 | V9 流畅 |
| --- | ---: | ---: |
| 莲台合影 | 1,274,829 | 910,308 |
| 云桥南天门前 | 1,205,511 | 843,306 |
| 殿内特写 | 834,522 | 622,787 |

## 游戏里的实时效果

- 晨光、天际卷云、山峰、漂浮花瓣、锦鲤游动、水波、仙鹤和神兽由 Three.js 绘制。云海使用离线体积采样得到十二种带自阴影的云团，按不同距离布置并随镜头产生视差。生成工具为 [cloud_bake.cpp](tools/cloud_bake.cpp)，仓库已包含烘焙结果。
- 手持的青玉狮钮玺、丹凤羽扇及流苏由 Three.js 在运行时生成，跟随挂点运动。莲台和桥面使用平面反射及玉石纹理着色。流畅模式降低反射更新频率、分辨率、阴影精度和花瓣数量，仍保留相同的角色模型。
- 建筑在打包时按材质合批，烘焙环境遮蔽并用 Meshopt 压缩。运行时另外计算方向光阴影。角色以实际位移驱动走跑步态，叠加眨眼、视线、嘴角、眉形和手持道具。技能使用青龙、凤凰与光翼的独立动态网格。
- 界面标题采用 Ma Shan Zheng 字体子集，许可证见 [SIL OFL 1.1](../dist/v7/OFL.txt)。
- [V8 实景演示](previews/Tiangong-V8.mp4) 是游戏代码在离屏 WebGL 2 上逐帧输出的无界面剪辑。演示在开发期间分段录制，省略了部分路程，开场的仙鹤与树枝位置以[最终截图](previews/Tiangong-V8.png)为准，15 帧每秒为视频编码设置。设备实际帧率取决于浏览器和硬件。
