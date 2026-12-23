# 溪风管家 · 开发工作区

[开发分支](https://github.com/kucooler/math-archipelago/tree/feature/creekwind) · [运行与设备接入](RUN.md) · [村庄和模型说明](workshop/WILDS.md)

## 第一次打开

开发分支为 `feature/creekwind`。默认的 `main` 留空。如果在新机器上打开项目，直接检出开发分支。

```sh
git clone --single-branch --branch feature/creekwind https://github.com/kucooler/math-archipelago.git
cd math-archipelago
npm ci
npm run build
npm test
npm start
```

已存在工作目录时先核对当前分支和本地修改，避免再克隆到项目内。Node.js 24 包含本项目使用的 SQLite。打开 [家庭管家](http://localhost:3000/family) 或 [溪风村](http://localhost:3000/)。在远程机器上用已授权的私有端口转发或云预览。需要持续运行的 Node 服务，单独上传 dist 无法提供家庭功能。

Codex 里打开仓库根目录，新对话可以从下面这句话开始。

> 请先读 AGENTS.md、HANDOFF.md 和当前 Git 状态。沿用 feature/creekwind 的家庭管家进度，游戏模块保持现状，先核对已有测试，再完成本次需求。

## 怎样试用

1. 用新浏览器打开 `/family`，先用体验家庭。右上角可以切换成员。正式家庭由家长创建，每台设备使用对应身份的一次性邀请码，切勿把体验家庭当作真实账户。
2. 在「晚间联系」里分别保存固定安排和当天调整。工作日开始前半小时提示家长，开始后逐个确认通话。15 分钟仍未确认则向双方提示接力。必须由家长明确确认现场照看和实际接手。预计到家、Wi-Fi 和孩子点击过按钮都不能证明接手。
3. 家长在「成长方向」选一个方向，写下目标和愿意提供的陪伴。每轮 28 天，自动邀请默认关闭。可以只邀请一个孩子，家庭约定由受邀者亲自答复。孩子可选短步骤、休息或求助。
4. 开启本轮授权后，管家在周一、二、四、五尝试给每个孩子安排一次短活动。较早的预计到家时间后错开 10 分钟和 20 分钟，等待确认现场照看。周三留白，周六上午、周日下午安排。已有约定、暂停、静默时段或错过半小时窗口会跳过。到期由家长复核。
5. 任务可以推迟一次、跳过或请求陪伴。反馈进入周报，结合本周感受、近期尝试和经历声明调整下一份建议。没有回应不代表能力不足。自主派发不奖励游戏时长，也不会自动修改家长的方向或额度。

## 模块与数据

| 工作内容 | 入口 |
| --- | --- |
| 独立页面、角色切换、日程和提醒 | public/family.html、app/butler.js、app/butler.css |
| 家庭表单、会话与同步 | app/family.js、app/store.js |
| 四周计划、经历和周报 | server/planner.mjs、shared/core.js |
| 管家日程、动作权限、任务状态与个性化 | server/butler.mjs |
| 家庭权限、活动和游戏额度 | server/domain.mjs |
| HTTP、WebSocket、SQLite、每分钟调度 | server/index.mjs |
| 可选模型建议、音箱网关 | server/integrations.mjs |

`POST /api` 的 `desk` 操作由会话决定身份，返回本人可见的 state 与 board。客户端用 WebSocket 触发更新，并在页面可见时每 30 秒复核。任务按家庭持久化。浏览器关闭后没有系统推送，云实例休眠时调度会暂停。站内求助需要家长查看，不能代替成人在场、紧急电话或可靠的报警系统。

默认使用本地规则。问答支持日程、接手、设备和成长建议等有限主题。外部模型仅用于单独授权的建议，未配置时依然可运行。设备仅接收手工填写或已配对的摘要，不能直接从网页获取操作系统记录。参考设备用时需要本人授权，只使用当天最近五分钟的单机最高用时。音箱网关仅用于全员同意公开且家长另行安排的活动。实际音箱、设备采集器、电话呼叫与离线通知仍需单独验证。

数据默认在 `.run/`，不会随 Git 迁移。固定安排可在家庭页面修改。私人单户部署可选用 `.run/household.env` 设置 CREEK_CONTACT、CREEK_ETA_MA、CREEK_ETA_PA，三项均为北京时间 HH:mm，联系时间早于两位家长的到家时间。仅在初始化时生效，适用于该实例所有新家庭。多人公开服务应采用通用默认值。不要将令牌、接送时间或数据库写进提交。

## 回归验证

先构建，再开一个单独的临时测试服务。以下命令适用于 Linux 和 macOS。浏览器测试还需 Python Playwright 和 Chromium。

```sh
npm run build
npm test
PORT=3030 HOST=127.0.0.1 DATA_DIR="$(mktemp -d)" node server/index.mjs
```

另开终端，在相同的仓库根目录执行以下命令。已安装系统 Chromium 时可设置 CHROMIUM 指向可执行文件。

```sh
python checks/butler.py
URL=http://127.0.0.1:3030 ONLY=family python checks/browser_smoke.py
```

前者检查桌面、平板和手机视口，覆盖任务、心愿、家长接手配置和身份隔离。后者回归原游戏内的家庭面板。浏览器视口模拟无法替代实际 iPad 与手机上的测试。

## 后续优先项

- 将站内通知与可靠送达分开验证。先建立家长设备订阅、回执、撤回和故障提示，再评估真实音箱播报。测试环境使用模拟端点。
- 在成员本人同意的范围内完善周报的调整依据，比较连续数周的自评与家长履约情况。保留人工复核和撤销。
- 正式使用前完善账户恢复、家庭数据导出与整户删除、备份恢复、长期在线部署。设备适配和真实家庭数据应与公共演示隔离。
