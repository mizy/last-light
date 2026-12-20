# 第一阶段资产清单

| assetId | 用途 | 来源 | 许可证 | 处理方式 | 降级 |
| --- | --- | --- | --- | --- | --- |
| `generated.district-lowpoly` | 地面、道路、建筑、玩家、居民、树木 | 本仓库 `src/ui/ThreeDemoScene.tsx` | 项目自有程序化代码 | Three.js 几何体运行时生成，单位按 `WORLD_SCALE=0.022` 投影 | 保留几何体本身，不依赖网络资源 |
| `ambientcg.snow006` | 现有雪地纹理资源记录 | 仓库已有 `public/assets/source-free/ambientcg` | 见 `public/assets/source-free/ambientcg/LICENSES.md` | 本阶段未接入默认场景 | 程序化地面材质 |
| `ambientcg.rocks001` | 现有岩石纹理资源记录 | 仓库已有 `public/assets/source-free/ambientcg` | 见 `public/assets/source-free/ambientcg/LICENSES.md` | 本阶段未接入默认场景 | 程序化地形几何 |

本阶段不下载外部素材。场景使用可追溯的程序化低模，因此没有新增二进制文件、第三方模型或网络资产请求。
