# 趣味拼豆工坊 · Pindou

Pindou 使用 Cocos Creator 3.8.6 开发。当前试玩版有四个主题、20 关。拖动豆块补满行或列，消除的豆子会填入挂件的同色位置。死局时可在有激励视频的版本中看视频换一次手牌，保留棋盘和进度。

## 08 · 方块消除

[设计稿、游戏截图和验收记录](docs/BeadBlocks-v2/README.md) · [图集源图](tools/charm/materials/atlas-sources/)

用 Cocos Creator 3.8.6 打开项目并执行 `npm ci`，再依次执行 `npm run atlas`、`npm run build:web`、`npm run preview:blocks`。打开 http://127.0.0.1:7847/ 试玩。Web 版没有广告，复活流程在 `npm run test:blocks` 中用隔离的测试回调验证。

玻璃管试玩版及其文档保存在 `codex/pindou-glass-tubes` 分支。

## 发布

- 推送与 `release/version.json` 中版本号一致的 `v*` 标签，会构建 iOS IPA 并上传 TestFlight，同时构建 Android AAB 并上传 Google Play 内测轨道。
- 双端构建成功后分别校验并上传，可以单独重试失败的上传任务。Play 仅更新内测轨道，保留既有正式轨道草稿。App Store 审核需另外提交。
- 每次上传都必须提高 `release/version.json` 中的 `build`，且 tag 必须和 `version` 一致。
- 在 GitHub Actions 手动运行 `release` 并设置 `dry_run=true`，可生成未签名构建产物，不会上传商店。

工作流使用仓库中已配置的 Android 签名、ASC 和 Google Play Actions secrets。签名密钥、密码、证书及服务账号 JSON 不应提交到仓库。
