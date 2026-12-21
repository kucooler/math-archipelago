# 溪风村 · 夏日模型复查

> 本文保留此前版本记录。当前角色、室外光照、性能数据和导出步骤见 [树荫下的夏日](SUNLIGHT.md)。

## 角色

| 概念图 | 游戏模型正面，独立相机 |
| --- | --- |
| ![角色设定](../public/assets/kids.webp) | ![双人正面](review/faces.jpg) |
| 首轮模型 | 游戏内双人近景 |
| ![发际线压眉](review/first.jpg) | ![双人取景](review/desktop-portrait.jpg) |

- **伊泽**　参考栗色外翘短发、圆润脸颊、琥珀眼和蓝绿色旅行斗篷。首轮发帽盖住眉峰，改为按前额轮廓裁切发际，增加太阳花扣、滚边和双扣背包。保留伊泽更矮的身高和偏圆的脸型。
- **麦琪**　参考斜刘海、金色发结、侧垂辫、泡袖和蓝色裙装。用三股发束交织长辫，调整领口、斜肩包和腰带。眼眶、上眼线和睫毛区别于伊泽。
- **表情和动作**　脸上绘制了眼睑、虹膜、瞳孔高光和鼻尖色泽。眼睛、嘴型独立切换。身体和手脚按关节旋转，辫子、发梢、背包和衣摆跟随步幅变化。坐下时裙面向前铺展，避免膝盖突出。正面、背面和步态图来自独立的 WebGL 检查镜头，加载游戏使用的 GLB、材质和动作代码。两人正面特写调整了站位，便于观察眉眼。

| 背面 | 疾跑 | 坐姿 |
| --- | --- | --- |
| ![背面](review/bags.jpg) | ![疾跑](review/sprint.jpg) | ![坐姿](review/sit.jpg) |

## 村庄

| 参考 | 实机画面，隐藏操作栏 |
| --- | --- |
| ![场景参考](../public/assets/hills.webp) | ![院门视角](review/desktop-clean.jpg) |
| 之前的版本 | 平板触控模拟 |
| ![旧版](review/old.jpg) | ![触控视图](review/tablet.jpg) |

蓝门小院位于左侧，水轮磨坊位于右侧。桥后是两座摊位和橡树。第一轮截图里右侧水轮被裁切，树冠有远距离接缝，花圃只有木框。复查后修改相机距离、远景叶片纹理采样边界，补了种植架和番茄藤。走上桥时角色按弧形桥面抬升。磨坊水闸影响水轮转速。

仍有差距。插画中的笔触、发丝透光、衣褶细节和远处山林的层次更丰富。模型使用卡通分区着色、顶点色和程序化摆动。表情是有限组，衣物按姿势变形，大幅动作及换装在极斜视角下仍可能互穿。远处枝叶和草花用有透明轮廓的成簇面片。地形、河流、树冠和植被由运行时代码布置，室内仍使用之前的示例户型。

## Blender 4.5 LTS

模型库包含 iz、mq、hamlet 三个集合。用实体视图的顶点颜色或材质预览查看。编辑时保留对象名、局部原点和 Paint 属性，优先在编辑模式改网格。游戏读取网格的局部坐标，节点变换由 app/hero.js 和 app/land.js 负责，动作在浏览器中合成。模型库中没有单独烘焙的骨骼动画。备份手工更改后，在项目根目录导出。以下为 macOS 的命令。

```bash
/Applications/Blender.app/Contents/MacOS/Blender -b workshop/Creekwind.blend --python-exit-code 1 --python workshop/export_game.py
node workshop/pack.mjs
npm run build
npm test
```

如需从 Python 造型源码**完全重建**，下列命令会覆盖模型库和 GLB。请预先保留手工编辑的副本。

```bash
/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python-exit-code 1 --python workshop/build.py
```

## 复查与性能

在隔离的测试数据库上运行，参考 [启动说明](../RUN.md)。默认地址为 http://localhost:3030/ 。三个检查分别生成动作视图、实机场景以及交互流程截图。可通过 CHROMIUM 指向已安装的 Chromium 浏览器。输出在 .run/views 与 .run/screenshots。

```bash
python checks/portraits.py
python checks/visual_smoke.py
python checks/browser_smoke.py
```

游戏首次载入同一份 GLB，共 51 个网格，含 4 个远景简化部件。网络传输约 2.18 MiB（gzip）。平板自动档使用较低的像素预算、简化的远景头发和面部、稀疏的花草和地面明暗贴图。相机拉近会恢复精细模型。网格只加载一次，切换场景时重用。

| 院门初始视角 | 画布像素 | 绘制调用 | 提交三角形 |
| --- | --- | ---: | ---: |
| 桌面高画质 | 1440 × 858 | 113 | 395,906 |
| 平板自动 | 1298 × 902 | 73 | 207,225 |
| 平板省电 | 788 × 591 | 73 | 207,225 |

这些数字在 Chromium 软件渲染器上通过统计 WebGL 调用取得，含阴影绘制。它们只描述选定视角的提交量。平板为模拟的触屏和像素密度，尚未测量真实 iPad、桌面显卡的帧率和持续运行温度。
