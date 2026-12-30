# 掼蛋喵

手机上玩的单机掼蛋练习游戏。和大橘搭档，对战三花和蓝猫。可以跟喵教练学出牌、看本轮记录，或从打 2 开始一路挑战过 A。

[玩法说明](掼蛋怎么玩.md) · [Android 打包](android/README.md) · [教练策略复盘](review/README.md)

## 在电脑上试玩

安装 Node.js 22 或更新版本。在项目根目录运行以下命令，无需安装其他依赖。

```sh
node server.cjs
```

用浏览器打开 [本地牌桌](http://127.0.0.1:8787/)。按 Ctrl+C 停止。运行 `node build.cjs` 可生成可直接打开的 `掼蛋喵-离线试玩.html` 和兼容旧文件名的副本。

## 修改与测试

- `game.js` 负责规则、电脑打法和教练策略。`app.js` 和 `style.css` 负责牌桌和交互。
- `table-fx.js` 控制音效与报牌。`audio-data.js` 已包含游戏所需音频，无需原始录音。
- `android/` 是 Android 离线外壳。签名、安装包和个人存档不随源码发布。
- `review/` 存放模拟对局和分析工具。运行 `node review/report.cjs` 和 `node review/compare-report.cjs` 可生成两份复盘网页。

从项目根目录运行基础测试。

```sh
node test.cjs
node test-series.cjs
node test-coach.cjs
node test-room.cjs
```

界面测试另需 Playwright 和 Chrome，测试脚本默认使用 Windows 的 Chrome 安装路径。
