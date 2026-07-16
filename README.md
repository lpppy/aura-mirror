# AURA MIRROR

移动端优先的互动“灵魂显影镜”。通过本地摄像头手势识别控制粒子效果，并生成可保存、分享的 3:4 气场海报。

<p align="center">
  <img src="./docs/aura-mirror-preview.png" alt="AURA MIRROR 移动端效果预览" width="390" />
</p>

完整的安装、操作、手机测试和常见问题说明见 [USAGE.md](./USAGE.md)。

## 本地运行

```bash
pnpm install
pnpm dev
```

打开 [http://localhost:3000](http://localhost:3000)。摄像头在 localhost 可用；手机真机测试需要部署到 HTTPS 环境。

实时页面会识别 `Open_Palm`、`Closed_Fist` 和 `Victory`。模型与 WASM 均由项目本地提供，不依赖运行时 CDN。

- 张开手掌：从掌心持续释放粒子。
- 握拳：粒子向掌心收束、聚能。
- 比耶：触发三秒倒计时并生成 1080 × 1440 海报。

## 检查

```bash
pnpm lint
pnpm build
```

产品边界与验收标准见 `SPEC.md`，开发进度见 `TASKS.md`。
