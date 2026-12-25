# 第九关 · 色序与同色分拣

[静态审稿](index.html)　[Google Flow 原图](https://flow.google.com/project/51a1b6ef-9388-4b3b-8c7d-dce9effd9534/edit/1f82cfb7-71f4-41e4-94dd-b17293496ec3)

05 实机 Web 截图来自 export/charm-test/play-9.png。09-sort.jpg 是 Nano Banana 3 新出的 756 × 1344 静态稿，1K、9∶16、单张。仅讨论方案。没有修改运行代码、关卡或存档。

## 现版的顺序从哪里来

[关卡定义](../../assets/resources/levels/levels.json)第 9 关给出白金棕、蓝白金、紫蓝白三列。左队列金白棕白，右队列蓝紫蓝白金。[规则](../../assets/scripts/charm/Rules.ts)检查队首。[分区计算](../../assets/scripts/charm/Pattern.ts)沿颜色序列找最近的同色格子，未要求相邻。第 14 行第 8–10 列的三颗蓝色中，第 10 列先填，第 8、9 列要等紫色落下。右队列后续的白色甚至分到了左上方。139 个图案格中 72 个预放，67 个待填。截图中未填轮廓、当步位置、实体豆和底板反光争夺注意力。

## 规则出处和取舍

[Ball Sort Puzzle](https://play.google.com/store/apps/details?id=com.GMA.Ball.Sort.Puzzle) 商店页显示 1 亿次以上下载，采用管顶取球、同色且有容量才能叠放的规则。[Bead Melt](https://play.google.com/store/apps/details?id=com.silentdev.beadmelt) 商店页另有空管、同色满管上板、熨烫和挂件收藏的案例。后者页面显示 10+ 下载，只能证明存在此组合。两者不能证明本项目的收益或留存。

主操作由按色序取豆转为同色分拣。现有 20 张图和制作表现可复用，原有供豆、分区、提示、暂存与复活判定需重新评估。先以这张残局核对视觉判断。完整开局、不同色数量的难度、无提示首步和操作是否仍像拼豆都未验证。正式改动前确认这个方向。
