# AURA MIRROR 开发进度

## Milestone 1：Camera

- [x] 创建 Next.js 项目骨架
- [x] 完成电影感移动端首页
- [x] 用户点击后请求前置摄像头
- [x] 镜像显示摄像头画面
- [x] 处理权限拒绝与设备不可用
- [x] 退出时停止 MediaStreamTrack
- [ ] iPhone Safari 真机测试

## Milestone 2：Gesture

- [x] 加入 `@mediapipe/tasks-vision`
- [x] 本地托管 Gesture Recognizer 模型与 WASM
- [x] 显示手势、置信度和手部关键点
- [x] 限制推理频率并在后台暂停
- [x] 实现手势防抖和单次 Victory 触发
- [ ] iPhone Safari 三种手势真机稳定性测试

## Milestone 3：Interaction

- [x] Canvas 2D 环境粒子
- [x] 手掌坐标与镜像裁切映射
- [x] Open Palm 粒子爆发
- [x] Closed Fist 粒子聚拢
- [x] Victory 环形锁定反馈
- [x] 性能自动降级
- [ ] 真实设备粒子效果与帧率验收

## Milestone 4：Capture

- [x] 三秒倒计时与备用拍摄按钮
- [x] 截取镜像视频帧
- [x] 合成 1080 × 1440 海报
- [x] 保存、系统分享和重新拍摄
- [ ] Chrome 完整拍摄闭环人工验收
- [ ] iPhone Safari 保存与系统分享真机验收
