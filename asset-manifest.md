# 第一阶段资产清单

| assetId | 用途 | 来源 | 许可证 | 处理方式 | 降级 |
| --- | --- | --- | --- | --- | --- |
| `generated.district-lowpoly` | 地面、道路、建筑、玩家、居民、树木 | 本仓库 `src/ui/GameScene.tsx` | 项目自有程序化代码 | Three.js 几何体运行时生成，单位按 `WORLD_SCALE=0.022` 投影 | 保留几何体本身，不依赖网络资源 |
| `ambientcg.snow006` | 现有雪地纹理资源记录 | 仓库已有 `public/assets/source-free/ambientcg` | 见 `public/assets/source-free/ambientcg/LICENSES.md` | 本阶段未接入默认场景 | 程序化地面材质 |
| `ambientcg.rocks001` | 现有岩石纹理资源记录 | 仓库已有 `public/assets/source-free/ambientcg` | 见 `public/assets/source-free/ambientcg/LICENSES.md` | 本阶段未接入默认场景 | 程序化地形几何 |

本阶段不下载外部素材。场景使用可追溯的程序化低模，因此没有新增二进制文件、第三方模型或网络资产请求。

## 第一章 M1

商街、车库、药店、地堡灯和伤员为项目自制 Three.js 几何体与材质，见 src/ui。沿用角色占位与 docs/art-direction.md。无新增第三方素材、生成模型、提示词、离线加工或音频。混元候选件继续不入库。

- `char.protagonist.v1` 延用项目自有低模。运行 `python3 tools/build_character_placeholders.py protagonist-v1` 只重建主角，增加袖口、帽子、琥珀围巾、顶点颜色和位置边界，更新原清单 SHA-256。无骨骼。其他候选角色不随场景加载。
- `src/ui/GameScene.tsx` 中的标题夜景为项目自制 SVG。`src/ui/World.tsx` 街区按 0.022 比例投影，固定 42° 视场，镜头在玩家上方 11、向南偏 9，注视高度 0.35。接触阴影、路灯、打开的卷门、空药柜和第二盏地堡灯均在游戏内观察。

## 第一章 M2

新街区、室内、屋顶、维护通道、雪障和应急照明为项目自制 Three.js 程序化几何体，使用现有角色占位和系统字体。视觉依据 docs/art-direction.md，手工调整碰撞、材质、灯光和遮挡。无外部素材、模型生成、提示词或新增二进制资源。

## 第一章 M3

医疗区、折叠床、仪器、伤员卧姿、风棚挡板、车库房车和岗位灯由项目内 Three.js 几何体与材质制作，复用现有角色占位。参考项目 art-direction、bunker-design 和 character-design。按游戏镜头手调比例与灯光。无外部下载、生成模型、提示词、音频或额外授权依赖。

窄屏医疗室维持原有 42° 视场与俯角，按画幅拉开距离，关闭室内远雾。搭暖棚处清出挡住床的前景树，保留树桩。角色走位按世界时钟投影。

## M4 · 外围夜战

按项目 combat-design 和 art-direction 手工编写 Three.js 低模、积雪掩体、区域地标和警戒指示，复用项目角色与固定镜头。无新增下载、外部模型、生成提示、处理脚本或音频依赖。

## M5 · 地堡前院

项目自制 Three.js 低模门叶、接线柜、路障、担架、信标和接应棚，回访人物配有围巾、手灯、电台、急救箱或工具，复用玩家模型、战斗提示与镜头。来源为本仓库程序化几何和手写材质，按项目授权管理。无外部模型、生成提示词、音频或候选 GLB 引入。
