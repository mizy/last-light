# 实现任务计划

## 本轮目标

把默认 React + Vite 入口切换为可玩的 Web 3D 第一阶段纵切片。

## 已完成

- 新增 `district-collision.ts`，定义地图边界、建筑碰撞盒和轴向滑动修正
- 新增 `world-projection.ts`，定义 Web PWA 世界坐标协议到 XZ 平面的公开快照协议
- 新增 `GameScene.tsx` 和响应式 HUD
- `main.tsx` 默认渲染 3D 场景
- 更新项目说明和资产来源记录

## 验证命令

```bash
pnpm build
git diff --check
```

## 停止条件

第一阶段只验证移动、碰撞、空间交互、相机、HUD 和桌面/移动布局。战斗、剧情和复杂资产管线留在后续节点。
