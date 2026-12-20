# 上海迪士尼导览图 · 地理核对

2026-12-20，以 [4f2c099 版核对记录](https://github.com/TonySMM/disneyland-pocket/blob/4f2c0999cfd7faa4018c53eb54b9091f7db3bb7f/docs/MAP_LAYOUT_AUDIT.md) 为基线。31 个体验、6 个休息或候场点、5 个互动摊位、54 个活动，共 **96 条**记录改用统一投影。图上方沿入口到城堡的方向，文中的左右均按图面描述。

![手绘底图与原始 OSM 节点的独立投影叠合](preview-stage9/osm-overlay.png)

## 如何读图

- 金色点线依次连接当前方案的地理锚点。直线可跨过湖面、建筑和围挡，步行要走园路。小圆标会为附近标记让位，离开原位时由细虚线和棕色小点标出锚点。放大后圆标逐步贴回锚点。相同场馆可以有多个独立活动。
- 入口和城堡不在同一经线上。沿米奇大道面向城堡时，地理北在图面竖直向上顺时针 **43.36°**，见左下罗盘。这样能与[官方大图][图]保持相近的阅读方向。若坚持地理北正上，入口会落在城堡的右下方。
- [新用户的默认 19 站](preview-stage9/route-19-map.png) 只用于演示与新建存档。地图按当前存档里的站点顺序绘制，地图数据不写入存档。用户编辑后的方案优先。原 key `disneyland:2026-12-23`、方案 ID 和站点 ID 均未改动。
- `osm` 共 15 条，采用有名称的 OSM 节点或建筑中心。`official-cross-ref` 共 70 条，采用 [ThemeParks.wiki 公开点位][点]，根据[园区目录][园]、[官方大图][图]和剧场、演出或见面会资料交叉核对。该标签不表示经纬度由园方发布。巡场活动的坐标代表参考区域，排队入口可能改变。
- `estimated` 共 11 条。五个摊位、三条巡游观看路段、一个城堡前观赏点、林间剧场及其休息点均为参考位置。个别标有剧场名称的建筑没有可靠排队入口。经纬度保留到原记录精度便于复算，不代表现场测绘精度。

## 重点修正与证据

| 项目 | 原图问题或旧位置 | 此次定位 | 依据 |
|---|---|---|---|
| 小熊维尼、旋转疯蜜罐 | 旧图手排，间隔过宽 | 维尼在右上，蜜罐在左下。两入口公开点位相距 **29.91 米**，图面距离 11.52 单位。393 宽总览中圆心为 36.89 CSS 像素，5× 时约 56.6 像素，连线一直采用原位 | [点]、[维尼建筑](https://www.openstreetmap.org/way/494342315)、[蜜罐设施](https://www.openstreetmap.org/way/404362685)、[局部图](preview-stage9/zoom-fantasyland.png) |
| 火腿金币钓钓乐、派对恐龙对对乐、三眼仔冲冲火箭 | 旧图把三个摊位横排在玩具区北部 | 三个项目都属于安迪玩具盒游戏，统一标在[玩具区步行道](https://www.openstreetmap.org/way/754485726)靠弹簧狗的一段。估计锚点位于弹簧狗左约 23 米、抱抱龙下约 38 米、胡迪左下约 115 米、[玩具盒欢宴广场](https://www.openstreetmap.org/node/4062642140)右上约 61 米。公开来源没有给出柜台坐标或先后顺序，图标错开只为便于点击 | [火腿]、[恐龙]、[三眼仔与巴斯](https://www.shanghaidisneyresort.com/zh-cn/experience/event/alien-rocket-launch)、[摊位]、[园区实拍报道](https://www.10100.com/article/23966133)、[局部图](preview-stage9/zoom-toystory.png) |
| 奇奇蒂蒂弹弹乐、史迪奇星球投投乐 | 原先仅按园区画点 | 分别参考探险岛奇奇蒂蒂交易站及明日世界 [E 空间](https://www.openstreetmap.org/node/4062772650)旁的道路。具体柜台仍待现场定位 | [弹弹乐]、[投投乐]、[摊位]、[点] |
| 奇想花园 | 左右已纠正，原来的前后关系仍偏平 | 小飞象在左上，旋转木马在右下。漫威英雄总部在花园左侧，靠明日世界。中心保留环湖、桥及城堡前水道 | [图]、[花园]、[局部图](preview-stage9/zoom-gardens.png) |
| 米奇大街与童话书 | 大剧院与城堡舞台容易混淆 | 童话书取米奇大道左侧的乐园内入口，[大剧院主体](https://www.openstreetmap.org/node/4762962773)偏左下。飞雪时刻沿街道轴线，城堡灯光秀在花园前场 | [剧院]、[冬季]、[米奇大道](https://www.openstreetmap.org/way/490511410) |
| 冰雪奇缘、矿山车、热力追踪 | 原梦幻世界与动物城的分区尺度失真 | 林间剧场取[剧场轮廓](https://www.openstreetmap.org/way/405016993)靠游人步道边，靠玩具区。矿山车在热力追踪左下，晶彩奇航在城堡后偏左 | [图]、[点]、[动物城建筑](https://www.openstreetmap.org/way/1234934044) |
| 明日世界与宝藏湾 | 老底图的项目间距和湖岸形状不一致 | 创极速光轮入口在巴斯光年上方。加勒比海盗入口在凡迭戈剧院左上，独木舟码头位于大湖左岸 | [图]、[凡迭戈]、[点] |
| 探险岛 | 旧图把东南片区画成近似竖排 | 玲娜贝儿萌友小站在[部落丰盛堂](https://www.openstreetmap.org/way/483566302)旁，靠奇想花园。雷鸣山漂流、绳索挑战道、飞越地平线由左到右，飞越入口更靠右下 | [图]、[朋友]、[点] |

## 数据、许可与复算

地图数据 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)。本仓库中提取和加工的 OSM 数据按 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 提供。使用 [OSM 官方 Map API 的园区范围](https://api.openstreetmap.org/api/0.6/map.json?bbox=121.6501,31.1405,121.6626,31.1508)，无需运行时联网。官方导览图仅用于人工比对，未复制园方美术。

- [原始节点与线段子集](../data-research/geo-osm-source.json)保留 2,717 个节点、121 条 way，包括[园界](https://www.openstreetmap.org/way/494725605)、75 段步行路、20 个水体外环及内环、5 段漂流水道、20 个建筑轮廓。水体按[宝藏湾大湖](https://www.openstreetmap.org/relation/6061526)与[晶彩奇航](https://www.openstreetmap.org/relation/6061541)的 outer / inner 关系留岛。另有[花园湖](https://www.openstreetmap.org/way/483565969)、[城堡前水道](https://www.openstreetmap.org/way/494769522)等。原始子集只用于复核，不打包进手机应用。
- [地图快照](../data-research/geo-layout.json)保存简化后的 WGS84 经纬度和 OSM 对象 ID。园界包含后台、办公区及建设区，图中淡金色虚线标示其可见部分。OSM 没有八个完整分区面。对照导览图，为八区选定共 86 个道路、建筑、绿化等 OSM 控制点，ID 见 `regionNodes`。控制点的连接、底色和游客区外廓为 **estimated**。八区合并后向外缓冲 22 米再内收 12 米，与总园界相交并概括到 4 米，最终用曲线画深蓝游客区外沿。艺术化的外沿与插画不参与距离校验。
- [项目快照](../data-research/geo-points.json)和地图共用 [投影函数](../src/geo.ts)。取[城堡建筑中心](https://www.openstreetmap.org/way/494348161) (31.145746, 121.6553247) 为画布 (190, 246)，取[米奇大道南端](https://www.openstreetmap.org/node/4826950044) (31.1434257, 121.6578848) 为轴线控制点。局部等距圆柱投影取 R = 6,371,008.8 米，东向为 R × Δ经度弧度 × cos(31.144°)，北向为 R × Δ纬度弧度。旋转后翻转屏幕 y 轴，统一按 0.385 画布单位/米缩放到 400 × 540。不同屏高不再拉伸纵轴。
- 运行 `npx tsx scripts/project-map.ts data-research/geo-osm-source.json` 输出下表，并核验 86 个控制点和 121 个对象的原始折点。重复端点计入，共 2,797 个顶点到对应显示折线的最大误差为 **0.376 米**。这个数值仅表示抽稀与画布舍入误差，不含 OSM 原始标注误差、移动摊位、图钉避让或插画变形。

## 实测

[393 × 660](preview-stage9/map-660.png) · [393 × 720](preview-stage9/map-720.png) · [393 × 852](preview-stage9/map-852.png) · [活动开启](preview-stage9/activities-on.png) · [全图层](preview-stage9/layers.png)

Chromium 与 Playwright WebKit 均按以上三种尺寸、3 倍设备像素测试。19 个路线编号和 18 个方向箭头均存在，路径顶点逐个匹配原始投影锚点。检查总览、活动层、全图层、连线模式、放大与平移、三处局部放大，未发现文字、圆标、角标或控件彼此遮盖。项目与活动按压位移均为 0.00px。单指平移、双指缩放、下拉关闭详情和灯箱、右划卡片完整循环均通过。用上一版在独立浏览器中修改和删站后的 18 站存档，核对刷新后整个存档字符串一致，未读取或改写手机存档。

## 12 月 23 日周三的截图核对

主人 12 月 20 日提供的官方 App 截图 0、1、2、3 依次覆盖第 1–6、7–12、13–18、15–19 站。截图 0 与 3 给出开闭园时间 **08:30–21:30**。以入园当日 App 为准。14 项游乐、1 项付费互动、4 项活动。快通覆盖其中 6 站，小飞侠天空奇遇可插入梦幻世界，雷鸣山漂流保留维修锁定。原始截图不随公开仓库上传。

| 序号 | 截图条目 | 存档类型及 ID | 33VIP |
|---|---|---|---|
| 1 | 疯狂动物城：热力追踪 | `place:zoo` | — |
| 2 | 小熊维尼历险记 | `place:pooh` | 快通 |
| 3 | 旋转疯蜜罐 | `place:honey` | — |
| 4 | 七个小矮人矿山车 | `place:mine` | 快通 |
| 5 | 冰雪奇缘：欢唱盛会 | `show:frozen` | — |
| 6 | 胡迪牛仔嘉年华 | `place:woody` | — |
| 7 | 抱抱龙冲天赛车 | `place:rex` | — |
| 8 | 弹簧狗团团转 | `place:slinky` | — |
| 9 | 火腿金币钓钓乐 - 安迪玩具盒游戏 | `place:hamm` | — |
| 10 | 创极速光轮 - 雪佛兰呈献 | `place:tron` | 快通 |
| 11 | 巴斯光年星际营救 | `place:buzz` | 快通 |
| 12 | 米奇妙游童话书 | `show:mickey-book` | — |
| 13 | 萌友小站见面会 - 与玲娜贝儿见面 | `show:linabell` | — |
| 14 | 古迹探索营的绳索挑战道 | `place:ropes` | — |
| 15 | 翱翔·飞越地平线 | `place:soaring` | 快通 |
| 16 | 风暴来临：杰克船长之惊天特技大冒险 | `show:stunt` | — |
| 17 | 加勒比海盗——沉落宝藏之战 | `place:pirates` | 快通 |
| 18 | 晶彩奇航 | `place:grotto` | — |
| 19 | 幻想曲旋转木马 | `place:carousel` | — |

## 96 条锚点

下表英文项目名对应[公开坐标记录][点]，OSM 对象链接可直接核对。巡游与共址场馆的重复坐标为有意保留。

| ID | 项目或活动 | 纬度 | 经度 | 投影 x, y | source | 位置依据 |
|---|---|---:|---:|---:|---|---|
| `zoo` | 疯狂动物城：热力追踪 | 31.1483936 | 121.6555852 | 274.76, 170.15 | official-cross-ref | Zootopia: Hot Pursuit |
| `soaring` | 翱翔·飞越地平线 | 31.1462046 | 121.6608093 | 349.59, 369.70 | official-cross-ref | Soaring Over the Horizon |
| `tron` | 创极速光轮 - 雪佛兰呈献 | 31.1442413 | 121.6525451 | 71.73, 222.91 | official-cross-ref | TRON Lightcycle Power Run – Presented by Chevrolet |
| `pirates` | 加勒比海盗——沉落宝藏之战 | 31.1475419 | 121.6575069 | 300.92, 245.00 | official-cross-ref | Pirates of the Caribbean Battle for the Sunken Treasure |
| `mine` | 七个小矮人矿山车 | 31.1476374 | 121.6554942 | 250.11, 191.39 | osm | [node/4062586398](https://www.openstreetmap.org/node/4062586398) |
| `peter` | 小飞侠天空奇遇 | 31.1457853 | 121.6536451 | 146.41, 202.52 | official-cross-ref | Peter Pan’s Flight |
| `pooh` | 小熊维尼历险记 | 31.1478273 | 121.6545967 | 231.78, 162.91 | official-cross-ref | The Many Adventures of Winnie the Pooh |
| `buzz` | 巴斯光年星际营救 | 31.1431216 | 121.6534521 | 62.98, 280.58 | osm | [node/4062667712](https://www.openstreetmap.org/node/4062667712) |
| `rapids` | 雷鸣山漂流 | 31.1452853 | 121.6589059 | 271.86, 350.43 | official-cross-ref | Roaring Rapids |
| `rex` | 抱抱龙冲天赛车 | 31.1455151 | 121.6524042 | 105.41, 179.72 | official-cross-ref | Rex’s Racer |
| `dumbo` | 小飞象 | 31.144737 | 121.6555725 | 166.94, 283.64 | osm | [way/494510470](https://www.openstreetmap.org/way/494510470) · 建筑中心 |
| `carousel` | 幻想曲旋转木马 | 31.1446927 | 121.6570208 | 204.22, 321.45 | osm | [node/4062656450](https://www.openstreetmap.org/node/4062656450) |
| `grotto` | 晶彩奇航 | 31.1459039 | 121.6542351 | 165.61, 213.68 | osm | [node/4062597432](https://www.openstreetmap.org/node/4062597432) |
| `honey` | 旋转疯蜜罐 | 31.1475592 | 121.6546227 | 224.59, 171.90 | official-cross-ref | Hunny Pot Spin |
| `castle` | 奇幻童话城堡 | 31.145746 | 121.6553247 | 190.00, 246.00 | osm | [way/494348161](https://www.openstreetmap.org/way/494348161) · 建筑中心 |
| `story` | 漫游童话时光 | 31.146034 | 121.6551375 | 193.48, 232.33 | official-cross-ref | “Once Upon a Time” Adventure |
| `maze` | 爱丽丝梦游仙境迷宫 | 31.1467518 | 121.65528 | 218.37, 213.57 | osm | [node/4062601091](https://www.openstreetmap.org/node/4062601091) |
| `woody` | 胡迪牛仔嘉年华 | 31.1462171 | 121.6530607 | 143.54, 174.38 | official-cross-ref | Woody’s Roundup |
| `slinky` | 弹簧狗团团转 | 31.1453798 | 121.6528303 | 112.79, 194.65 | official-cross-ref | Slinky Dog Spin |
| `ropes` | 古迹探索营的绳索挑战道 | 31.1457959 | 121.6595384 | 303.72, 350.45 | osm | [node/11464749602](https://www.openstreetmap.org/node/11464749602) |
| `trail` | 古迹探索营的探索步行道 | 31.1461511 | 121.6599404 | 324.87, 349.50 | official-cross-ref | Vista Trail at Camp Discovery |
| `camp` | 小勇者营地 | 31.1455727 | 121.6591714 | 287.38, 348.16 | official-cross-ref | Junior Explorers Camp |
| `jets` | 喷气背包飞行器 | 31.1437585 | 121.6543956 | 106.83, 284.49 | osm | [way/494979837](https://www.openstreetmap.org/way/494979837) · 建筑中心 |
| `pixar` | 皮克斯奇旅 | 31.1431609 | 121.6531612 | 56.38, 272.04 | official-cross-ref | Pixar Adventurous Journey |
| `stitch` | 太空对话史迪奇 | 31.1434239 | 121.6540259 | 87.15, 285.60 | osm | [node/4062667177](https://www.openstreetmap.org/node/4062667177) |
| `grid` | 创界：雪佛兰数字挑战 | 31.1438062 | 121.6525742 | 59.71, 237.19 | official-cross-ref | TRON Realm, Chevrolet Digital Challenge |
| `canoes` | 探险家独木舟 | 31.1459222 | 121.6578404 | 262.20, 303.80 | official-cross-ref | Explorer Canoes |
| `ship` | 探秘海妖复仇号 | 31.1471123 | 121.6586222 | 318.00, 286.43 | osm | [node/4062608061](https://www.openstreetmap.org/node/4062608061) |
| `splash` | 船奇戏水滩 | 31.1470234 | 121.6578649 | 295.22, 270.14 | osm | [node/4062601538](https://www.openstreetmap.org/node/4062601538) |
| `marvel` | 漫威英雄总部 | 31.1446573 | 121.6543635 | 132.39, 255.71 | osm | [way/483567881](https://www.openstreetmap.org/way/483567881) · 建筑中心 |
| `iron` | 漫威英雄总部 – 变身钢铁侠 | 31.1446753 | 121.6543718 | 133.14, 255.35 | official-cross-ref | Become Iron Man at the Marvel Universe |
| `marvel-rest` | 漫威英雄总部 · 室内暖气休息 | 31.1446573 | 121.6543635 | 132.39, 255.71 | osm | [way/483567881](https://www.openstreetmap.org/way/483567881) · 建筑中心 |
| `storybook` | 华特迪士尼大剧院 · 米奇妙游童话书 | 31.1437983 | 121.6565483 | 165.35, 337.40 | official-cross-ref | Mickey’s Storybook Adventure |
| `forest` | 林间剧场 | 31.146738 | 121.6529309 | 155.39, 154.90 | estimated | [way/405016993](https://www.openstreetmap.org/way/405016993) · 林间剧场临路侧 |
| `theatre` | 凡迭戈剧院 | 31.147157 | 121.6591248 | 332.70, 297.68 | official-cross-ref | Eye of the Storm: Captain Jack’s Stunt Spectacular |
| `stitch-rest` | 太空对话史迪奇 · 室内候场 | 31.1434239 | 121.6540259 | 87.15, 285.60 | osm | [node/4062667177](https://www.openstreetmap.org/node/4062667177) |
| `pirates-queue` | 加勒比海盗室内排队区 | 31.1475419 | 121.6575069 | 300.92, 245.00 | official-cross-ref | Pirates of the Caribbean Battle for the Sunken Treasure |
| `plinko` | 派对恐龙对对乐 - 安迪玩具盒游戏 | 31.1452417 | 121.652649 | 103.90, 194.39 | estimated | [way/754485726](https://www.openstreetmap.org/way/754485726) · 路段参考点 |
| `hamm` | 火腿金币钓钓乐 - 安迪玩具盒游戏 | 31.1452417 | 121.652649 | 103.90, 194.39 | estimated | [way/754485726](https://www.openstreetmap.org/way/754485726) · 路段参考点 |
| `rocket` | 三眼仔冲冲火箭（页面现为巴斯光年主题） | 31.1452417 | 121.652649 | 103.90, 194.39 | estimated | [way/754485726](https://www.openstreetmap.org/way/754485726) · 路段参考点 |
| `chip` | 奇奇蒂蒂弹弹乐 | 31.1455906 | 121.6590542 | 284.78, 344.66 | estimated | 奇奇蒂蒂交易站附近 |
| `toss` | 史迪奇星球投投乐 | 31.144316 | 121.6533104 | 94.31, 239.84 | estimated | [way/796565248](https://www.openstreetmap.org/way/796565248) · 路段参考点 |
| `parade` | 米奇童话专列 | 31.1441254 | 121.6558258 | 155.72, 309.05 | estimated | [way/403969018](https://www.openstreetmap.org/way/403969018) · 路段参考点 |
| `winter` | 迪士尼奇幻冬日巡游 | 31.1451742 | 121.6572474 | 224.41, 312.17 | estimated | [way/403969018](https://www.openstreetmap.org/way/403969018) · 路段参考点 |
| `snow` | 米奇的奇妙飞雪时刻 | 31.1437194 | 121.6576798 | 193.17, 368.32 | official-cross-ref | Mickey’s Snow Magic |
| `olaf` | “奇妙有你”欢庆团：雪宝的冬日温暖 | 31.1453316 | 121.6559894 | 195.53, 275.62 | official-cross-ref | Star Squad: Join Olaf for a Cozy Celebration |
| `tree` | 米奇魔法圣诞树亮灯礼 | 31.1447684 | 121.6567547 | 199.36, 312.40 | official-cross-ref | Mickey’s Magical Tree Lighting Ceremony |
| `frozen` | 冰雪奇缘：欢唱盛会 | 31.146738 | 121.6529309 | 155.39, 154.90 | estimated | [way/405016993](https://www.openstreetmap.org/way/405016993) · 林间剧场临路侧 |
| `stunt` | 风暴来临：杰克船长之惊天特技大冒险 | 31.147157 | 121.6591248 | 332.70, 297.68 | official-cross-ref | Eye of the Storm: Captain Jack’s Stunt Spectacular |
| `winter-night` | 欢庆迪士尼奇幻冬日季 | 31.1452705 | 121.6559643 | 193.06, 276.89 | official-cross-ref | A Celebration of Disney Winter Frostival |
| `night` | 奇梦之光幻影秀 | 31.1452829 | 121.6558568 | 190.56, 273.80 | official-cross-ref | ILLUMINATE! A Nighttime Celebration |
| `birthday` | 奇妙在身边：10岁生日特别欢庆 | 31.1453672 | 121.6559213 | 194.76, 272.80 | official-cross-ref | Magic Together: A Special 10th Birthday Celebration |
| `mickey-book` | 米奇妙游童话书 | 31.1437983 | 121.6565483 | 165.35, 337.40 | official-cross-ref | Mickey’s Storybook Adventure |
| `linabell` | 萌友小站见面会 - 与玲娜贝儿见面 | 31.1454557 | 121.6581574 | 256.93, 326.30 | official-cross-ref | Meet LinaBell - Friendship Point |
| `heart` | “奇妙之心”城堡秀 | 31.1453213 | 121.6557769 | 189.56, 270.59 | official-cross-ref | The Heart of Magic |
| `friendship` | “友谊号”：达菲和朋友们的特别巡游 | 31.1441359 | 121.6540276 | 108.12, 263.49 | estimated | [way/494346594](https://www.openstreetmap.org/way/494346594) · 路段参考点 |
| `pirate-life` | 海盗大人生 | 31.1471992 | 121.6588743 | 327.27, 290.06 | official-cross-ref | A Pirate’s Life for You! |
| `hundred` | 百亩森林里的欢庆会 | 31.1472242 | 121.6541701 | 202.69, 170.95 | official-cross-ref | A Special Celebration in the Hundred Acre Wood |
| `clock` | 玲娜贝儿的钟楼欢庆“十”光 | 31.1436515 | 121.6578796 | 196.50, 375.46 | official-cross-ref | Celebrate the 10th Birthday with LinaBell at the Entry Portal |
| `swing` | 圣诞摇摆舞 | 31.1438171 | 121.6575205 | 191.80, 361.28 | official-cross-ref | Christmas Swing |
| `club` | E空间聚乐部 | 31.1442668 | 121.6531512 | 88.62, 237.36 | official-cross-ref | Club Destin-E |
| `bin` | 迪士尼小推：神奇回收箱 | 31.1437495 | 121.6534345 | 80.96, 260.59 | official-cross-ref | Disney Xiaotui: The Magical Recycle Bin |
| `zoo-life` | 迪士尼疯狂动物城生活秀 | 31.148285 | 121.6554017 | 266.68, 168.91 | official-cross-ref | Disney Zootopia Comes Alive |
| `festival` | 梦幻节 | 31.1471137 | 121.6544733 | 207.52, 182.01 | official-cross-ref | Fantasy Festival |
| `tales` | 梦幻故事会 | 31.1471913 | 121.6542317 | 203.36, 173.52 | official-cross-ref | Fantasy Storytelling |
| `holiday` | 点亮奇妙节日 | 31.1452406 | 121.6560532 | 194.55, 280.06 | estimated | [way/796565273](https://www.openstreetmap.org/way/796565273) · 路段参考点 |
| `roaming` | 海盗氛围 | 31.1473844 | 121.6586443 | 326.59, 278.51 | official-cross-ref | Pirates Roaming |
| `carols` | 上海迪士尼度假区圣诞欢唱团 | 31.1435765 | 121.6577297 | 190.30, 374.03 | official-cross-ref | Shanghai Disney Resort Carolers |
| `band` | 上海迪士尼乐团 | 31.1436976 | 121.6576476 | 191.67, 368.19 | official-cross-ref | Shanghai Disneyland Band |
| `stitch-live` | 太空对话史迪奇 – 与史迪奇互动 | 31.1434492 | 121.6540779 | 89.28, 286.12 | official-cross-ref | Space Chat With Stitch – Interact with Stitch |
| `swabbie` | 水手打斗 | 31.1471968 | 121.6588383 | 326.24, 289.23 | official-cross-ref | Swabbie Fight |
| `taichi` | 唐式太极 | 31.1441582 | 121.6561598 | 165.58, 316.43 | official-cross-ref | Tai Chi with Character |
| `jam` | 分类回收杂物打 | 31.1442317 | 121.6543063 | 118.36, 267.51 | official-cross-ref | The JAMMitors |
| `soldiers` | 绿色奇兵:欢乐玩具桶 | 31.1452739 | 121.6527219 | 106.79, 195.22 | official-cross-ref | Toy Soldiers Bucket O' Fun |
| `troupe` | 吟游剧团 | 31.1470654 | 121.6544893 | 206.53, 183.92 | official-cross-ref | Traveling Troubadours |
| `voodoo` | 巫毒巷打斗 | 31.1475181 | 121.6579869 | 313.01, 257.81 | official-cross-ref | Voodoo Alley Fight |
| `mickey` | 奇想花园见面会 - 与米奇见面 | 31.1446334 | 121.655151 | 152.67, 276.26 | official-cross-ref | Meet Mickey - Gardens of Imagination |
| `royalty` | 奇幻童话城堡见面会 - 与迪士尼王室见面 | 31.1458419 | 121.6550088 | 184.40, 235.07 | official-cross-ref | Meet Disney Royalty - Enchanted Storybook Castle |
| `patrol` | 复仇者联盟巡逻 | 31.1441303 | 121.6531821 | 85.43, 242.39 | official-cross-ref | Avengers’ Patrol |
| `kevin` | 偶遇凯文 | 31.1463133 | 121.6594276 | 315.97, 331.56 | official-cross-ref | Catch a Glimpse of Kevin |
| `avengers` | 漫威英雄总部见面会 - 与复仇者联盟见面 | 31.1446669 | 121.6544981 | 136.26, 258.79 | official-cross-ref | Heroic Encounter at the Marvel Universe |
| `chip-meet` | 奇奇蒂蒂淘淘铺 – 与奇奇蒂蒂见面 | 31.1455906 | 121.6590542 | 284.78, 344.66 | official-cross-ref | Meet Chip & Dale at Chip & Dale’s Trading Post |
| `donald` | 梦幻世界见面会 - 与唐老鸭和朋友们见面 | 31.1455117 | 121.6540324 | 148.69, 220.78 | official-cross-ref | Meet Donald and Friends - Fantasyland |
| `duffy` | 米奇大街见面会 - 与达菲和朋友们见面 | 31.1449099 | 121.6577056 | 228.85, 331.92 | official-cross-ref | Meet Duffy and Friends - Mickey Avenue |
| `goofy` | 米奇大街见面会 - 与高飞和朋友们见面 | 31.1437444 | 121.6574221 | 187.04, 361.06 | official-cross-ref | Meet Goofy and Friends - Mickey Avenue |
| `jack` | 史派罗秘密基地见面会 - 与杰克船长见面 | 31.1472115 | 121.6583754 | 314.34, 277.13 | official-cross-ref | Meet Jack Sparrow at the Sparrow’s Nest |
| `judy` | 动物城警局招募中心 - 与朱迪和尼克见面 | 31.1485216 | 121.6551543 | 267.04, 155.32 | official-cross-ref | Meet Judy & Nick at Zootopia Police Department Recruitment Center |
| `minnie` | 梦幻世界见面会 - 与米妮和朋友们见面 | 31.1462316 | 121.6536233 | 158.95, 188.08 | official-cross-ref | Meet Minnie Mouse and Friends - Fantasyland |
| `pixar-meet` | 明日世界见面会 - 和皮克斯朋友们见面 | 31.1436266 | 121.6532729 | 73.05, 260.35 | official-cross-ref | Meet Pixar Characters at Tomorrowland |
| `santa-goofy` | 米奇大街见面会 - 圣诞高飞见面 | 31.1437744 | 121.6573221 | 185.26, 357.61 | official-cross-ref | Meet Santa Goofy - Mickey Avenue |
| `spider` | 漫威英雄总部见面会 - 与蜘蛛侠见面 | 31.1447032 | 121.6545343 | 138.29, 258.57 | official-cross-ref | Meet Spider-Man at the Marvel Universe |
| `portal` | 太空传送门见面会 - 与《星际宝贝》中的朋友见面 | 31.1436806 | 121.6538415 | 89.78, 272.97 | official-cross-ref | Meet the Friends from Lilo & Stitch at Galaxy Gathering |
| `up` | 欢笑聚友会见面会 - 与《飞屋环游记》中的朋友见面 | 31.1464901 | 121.6599306 | 334.57, 338.71 | official-cross-ref | Meet the Character from UP at Happy Circle |
| `pooh-meet` | 百亩森林见面会 | 31.1477915 | 121.6547937 | 235.98, 168.98 | official-cross-ref | Meet a friend from the Hundred Acre Wood |
| `toy-meet` | 友情驿站见面会 - 与您喜爱的玩具朋友见面 | 31.1459231 | 121.6527045 | 125.41, 174.57 | official-cross-ref | Meet your Favorite Toys at The Meeting Post |
| `annual` | 年卡专享 - 在欢笑聚友会与迪士尼朋友见面 | 31.1464794 | 121.6598467 | 332.02, 336.93 | official-cross-ref | Annual Pass Exclusive Character Greeting at Happy Circle |

## 阶段 10 · 看烟花位置（主人截图图 1）

4 个烟花位独立成「烟花位」图层（默认开启），不并入全园机位（仍为 0），也不写进路线存档。坐标取自 [OSM 2026-12-20 快照](https://api.openstreetmap.org/api/0.6/map.json?bbox=121.6530,31.1430,121.6590,31.1475)，与项目锚点同用 `src/geo.ts` 的投影公式。原始数据见 `data-research/geo-fireworks.json`。

| 徽章 | 位置 | 纬度 | 经度 | 投影 x, y | 距城堡 | OSM 依据 |
|---|---|---:|---:|---:|---:|---|
| 烟1 | 奇想花园桥左侧 | 31.1445382 | 121.6559744 | 171.81, 299.94 | ≈150 m | [way/494344325](https://www.openstreetmap.org/way/494344325) 花园湖西侧人行桥（bridge=yes）两端节点中点 |
| 烟2 | 奇想花园桥右侧 | 31.1443257 | 121.6566259 | 182.92, 322.94 | ≈200 m | [way/494344328](https://www.openstreetmap.org/way/494344328) 花园湖东侧人行桥，离旋转木马最近的一座 |
| 烟3 | 城堡正对面中间 | 31.1451683 | 121.6559682 | 190.16, 280.17 | ≈90 m | [node/4867509142](https://www.openstreetmap.org/node/4867509142)，同时落在城堡正面步道 way/796565273 与园区中轴线 way/494365790 上 |
| 烟4 | 城堡北面 | 31.1468571 | 121.6541138 | 190.40, 180.96 | ≈170 m | 园区中轴线 [way/494365790](https://www.openstreetmap.org/way/494365790)（note=Park Center Line）在城堡塔尖插画外的第一处开阔点 |

全园视图较挤，徽章会被小飞象、旋转木马和路线站点挤开。偏离原位时，一条深紫红虚线连回暖金星芒标出的真实落点。放大后 4 个徽章都落在原位。

## 核对来源

[图]: https://static.shanghaidisneyresort.com/web-img-gallery/park-map-260227.pdf
[园]: https://www.shanghaidisneyresort.com/zh-cn/experience?group=all-funs
[点]: https://api.themeparks.wiki/v1/entity/6e1464ca-1e9b-49c3-8937-c5c6f6675057/children
[演出]: https://www.shanghaidisneyresort.com/zh-cn/experience?group=entertainment
[朋友]: https://www.shanghaidisneyresort.com/zh-cn/experience?group=characters
[冬季]: https://www.shanghaidisneyresort.com/zh-cn/experience?group=seasonal-events-2
[剧院]: https://shcorporate.shanghaidisneyresort.com/wp-content/uploads/2021/06/%E6%96%B0%E9%97%BB%E7%A8%BF-%E4%B8%8A%E6%B5%B7%E8%BF%AA%E5%A3%AB%E5%B0%BC%E5%BA%A6%E5%81%87%E5%8C%BA%E5%B0%86%E4%B8%BA%E4%B8%BB%E9%A2%98%E4%B9%90%E5%9B%AD%E5%86%85%E5%85%A8%E6%96%B0%E8%88%9E%E5%8F%B0%E5%89%A7%E6%8F%AD%E5%B9%95.pdf
[凡迭戈]: https://www.shanghaidisneyresort.com/article/AnnounceCovid?channel_link_type=web&tracking_id=20220629-Menu-PrakNotice
[官方攻略]: https://www.shanghaidisneyresort.com/gonglve/post/inspirational/shdr-only?source=gonglve-0802-push
[花园]: https://westcoaster.squarespace.com/home/2018/03/18/shanghai-disneyland-guide-gardens-of-imagination
[甜心]: https://www.shanghaidisneyresort.com/zh-cn/experience/shop/sweethearts-confectionery
[商店方位]: https://post.smzdm.com/p/681564/
[互动]: https://www.shanghaidisneyresort.com/zh-cn/experience?group=activities
[恐龙]: https://www.shanghaidisneyresort.com/zh-cn/experience/event/partysaurus-plinko
[火腿]: https://www.shanghaidisneyresort.com/zh-cn/experience/event/hamms-coin-catcher-event
[弹弹乐]: https://www.shanghaidisneyresort.com/zh-cn/experience/event/chip-dale-lob-a-log-game
[投投乐]: https://www.shanghaidisneyresort.com/zh-cn/experience/event/stitch-planet-toss
[摊位]: https://travelnews.qunar.com/qa_strategy/shanghai-disney-hidden-game-skills

[官方大图][图]、[全园目录][园]、[演出目录][演出]、[角色目录][朋友]和[冬季目录][冬季]用来核对范围。[度假区开演公告][剧院]和[剧院旧公告][凡迭戈]只用于确认场馆名称。[独立点位数据][点]、[花园实地记录][花园]、[商店方位记录][商店方位]及[摊位记录][摊位]用于补充相对位置，不引用其中的历史营业时间。
