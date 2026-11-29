# 首页文字选区

参考：https://imdaryl.com/ （2026-11-29 检查线上 CSS、脚本与实际选区）

参考站使用 `::selection` 提供浅色蓝底（18% 透明度；深色 28%），
通过 `selectionchange`、Selection/Range API 和文本节点的 `getClientRects()`
计算选区外包围框。Canvas 绘制轻微抖动的边框、角点和宽高标注，
并在滚动、窗口变化时重绘。参考站还有联动页面标尺和链接悬停框。

本项目只迁移文字选区交互，限首页：

- `src/styles/home.css` 使用现有蓝紫色 `--notebook-accent` 的 22% 透明度和 `--ll-ink`，随主题变化。
- `src/components/home/SelectionFrame.astro` 使用轻量 SVG 绘制手绘框、角点和合并的宽高标注；不引入依赖。
- 保留浏览器原生选区和复制；装饰设置 `pointer-events: none`、`aria-hidden` 和 `user-select: none`。
- 逐个测量选中的文本片段，避免跨元素时把整块布局误算进去。
- 用 requestAnimationFrame 合并选区、滚动、resize 和容器尺寸变化触发的更新；静止时不持续绘制。
- 触屏仅保留高亮；减少动态效果偏好关闭淡入淡出；强制颜色和打印隐藏装饰。

手动验收：单行、换行、跨链接选区；滚动后的框位置；清空选区；浅深色主题；复制内容不包含尺寸；触屏及减少动态效果模式。
