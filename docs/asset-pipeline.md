# 美术资源管线

## 目录

- `public/assets/source` 保存可编辑源文件和授权信息。
- `public/assets/models` 保存 glTF / GLB 运行时模型。
- `public/assets/textures` 保存压缩后的颜色、法线和遮罩贴图。
- `public/assets/icons` 保存 SVG UI 图标。
- `src/assets/manifest.ts` 登记运行时资产 ID、尺寸、版本和可选加载策略。

## 流程

概念图 → 建模 → UV / 材质 → glTF 导出 → 尺寸和轴向检查 → 缩略图 → manifest 登记 → mz-3d-viewer 场景验收 → 版本归档。

正式资源接入前要记录来源和许可证。第三方模型不能只复制到 `public` 后直接使用。每次模型替换需要检查原点、朝向、脚底接触、材质亮度和相机裁切。

## 资源降级

场景应先加载占位几何，再异步替换正式资产。加载失败时保留占位物和可读错误状态，不能让整个场景变成空白画布。首版的帐篷、篝火和地台就是可接受的程序化占位资产。
