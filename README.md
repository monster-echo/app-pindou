# 趣味拼豆工坊 · Pindou

Pindou 是用 Cocos Creator 3.8.6 制作的拼豆解谜游戏。当前试玩版包含 20 件新挂件和关卡编辑器。见[玩法、构建与验证记录](docs/CharmArcade-v2/README.md)。下文保留原有发布流程和历史记录，本次重写未上传商店。

## 06 · 玻璃管试玩分支

[四关试玩与回归记录](docs/CharmArcade-v4/README.md) · [分瓶题数据](tools/charm/tubes/levels.json)

首次检出先用 Cocos Creator 3.8.6 打开项目，等编辑器生成 temp/tsconfig.cocos.json，执行 npm ci。用 npm run build:tubes 构建独立试玩，再运行 npm run preview:tubes，打开 http://127.0.0.1:7846/ 。服务启动后可在另一终端运行 npm run test:tubes（需 Playwright Chromium）。常规构建仍使用 05 版关卡。

## 发布

- 推送与 `release/version.json` 中版本号一致的 `v*` 标签，会构建 iOS IPA 并上传 TestFlight，同时构建 Android AAB 并上传 Google Play 内测轨道。
- Play 上传会保留一个 Production 草稿；此流程不会提交 App Store 审核，也不会把 Play 版本发布到正式轨道。
- 每次上传都必须提高 `release/version.json` 中的 `build`，且 tag 必须和 `version` 一致。
- 在 GitHub Actions 手动运行 `release` 并设置 `dry_run=true`，可生成未签名构建产物，不会上传商店。

工作流使用仓库中已配置的 Android 签名、ASC 和 Google Play Actions secrets。签名密钥、密码、证书及服务账号 JSON 不应提交到仓库。
