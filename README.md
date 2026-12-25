# 趣味拼豆工坊 · Pindou

Pindou 是用 Cocos Creator 3.8.6 制作的拼豆解谜游戏。当前试玩版提供五关方块消除。拖动豆块补满行或列，收集拼豆完成挂件。死局时可选择看视频换一组能放下的豆块，保留棋盘和挂件进度。

## 07 · 方块消除

见[实机截图、复活规则和测试步骤](docs/BeadBlocks-v1/README.md)。用 Cocos Creator 3.8.6 打开项目并执行 `npm ci`，再依次执行 `npm run atlas`、`npm run build:web`、`npm run preview:blocks`。打开 http://127.0.0.1:7847/ 试玩。Web 版没有广告，复活流程在 `npm run test:blocks` 中用隔离的测试回调验证。

## 06 · 玻璃管试玩分支

[四关试玩与回归记录](docs/CharmArcade-v4/README.md) · [分瓶题数据](tools/charm/tubes/levels.json)

玻璃管版保存在 `codex/pindou-glass-tubes`。更早的 20 件挂件及关卡编辑器见[历史版本说明](docs/CharmArcade-v2/README.md)。

## 发布

- 推送与 `release/version.json` 中版本号一致的 `v*` 标签，会构建 iOS IPA 并上传 TestFlight，同时构建 Android AAB 并上传 Google Play 内测轨道。
- Play 上传会保留一个 Production 草稿；此流程不会提交 App Store 审核，也不会把 Play 版本发布到正式轨道。
- 每次上传都必须提高 `release/version.json` 中的 `build`，且 tag 必须和 `version` 一致。
- 在 GitHub Actions 手动运行 `release` 并设置 `dry_run=true`，可生成未签名构建产物，不会上传商店。

工作流使用仓库中已配置的 Android 签名、ASC 和 Google Play Actions secrets。签名密钥、密码、证书及服务账号 JSON 不应提交到仓库。
