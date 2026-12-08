# Maki Cat の小破站 — Vercel 上线与全持久化配置指南

本指南带你把小破站免费部署到 **Vercel**，并配齐 **Giscus 真实评论区**、**GitHub 直连发布**、**Cloudflare R2 媒体云存储** 与 **Upstash Redis 持久化存储**（点赞数与碎碎念评论永不重置）。

---

## 第一步：把代码推到 GitHub 公开仓库
1. 在 GitHub 新建一个 **Public（公开）** 仓库，例如 `makicat-blog`（Giscus 需要公开仓库）。
2. 把本项目目录上传/推送到该仓库的 `main` 分支（注意：**不要上传 `.env.local`**，`.gitignore` 已默认忽略）。

---

## 第二步：接入 Giscus 真实评论区（3 分钟）
1. 进入你的 GitHub 仓库 → **Settings** → **General** → **Features** → 勾选开启 **Discussions**。
2. 安装官方 [Giscus GitHub App](https://github.com/apps/giscus) 并授权给你的博客仓库。
3. 打开 [giscus.app/zh-CN](https://giscus.app/zh-CN)：
   - 输入仓库名 `你的用户名/makicat-blog`；
   - Discussion 分类建议选 **Announcements**；
   - 复制页面下方生成代码里的 4 个参数：
     - `NEXT_PUBLIC_GISCUS_REPO`
     - `NEXT_PUBLIC_GISCUS_REPO_ID`
     - `NEXT_PUBLIC_GISCUS_CATEGORY`（通常为 `Announcements`）
     - `NEXT_PUBLIC_GISCUS_CATEGORY_ID`
4. 填好后，所有**文章正文页**与**友链留言板**立刻拥有真实 GitHub 评论，且自动随「冰晶水昼 / 极光雪夜」无闪烁切换主题。

---

## 第三步：配置 GitHub Contents API（在线 Studio 发文自动同步）
1. 打开 GitHub → **Settings** → **Developer settings** → **Personal access tokens** → **Fine-grained tokens** → **Generate new token**。
2. **Repository access** 选择 `Only select repositories` → 选中 `makicat-blog`。
3. **Permissions → Repository permissions** → 将 **Contents** 设为 **Read and write**，生成并复制 Token：
   - `GITHUB_TOKEN=github_pat_xxxx`
   - `GITHUB_OWNER=你的GitHub用户名`
   - `GITHUB_REPO=makicat-blog`
   - `GITHUB_BRANCH=main`

---

## 第四步：配置 Cloudflare R2 图床（永久存储图片 / GIF / 视频 / BGM）
1. 登录 [Cloudflare Dashboard](https://dash.cloudflare.com/) → **R2 Object Storage** → 新建存储桶（如 `makicat-media`，免费额度 10GB + 零流量费）。
2. 在桶设置 **Settings → Public Access** 中开启 `r2.dev` 公共子域（或绑定自己的域名如 `https://cdn.yourdomain.com`），记为 `S3_PUBLIC_BASE_URL`。
3. 在 R2 首页点 **Manage R2 API Tokens → Create API token**（权限选 `Object Read & Write`），拿到：
   - `S3_ENDPOINT=https://<你的AccountID>.r2.cloudflarestorage.com`
   - `S3_REGION=auto`
   - `S3_BUCKET=makicat-media`
   - `S3_ACCESS_KEY_ID=...`
   - `S3_SECRET_ACCESS_KEY=...`
   - `S3_PUBLIC_BASE_URL=https://pub-xxxx.r2.dev`

---

## 第五步：配置 Upstash Redis（点赞数 & 碎碎念评论永不重置）
1. 登录 [Vercel](https://vercel.com) 导入你的 GitHub 仓库。
2. 在项目 **Storage → Create Database → Upstash Redis**（或在 [console.upstash.com](https://console.upstash.com) 创建免费库），拿到：
   - `UPSTASH_REDIS_REST_URL`
   - `UPSTASH_REDIS_REST_TOKEN`
3. 只要配好这两个变量，`/api/likes` 和 `/api/moment-comments` 会自动切换到 Redis 实时读写，彻底避免 Vercel Serverless 重启导致点赞和碎碎念评论丢失。

---

## 第六步：在 Vercel 填入环境变量并部署
在 Vercel 项目 **Settings → Environment Variables** 中填入 `.env.example` 里的全部变量（记得把 `NEXT_PUBLIC_SITE_URL` 改为你的正式域名，如 `https://makicat-blog.vercel.app`），点击 **Deploy / Redeploy** 即可永久上线！
