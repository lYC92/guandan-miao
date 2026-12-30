# 掼蛋喵 1.3.0 败局复盘与 1.4.0 对照

在项目根目录按顺序运行以下命令。v130.cjs 是从升级前保留且与 1.3.0 APK 内核对过的源码。比赛到第一个人出完为止，头游所属队伍即为胜方。这里不评价升级分数。

```
node review/run.cjs base
node review/run.cjs single
node review/run.cjs search
node review/run.cjs triple
node review/verify.cjs
node review/run.cjs eval updated 1200 120783 ./v140.cjs
node review/run.cjs fresh holdout 1200 891721 ./v140.cjs
node review/report.cjs
node review/test-report.cjs
```

原样本沿用 bench-coach.cjs 的随机数顺序，种子 120783，初级、中级各 1200 副。每个难度内四家轮流先出，级牌随机。练习和评估不读取真人局或设备存档。全程由旧版负责发牌、判型、三家电脑决策和牌权流转。唯一变量是座位 0 的选择。新版提示只接收公开视图。

逐手复查使用相同底牌，从末尾倒查。每次只替换座位 0 的一个决定，试过牌和 G.moves 给出的代表性合法组合，直到找到一条胜路。其余决定均重新调用旧版。对余下的 12 副再改两处，对最后的中级第 1019 副试三处。verify.cjs 独立逐手验证原路线和重打路线。没有穷举每种花色组合，不声称覆盖所有牌局或证明全局最少改动。事后筛选会借助完整牌局，规则与提示不能调用这些结果。

复盘页由 report-template.html 和数据合成，浏览器打开项目根目录的 review.html 即可。原版 1925 胜，新版 1996 胜。新牌盲测为 1923 胜和 1980 胜。report.cjs 用断言固定这两次评估的数字，复测其他版本时要另存评估结果。variantA 到 variantE 是调试期间试过的中间策略，仅用于开发分析。

## 1.3.0、1.4.0 和 1.5.0 对照

种子 891721 的 2,400 副已用于分析与调试。找出胜负改变的 271 副，分别核对完整路线。针对 1.4 输的 107 副，在每个有分歧的我方回合，只采纳一次 1.3 的提议，其余各手都用 1.4 重新计算。诊断脚本使用 dual1.cjs 做单因素替换，先验证两种模式在分歧点与对应版本相符。推演设置包括深度、采样数、工作量上限和评分权重，各项可能重叠。

从项目根目录依次运行以下命令。

    node review/compare.cjs flips ../game.js 891721 1200 flips
    node review/diagnose.cjs
    node review/compare.cjs combined ../game.js 891721 1200 same
    node review/compare.cjs validated ../game.js 392015 2400 fresh
    node review/compare-report.cjs
    node review/test-comparison.cjs

新种子 392015 的 4,800 副首次比较了 dual5 和两个原版。随后为保留第 72 副的五张 10 炸弹打法，加了不随意留下孤张的保护。正式版验证时对同批 4,800 副重新运行合并策略，复用 independent.json 中两版基准结果（retest 模式）。上述 fresh 命令同时重算三版。最终净多赢 15 副，未证明长期胜率显著提高。对照页面只使用模拟局数据，不读取设备上的真实对局或存档。
