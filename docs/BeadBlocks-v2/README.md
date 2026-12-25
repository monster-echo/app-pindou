# 拼豆工坊 08 · 试玩验收

用户确认“确认这五张，继续实现”。图鉴、设置、可复活、无视频、连击五个界面沿用玩具工坊主题。[Google Flow 项目](https://flow.google.com/u/1/project/c888f57f-ecc2-4a40-b594-1bc06bc8e0c2) 使用 Nano Banana 3 生成 2K 竖稿。下表记录每张图的创作要求摘要，原稿放在本文同级目录。

| 稿件 | 设计要求摘要 | 游戏截图 |
|---|---|---|
| [album.jpg](https://flow.google.com/u/1/project/c888f57f-ecc2-4a40-b594-1bc06bc8e0c2/edit/7ea0a634-9fae-473d-8f27-bb63c07cc32a) | 薄荷绿洞洞板、条纹遮阳篷、五个挂件，未完成显示轮廓和小锁 | [部分收集](playtest/album.png) |
| [settings.jpg](https://flow.google.com/u/1/project/c888f57f-ecc2-4a40-b594-1bc06bc8e0c2/edit/7d27d492-2760-4f92-b628-f9e2755bde19) | 奶油面板、实体开关、语言和反馈、协议入口 | [设置](playtest/settings.png) · [隐私](playtest/privacy.png) · [协议](playtest/terms.png) |
| [revive.jpg](https://flow.google.com/u/1/project/c888f57f-ecc2-4a40-b594-1bc06bc8e0c2/edit/bcf51248-a04e-42fe-b91c-f3087041ab2c) | 绿色视频主按钮、次级重开、右上首页 | [视频可用](playtest/video.png) · [保盘换牌](playtest/retained.png) |
| [offline.jpg](https://flow.google.com/u/1/project/c888f57f-ecc2-4a40-b594-1bc06bc8e0c2/edit/42ce2934-f50d-40a9-9860-ab4527d407ac) | 珊瑚红重开、返回首页、说明视频状态 | [视频不可用](playtest/offline.png) |
| [combo.jpg](https://flow.google.com/u/1/project/c888f57f-ecc2-4a40-b594-1bc06bc8e0c2/edit/dc0594f4-85b8-4ad0-b138-b14b3445a0d7) | 飞豆回填、挂件回弹、局部连击反馈 | [飞豆](playtest/flight.png) · [成品](playtest/done.png) |
| [charms.jpg](https://flow.google.com/u/1/project/c888f57f-ecc2-4a40-b594-1bc06bc8e0c2/edit/9ee9eab8-0e90-4eb5-a963-7940d1c80e02) | 追加三套各五款、轮廓分明的背包挂件 | [甜点工坊](playtest/complete1.png) · [海风小镇](playtest/complete2.png) · [森林伙伴](playtest/complete3.png) · [星空奇旅](playtest/complete4.png) |

画面为 Cocos 运行截图。图鉴使用测试进度，视频界面通过浏览器隔离回调覆盖。工具从原稿拆出可拉伸边框、按钮和图标，78 帧坐标及九宫格数据见 assets/resources/charm/atelier.json。立绘由关卡色表生成。页面文字、进度、拼豆和按钮状态由程序驱动。原始 JPG、截图及音效源文件均不进入游戏包。

## 构建素材

[图集源图](../../tools/charm/materials/atlas-sources/)保留打包脚本实际使用的十张原稿。[工坊项目](https://flow.google.com/project/51a1b6ef-9388-4b3b-8c7d-dce9effd9534)提供首页、关卡底板、橱窗及玻璃管素材。方块项目的 01-ready、04-bunny、resumed、revive 分别对应导出标识 727ab065、ffacaa8b、2261c8d7、848d33bf。旧版 revive 图只提供按钮、面板及视频图标切片，复活行为以当前规则为准。

Sound 原创配乐 Atelier 使用约 33.103 秒循环，接缝交叉淡化 0.55 秒。消行声取自原始塑料豆落盘录音中从 0.83 秒起的 440 毫秒。音乐、音效生成与剪辑记录保存在本机 `.local/atelier` 和 `.local/bead-blocks`，发布前需复核素材授权。

## 规则及反馈

- 横竖填满即可消除，交叉格只计算一次。消掉的每颗豆按颜色补对应的挂件格。单线最多补 40 格，双线最多 100 格。已满的颜色不再发放，原有余豆可继续参与消行。原 07 试玩存档保留占位、形状、进度，缺失的颜色按本关色板替换。
- 连续有效落子都消线才累计连击。一次消多行有独立的闪光反馈，取消拖动不打断连击。死局仅在所有剩余手牌都放不下时出现。奖励确认后保留棋盘和进度，仅换手牌，每局成功一次。看广告始终可选，落子后无撤销。
- 保留原版 atelier 循环音乐。Sound 两次原创音效生成分别要求逐级增强的玻璃豆弹响和闪烁尾音，以及低落、复苏、金属扣合三段拟音。分段整理为 combo2、combo3、stuck、revive、clasp 五段 PCM WAV。下方保留生成指令，原始导出单独留存于本机。

## 回归

使用 Creator 3.8.6 打开项目并运行 npm ci。执行 npm run atlas、npm run check、npm run build:web、npm run preview:blocks。另一个终端运行 npm run test:blocks。额外开局检查可执行 node tools/charm/blocks/play.cjs opening6 opening9 opening10 opening14 opening19 opening20。

20 关使用五种初始棋盘和镜像、不同备用块、不同图案及色板。每关测试 24 个固定种子，先按提示落子，然后优先选择补豆多、贴边的走法。总计 342/480 局在不复活的情况下完成。这是固定策略回归数据，不能推断真人通关率。第 9、14、19 关为交叉开局留出三个格子，在同一测试下分别为 10、12、10 局通过。

## Android 体积

执行 APP_NAME=Pindou-08 bash tools/charm/build-preview.sh 生成签名试玩包。arm64-v8a，包名 tech.zhongbei.pindou.charmtest，与此前调试包相同，使用本机调试签名。数据为本机 APK 文件大小和 ZIP 条目压缩后体积，单位 MiB。应用安装后的磁盘占用和商店分发下载量另计。

| 包 | 文件大小 | 原生库 | DEX | PNG | WAV |
|---|---:|---:|---:|---:|---:|
| 07 五关调试 | 86.33 | 65.59 | 5.77 | 5.53 | 4.85 |
| 08 二十关调试 | 88.62 | 65.59 | 5.77 | 7.82 | 5.08 |
| 08 二十关优化试玩，含测试广告 | 44.73 | 27.49 | 3.38 | 7.81 | 5.08 |
| 08 二十关未签名发行构建，无广告 SDK | 41.14 | 27.49 | 0.16 | 7.79 | 5.08 |

## 验收边界

- Android API 37 模拟器和 iOS 模拟器验证布局。Android 前台覆盖安装时，手动 adb 启动与 System UI 自动拉起相撞，发生过一次 Cocos EnterForeground 崩溃。复测等待系统自动拉起，覆盖安装、三次冷启动与三次后台恢复均通过，保留落子进度。原生并发启动仍需在实机复测。试玩包版本为 1.2.0-preview (11)，签名验证与 16 KB ZIP 对齐检查通过。
- Android debug、preview 和 iOS 模拟器使用测试广告位。Web 正常游玩不发放模拟奖励。测试覆盖加载重试、关闭、成功、重复回调及恢复。真实广告展示及结算、触觉、来电或蓝牙切换和外部邮件及商店跳转仍需实机检查。
- 设置提供本地四语条款和反馈入口。Web 隐藏触觉及商店评分。服务端旧条款与新玩法不一致，发版前按生产数据处理、广告 SDK 与实际主体复核并更新线上文本。参考 [Android 数据披露](https://developers.google.com/admob/android/privacy/play-data-disclosure) 和 [iOS 数据披露](https://developers.google.com/admob/ios/privacy/data-disclosure)。未提交商店。

## Sound 生成指令

> A dry studio sound effects reel for a charming premium tactile bead puzzle. Three SEPARATE increasingly satisfying combo reward sounds, with silent gaps. At 0.15s a quick tactile glassy plastic pop with a little ping. At 1.45s a quick double bubble pop, brighter sparkling glass tinkles. At 2.9s a glorious fast cascade of tiny glass beads, springy bubbly popping, sparkling luminous chime tail. Rising excitement from small to big, soft rounded highs, very close, positive, crisp. No melody, music, beat, speech or background.

> A dry close up game sound effects library demo, three isolated cartoon toy events, each followed by silence. At 0.1s a soft descending rubbery balloon ploop, endearing disappointment. At 1.7s a springy ascending rewind whoosh bursting into three glassy bubble pops, relief and renewed hope. At 3.3s a joyful fast little shower of tiny gold keyring jingles and polished beads clattering in a tray with a sparkling airy tail. Clean, soft, cute and tactile, no voices, no music or beat.
