# Maki Cat の小破站

一个基于 Next.js 15、React 19 与 Tailwind CSS 4 构建的二次元蓝调雪境风格全栈个人网站，用于记录技术文章与开源项目、生活碎碎念、AI 绘图与游戏插画、冬日歌单以及番剧与游戏足迹。

- 在线访问：[https://makicat.cn](https://makicat.cn)
- 保姆级部署文档：[DEPLOY.md — 独立服务器 + 域名 + 宝塔从零部署指南](./DEPLOY.md)
- Bilibili 主页：[真纪Makiovo](https://space.bilibili.com/12949796)
- Agent Skills 仓库：[MakisamaYo/agent-skills](https://github.com/MakisamaYo/agent-skills)

> **开源与部署说明**：本仓库仅公开网站前后端源代码与基础示例数据，**不包含作者的线上服务器配置、域名托管环境、后台管理口令及私人运行数据**。站长不提供公共后台或免费托管服务；如需自行搭建同款站点，请参照下方指南自行准备服务器与域名，或使用 Vercel / Netlify / Zeabur 等第三方云平台免费额度进行独立部署。

---

## 一、核心功能介绍

### 1. 前台页面一览

| 模块 | 路由 | 功能说明 |
| --- | --- | --- |
| 雪境首页 | `/` | 2K 多画布棱镜壁纸切换、全屏纯享壁纸模式（下拉进入/上拉退出动效、居中 Maki Cat 开关、后台自定义滚动短句与 Bilibili/GitHub 图标入口）、动态时段问候与深夜时钟提示、可交互折纸飞机、置顶技术架构文、冬日拍立得横向胶片流、声画展厅、零 IP 每日访客日历 |
| 文章和项目 | `/posts` | MDX 服务端直出、Shiki 代码高亮、字号调节（小 / 标准 / 大）、纯净阅读模式、吸顶目录树、站内评论点赞与 `Ctrl/Cmd + K` 全站检索 |
| 生活碎碎念 | `/moments` | 多图 / GIF / 视频动态时间流、灯箱大图预览与访客评论互动 |
| 视觉相册 | `/gallery` | 「全部图片 / AI绘图 / 游戏插画」三分栏筛选、3D 实体翻页画册与美术馆画框双视图、策展灯箱五色板提取与幻灯放映 |
| 冬日音乐屋 | `/music` | 云端歌单管理、本地音频直传播放、Web Audio 三段声场均衡（EQ）、16 段实时 FFT 频谱、LRC 双语滚动歌词与跨页不断播 |
| 番剧和游戏 | `/acg` | 个人追番与游戏游玩进度、评分卡片及日常刷新倒计时 |
| 关于我 | `/about` | 个人档案、技术栈说明与可一键复制的游戏 UID 名片 |
| 冰晶友链墙 | `/friends` | 冰晶友链墙展示、标准友链格式自助申请（支持实时预览与后台一键通过直接上架）、后台友链顺序调节与本站名片一键复制 |
| 时光归档 | `/archive` | 全站内容编年时间线归档与按分类/标签速览 |
| 雪境自习室 | `/focus` | 番茄钟专注计时、全屏雪境时钟屏保、待办清单与 LRC 歌词校准 |

### 2. 视觉与交互特性

- **全站 6 套主题配色与日夜双模**：支持亮色（冰晶雪昼）与暗色（极光雪夜）切换，并在后台提供「冰晶雪蓝 / 初樱微醺粉 / 星穹紫晶雾 / 森语薄荷青 / 秋枫落日橙 / 绯夜星渊红」6 套全站主题色实时预览与一键下发。
- **2K 壁纸棱镜系统**：内置 10 张 2K WebP 壁纸，采用「960px 预览秒切 + 2K 原图后台预解码升清」两段式加载与 4 种流体过渡效果，消除切图闪烁。
- **动态时段问候与深夜气氛**：首页主标题与实时时钟双联动，按访客本地时间自动切换清晨、上午、中午、下午、傍晚与深夜 6 档问候语，深夜时段（23:00–04:59）自动在时钟旁亮起「该睡觉啦」提醒徽章。
- **可定制首页折纸飞机**：提供 3 款精修后掠翼 SVG 模型（冰晶折纸 / 棱镜冰翼 / 樱雪信笺）与 4 种拖尾模式（彗星冰晶 / 花瓣风羽 / 星轨音符 / 纯净无尾），支持点击接住飞机弹出冬日小纸条。
- **可管理交互看板娘**：支持内置 8 表情雪龙娘或上传自定义立绘，具备 2.5D 视线跟随、摸头好感度、投喂互动、任意门随机跳转与后台开关/位置/尺寸/台词自定义。
- **全站纯净模式开关**：导航栏右上角控制坞支持一键关闭魔法阵、光斑、飘雪、雪地猫爪印、纸飞机与点击特效，进入零特效低耗能纯净浏览模式并持久化记忆。
- **可折叠迷你 CD 音乐胶囊**：右下角悬浮半透明亚克力 CD 胶囊，支持一键缩短为迷你圆盘或展开便携 CD 唱机，全站切页音乐与桌面歌词持续同步。
- **零 IP 隐私访客统计**：不采集或持久化任何客户端 IP、地理位置或设备指纹，仅以本地匿名令牌统计实时在线人数与 366 天每日到访日历，并内置爬虫 UA 过滤。

### 3. 独立管理后台（`/admin`）

采用前后端分离与 HMAC-SHA256 签名 `HttpOnly` Cookie 鉴权，集中管理全站数据与外观：

- **内容管理**：文章和项目（支持 MDX 实时预览、多封面轮播与快捷项目分类）、碎碎念、相册（AI绘图 / 游戏插画分类与筛选）、番剧和游戏、友情链接。
- **评论审核**：留言墙支持先审后显、一键通过/撤回隐藏、站长身份置顶回复与删除。
- **云端音乐管理**：支持单曲与封面上传（大文件 2MB 自动分片上传，最高 100MB）、外链音频配置与 LRC 双语歌词解析。
- **外观与互动配置**：全站主题配色切换、全站壁纸/极简纯色模式切换（自动适配明暗字色对比度）、壁纸模式居中字体配置、看板娘管理、首页纸飞机管理、首页时段问候配置、首页背景壁纸排序与上传、博主资料与游戏 UID 名片配置。
- **运维与备份**：概览面板内置实时访客统计与重置功能，顶部栏提供受鉴权保护的全站 JSON 快照一键导出（`/api/admin/backup`）。

---

## 二、技术栈

| 分类 | 技术选型 | 说明 |
| --- | --- | --- |
| 核心框架 | Next.js 15 (App Router) / React 19 / TypeScript 5.7 | 服务端直出（RSC/SSR）、动态路由接口、Sitemap/RSS 与动态 OG 生成 |
| 样式系统 | Tailwind CSS 4 (`@tailwindcss/postcss`) | CSS 变量驱动 6 套主题配色重映射、亮暗双模与低开销单层毛玻璃体系 |
| 内容与高亮 | `@mdx-js/mdx` / `gray-matter` / `remark-gfm` / `rehype-slug` / Shiki 3 | Markdown/MDX 解析、GFM 表格支持、目录锚点提取与服务端语法高亮 |
| 图形与音频 | HTML5 Canvas 2D / Web Audio API / SVG | 离屏精灵图 60fps 飘雪、3D 棱镜开场投影、粒子拖尾与 16 段实时 FFT 声谱 |
| 图标与工具 | `lucide-react` / `clsx` / `tailwind-merge` | 轻量矢量图标与样式组合 |
| 存储与扩展 | 本地文件系统（默认） / `@netlify/blobs` / `@aws-sdk/client-s3` | 统一存储抽象层，生产环境直写本地持久化目录，零外部数据库运维成本 |
| 生产部署 | Linux / Nginx (HTTPS 反代) / PM2 | 独立服务器托管，支持 HTTP 206 音视频断点续传与静态资源强缓存 |

---

## 三、项目结构

```text
yukiblog/
├── content/                                # 站点内容与持久化数据目录（生产环境需保护）
│   ├── posts/*.mdx                         # 文章与项目正文（MDX + Frontmatter）
│   ├── moments.json                        # 生活碎碎念数据
│   ├── moment-comments.json                # 评论与留言审核记录
│   ├── gallery.json                        # 相册作品（AI绘图 / 游戏插画）
│   ├── bgm.json                            # 音乐歌单与 LRC 歌词
│   ├── acg.json                            # 番剧与游戏记录
│   ├── friends.json                        # 友情链接列表
│   └── site-settings.json                  # 站点资料、主题配色、看板娘、纸飞机、问候语与壁纸配置
├── public/
│   ├── images/                             # 站点内置静态插画、2K WebP 壁纸与雪龙娘立绘
│   └── uploads/                            # 后台上传的图片、音频与视频文件（生产环境需保护）
└── src/
    ├── app/
    │   ├── page.tsx                        # 雪境首页
    │   ├── layout.tsx                      # 全局布局、SSR 主题配色与看板娘注入
    │   ├── globals.css                     # 设计令牌、6 套主题变量、MDX 排版与动效
    │   ├── posts/                          # 文章和项目列表页、详情页与动态 OG
    │   ├── moments/                        # 生活碎碎念页
    │   ├── gallery/                        # 视觉相册页
    │   ├── music/                          # 冬日音乐屋页
    │   ├── acg/                            # 番剧和游戏页
    │   ├── friends/                        # 友链与留言墙页
    │   ├── about/                          # 关于我页
    │   ├── archive/                        # 时光归档页
    │   ├── focus/                          # 雪境自习室页
    │   ├── admin/                          # 独立后端管理控制台
    │   ├── rss.xml/                        # RSS 订阅输出
    │   └── api/
    │       ├── admin/                      # login / logout / session / backup
    │       ├── manage/                     # 后台统一 CRUD 接口
    │       ├── publish/                    # 文章与碎碎念发布接口
    │       ├── upload/                     # 媒体直传与 2MB 分片合并上传接口
    │       ├── thumb/                      # 图片按需缩放与磁盘缓存接口
    │       ├── bgm/                        # 前台歌单读取接口
    │       ├── backgrounds/                # 前台壁纸读取接口
    │       ├── moment-comments/            # 评论与留言提交/读取接口
    │       ├── search/                     # 全站检索接口
    │       ├── visitors/                   # 零 IP 匿名在线与日历统计接口
    │       ├── views/                      # 文章阅读计数接口
    │       └── likes/                      # 站内点赞接口
    ├── components/                         # 导航栏、首页主视觉、纸飞机、看板娘、音乐播放器、相册、后台控制台等
    └── lib/                                # 内容引擎、站点定制 Schema、鉴权、访客统计与统一存储层
```

---

## 四、使用与部署指南

### 1. 环境要求

- Node.js 20 及以上（推荐 Node.js 22 LTS）
- npm 10 及以上

### 2. 本地开发

克隆仓库并安装依赖：

```bash
git clone https://github.com/MakisamaYo/makicat-blog.git
cd makicat-blog
npm install
```

在项目根目录创建 `.env.local`（不会提交至 Git）：

```env
NEXT_PUBLIC_SITE_URL=http://localhost:3000
STUDIO_ADMIN_TOKEN=your-local-admin-password
```

启动开发服务器：

```bash
npm run dev
```

打开 [http://localhost:3000](http://localhost:3000) 预览前台，访问 [http://localhost:3000/admin](http://localhost:3000/admin) 并输入 `STUDIO_ADMIN_TOKEN` 进入管理后台。

### 3. 常用脚本

```bash
npm run dev        # 启动 Turbopack 本地开发服务器
npm run typecheck  # TypeScript 严格类型检查
npm run lint       # ESLint 代码检查
npm run build      # 构建生产版本
npm run start      # 启动生产服务
```

### 4. 没有服务器和域名如何自行搭建（第三方云平台方案）

如果你暂时没有购买自己的 VPS 服务器和独立域名，可以 Fork 本仓库后，自行使用支持 Next.js 的云平台免费额度 + 平台自带二级域名部署：

1. **Netlify（推荐，支持内置对象持久化）**
   - Fork 仓库并在 Netlify 导入构建，构建命令 `npm run build`。
   - 在平台环境变量中配置 `STUDIO_ADMIN_TOKEN`（自行设置复杂口令）与 `NEXT_PUBLIC_SITE_URL`（填写平台分配的 `https://xxx.netlify.app` 域名）。
   - 项目内置 `@netlify/blobs` 适配层，可直接在线保存文章、碎碎念、相册与媒体上传。
2. **Vercel / Zeabur / Render 等平台**
   - Fork 仓库并导入项目，使用平台分配的免费二级域名访问，并务必配置自己的 `STUDIO_ADMIN_TOKEN`。
   - 注意：Serverless 平台的本地磁盘通常为只读/临时存储；如需在后台在线写作与上传媒体，请参照 `.env.example` 自行申请并配置免费云服务（GitHub Contents API Token 持久化文本内容 + Cloudflare R2 / S3 存储图片音视频 + Upstash Redis 存储点赞与评论）。
3. **纯本地运行**
   - 若仅作本地学习或离线体验，直接按「本地开发」步骤运行即可，所有内容与媒体默认保存在本地 `content/` 与 `public/uploads/` 目录。

### 5. 自有 Linux 服务器生产部署（Nginx + PM2 / 宝塔面板）

> 完整图文与保姆级命令清单（含域名选购避坑、轻量服务器配置与备案说明、DNS 解析、宝塔环境初始化、2GB Swap 配置、HTTPS 证书、安全迭代脚本与 CDN 联调）请直接阅读：[DEPLOY.md](./DEPLOY.md)。

1. 在服务器项目目录创建 `.env.production`（请务必使用强随机口令，切勿提交到公开仓库）：

```env
NEXT_PUBLIC_SITE_URL=https://your-domain.com
STUDIO_ADMIN_TOKEN=your-strong-random-token
```

2. 安装依赖、构建并使用 PM2 守护启动：

```bash
npm install
npm run build
pm2 start npm --name "makicat-blog" -- start
pm2 save
```

3. 配置 Nginx HTTPS 反向代理至本地 Node.js 端口（默认 `3000`），按需设置 `client_max_body_size`（例如 `120M`）以支持高清音视频上传，并建议在 Nginx 层配合基础限流规则与定期备份 `content/`、`public/uploads/` 及 `.env.production`。

4. **后续迭代更新注意事项**：拉取新代码前请先备份 `.env.production`、`content/` 与 `public/uploads/`，拉取完成后恢复上述运行数据目录，再执行 `rm -rf .next && npm run build && pm2 restart makicat-blog`，避免覆盖线上文章、媒体与访客记录。

---

## 五、版权声明

如无意中侵犯了某个企业或个人的知识产权，请联系 [我的 B 站](https://space.bilibili.com/12949796)，我会立刻删除以保护您的权益。
