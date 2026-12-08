# ❄️ Maki Cat の小破站

> 二次元雪花冰蓝毛玻璃风格个人生活博客 —— 基于 **Next.js 15 (App Router) + React 19 + Tailwind CSS 4 + GitHub API + S3/R2 云存储** 构建。

## ✨ 核心特性

- **双主题极致毛玻璃体系**：支持 **冰晶雪昼（亮色）** 与 **极光雪夜（暗色）** 无闪烁平滑切换，搭配高饱和 `backdrop-filter`、折射高光描边与定制二次元冰雪视觉素材。
- **交互式 Canvas 飘雪引擎**：60fps 渲染虚焦雪点与旋转六角冰晶，随指针轻风视差飘动，导航栏支持一键切换「轻雪 / 暴雪 / 静止」，并自动尊重 `prefers-reduced-motion`。
- **Git MDX 内容引擎**：原生服务端编译 MDX，支持 GFM 表格、Shiki 代码语法高亮与一键复制、自定义 `<IceCallout>` / `<AnimeQuote>` 组件、滚动监听冰晶目录（TOC）与阅读进度条。
- **全功能生活与二次元模块**：
  - **文章档案馆 (`/posts`)**：分类、标签与关键词实时筛选 + 全局 `Ctrl/⌘ + K` 跨板块搜索。
  - **生活碎碎念 (`/moments`)**：瞬间墙、心情天气定位卡片、图片毛玻璃灯箱与冰晶点赞。
  - **二次元角落 (`/acg`)**：追番动画、独立游戏手账与歌单进度看板。
  - **悬浮冰晶 BGM 播放器**：内置 Web Audio API 冬日八音盒与极光和弦合成器，零外部失效链接，点击即享治愈雪夜旋律。
  - **Giscus 评论系统**：无缝集成 GitHub Discussions，自动同步明暗主题。
- **在线写作台 (`/studio`)**：
  - 支持撰写长文章（MDX 实时分屏预览）与生活碎碎念；
  - **云存储图床 (`/api/upload`)**：兼容 Cloudflare R2 / AWS S3 / 阿里云 OSS（支持 Ctrl+V 粘贴截图直传；本地未配置时自动降级保存至 `public/uploads/`）；
  - **GitHub API 一键发布 (`/api/publish`)**：自动提交 Commit 至 GitHub 仓库触发 Vercel / Cloudflare 自动构建（本地未配置 `GITHUB_TOKEN` 时自动写入 `content/` 目录）。
- **技术 SEO 与工程规范**：内置 `/sitemap.xml`、`/robots.txt`、`/rss.xml`、安全响应头、Timing-Safe 鉴权与 GitHub Actions CI 工作流。

---

## 🚀 本地启动

1. 安装 Node.js 20+（推荐 LTS v22）
2. 安装依赖并启动开发服务器：

```bash
npm install
npm run dev
```

3. 浏览器打开 [http://localhost:3000](http://localhost:3000) 即可预览。
4. 访问 `/studio` 测试在线写作与图片上传，本地开发默认管理口令为：`yuki-local-dev-token`。

---

## ☁️ GitHub + 云存储部署指南（推荐 Vercel + Cloudflare R2）

1. 将本仓库推送至你的 GitHub 仓库。
2. 在 [Vercel](https://vercel.com) 导入该 GitHub 仓库（框架自动识别为 Next.js）。
3. 复制 `.env.example` 中的变量，在 Vercel Project Settings → Environment Variables 中填入：
   - `NEXT_PUBLIC_SITE_URL`：你的正式域名
   - `STUDIO_ADMIN_TOKEN`：自定义高强度写作台口令
   - `GITHUB_TOKEN` / `GITHUB_OWNER` / `GITHUB_REPO` / `GITHUB_BRANCH`：创建具备 `Contents: Read and write` 权限的 Fine-grained PAT，即可在网页 `/studio` 一键发布文章自动触发重新部署
   - `S3_ENDPOINT` / `S3_REGION` / `S3_BUCKET` / `S3_ACCESS_KEY_ID` / `S3_SECRET_ACCESS_KEY` / `S3_PUBLIC_BASE_URL`：接入 Cloudflare R2（每月 10GB 免费存储 + 免出口流量费）或阿里云 OSS / AWS S3
   - `NEXT_PUBLIC_GISCUS_*`：前往 [giscus.app](https://giscus.app/zh-CN) 开启评论区

---

## 📁 目录结构

```text
yukilog/
├── content/                  # Git 托管内容仓库
│   ├── posts/*.mdx           # MDX 博客文章
│   ├── moments.json          # 生活碎碎念数据
│   └── acg.json              # 追番 / 游戏 / 歌单数据
├── public/images/            # 二次元冰雪插画与头像
└── src/
    ├── app/                  # Next.js 15 App Router 页面与 API
    ├── components/           # 毛玻璃 UI、飘雪、BGM 播放器、写作台
    └── lib/                  # MDX 引擎、S3/R2 图床、GitHub 发布器
```
