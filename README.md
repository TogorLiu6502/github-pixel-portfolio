# GitHub Pixel Portfolio

一个以像素风交互场景承载个人作品集内容的短篇 vertical slice。玩家通过开场虹膜演出、磁带卡片、消防栓三击、水流、井口坠落、洞穴蜡烛和最终卡片完成一次完整探索。

## 技术栈

- [Vite](https://vitejs.dev/)：开发服务器与生产构建
- TypeScript：类型安全的项目代码
- [Phaser](https://phaser.io/)：2D 游戏场景与交互运行时

## 本地开发

要求 Node.js 20 或更新版本：

```bash
npm install
npm run dev
```

执行 `npm run dev` 后，按终端提示打开本地地址。

生产构建：

```bash
npm run build
```

Vite 默认将构建产物输出到 `dist/`；GitHub Pages 工作流会上传该目录。

## 内容占位

卡片文案和 GitHub、Email、Resume 链接集中在 `src/game/config/content.ts`。其中的示例链接需要替换为实际内容；配置参数集中在 `src/game/config/constants.ts`。

当前版本没有正式图片、字体或音频资源：角色、道具、粒子和占位音效均由代码生成，后续可按稳定的纹理 key 替换。

## GitHub Pages 部署

`.github/workflows/deploy.yml` 会在 `main` 分支推送或手动触发时执行以下流程：安装依赖、运行生产构建、上传 `dist/` 并通过 GitHub Pages 发布。工作流使用 Pages artifact，不依赖固定的仓库名。

首次启用时，在仓库的 **Settings → Pages → Build and deployment** 中将 **Source** 设置为 **GitHub Actions**。

### Vite base 路径

如果站点发布在项目页（地址形如 `https://<user>.github.io/<repository>/`），请在 `vite.config.ts` 的 `defineConfig` 中设置：

```ts
export default defineConfig({
  base: '/<repository-name>/',
});
```

将 `<repository-name>` 替换为实际仓库名。若发布在用户/组织页（仓库名为 `<user>.github.io`）或使用自定义域名，则通常使用 `base: '/'`。修改 `base` 后重新运行 `npm run build` 即可验证资源路径。
