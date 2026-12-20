// 拍照姿势模板：主人发来的 9 张拼图截图，已用 sharp 逐张裁掉状态栏、上下深灰 / 黑边与底部按钮（见 scripts/crop-poses.mjs），
// 长边 ≤ 1280、JPEG q82，随 SW 离线预缓存。src 为站内相对路径，渲染时经 withBase() 挂到部署基址（兼容 GitHub Pages 子路径）。w / h 为裁切后像素，用来预留版面、避免图片加载时跳动。
export interface Pose { id: string; src: string; w: number; h: number; grid: string; hint: string }
const pose = (n: number, w: number, h: number, grid: string, hint: string): Pose =>
  ({ id: 'pose-0' + n, src: 'poses/pose-0' + n + '.jpg', w, h, grid, hint })

export const poses: Pose[] = [
  pose(1, 923, 1226, '九宫格', '米妮帽 · 城堡桥与小镇'),
  pose(2, 923, 1226, '四宫格', '小镇街角 · 米奇米妮合影'),
  pose(3, 1179, 784, '六宫格', '喷泉 · 壁画 · 圣诞花环'),
  pose(4, 923, 1226, '九宫格', '气球摊 · 城堡前'),
  pose(5, 923, 1226, '九宫格', '城堡 · 气球 · 比心'),
  pose(6, 923, 1226, '四宫格', '气球与城堡侧影'),
  pose(7, 923, 1227, '双图', '达菲耳朵 · 近景大头'),
  pose(8, 923, 1226, '四宫格', '跳跳虎 · 城堡 · 达菲'),
  pose(9, 923, 1226, '四宫格', '城堡远景 · 气球摊'),
]
