# ❄️ Maki Cat の小破站

> 在飘雪的蓝调时光里，收藏生活碎片、游戏与二次元星光。这里收纳着我的日常散步、架构随笔、二次元番剧与冬夜歌单，每一页都覆着一层清透的雪花冰晶记录~

🌐 **在线访问**：[https://makicat.cn](https://makicat.cn)
📺 **Bilibili 空间**：[真纪Makiovo](https://space.bilibili.com/12949796)
✨ **常用 Agent Skills 仓库**：[MakisamaYo/agent-skills](https://github.com/MakisamaYo/agent-skills)

---

## ✨ 视觉与交互亮点

### 🎨 冰晶雪境美学 & 60fps 性能调校
- **双主题冰晶毛玻璃系统**：支持 **冰晶雪昼（亮色）** 与 **极光雪夜（暗色）** 平滑切换，调校至 GPU 甜点区的 `backdrop-filter` 模糊半径与折射高光描边，兼顾通透质感与 60fps 流畅度。
- **剧场版 3D 开场 PV & OP 主视觉**：内置纯数学投影真 3D 冰晶多面体开场 PV、日系剧场版场记分隔尺（`CUT 01–05`）、右侧分镜章节标尺、35mm 纯静态光学暗角微颗粒，以及按需启停的 SVG 水波折光与真 3D 滚轮主标题。
- **静动双形态 ACG 背景 & 交互积雪地平线**：静止态呈现 2.5D 视差景深、星象冰晶罗盘与离屏精灵图 60fps 飘雪；底边落雪会自然堆积为交互雪坡，鼠标轻扫扬起雪粉并留下消散小猫爪印；播放音乐时星象罗盘自动觉醒为冰蓝 × 樱粉液态波浪光环。
- **磁吸冰晶灵动顶栏 & 手机端全屏抽屉**：真实物理坐标测量的液态滑块胶囊、零偏移左翼遥测 ↔ BGM 声波变形、光标追踪折射高光、2px 阅读进度光刃，以及 390px 移动端错峰上浮磨砂抽屉。

### 🪄 特色互动彩蛋
- **四表情软萌雪龙娘看板娘（`MAKI · 雪龙娘`）**：基于原创白毛小龙娘设定打造的 4 套透明高清表情立绘（待机招手 / 摸头害羞 / 听歌欢呼 / 馋嘴啃小鱼干），支持 **全局视线 2.5D 倾身跟随**、果冻弹性回弹、自主待机小动作，以及专属 **投喂小鱼干 🐟** 与 **任意门随机漫游** 互动。
- **星霜魔法阵 + 魔杖星尘卡**：首页中段内嵌双环反向旋转冰星魔法阵与无粒子自动休眠的高清 Canvas 星尘画布，鼠标滑过撒落四角星芒，点击任意处原地绽放迷你六芒星法阵。
- **冬日拍立得光影墙 & 预解码轮播**：首页拍立得光影墙与文章多封面轮播均采用 `img.decode()` 后台预解码 + 就绪门控切换，配合 `immutable` 静态强缓存，彻底告别网络慢速切换时的白屏撕裂感。
- **雪境自习室 & 纪念车票生成器**：内置番茄钟与白噪音自习室（`/focus`），友链页支持一键生成并下载专属 **雪境特快纪念车票 PNG**（`/friends`）。

---

## 🧩 全站模块一览

| 模块 | 路径 | 核心能力 |
| --- | --- | --- |
| ❄️ 雪境首页 | `/` | 剧场版 OP 主视觉、Bilibili 个人名片、实时蓝调时钟、置顶精选、拍立得光影墙、声画展厅、星霜魔法阵、最新文章与运势签筒 |
| 📖 文章档案馆 | `/posts` | MDX 服务端直出、Shiki 语法高亮、吸顶冰晶目录、阅读进度、全文 `Ctrl/⌘ + K` 检索、投喂点赞与 Giscus 评论 |
| ✨ 生活碎碎念 | `/moments` | 多图/视频动态流、毛玻璃灯箱预览、心情天气标签与访客评论点赞 |
| 📷 视觉收藏相册 | `/gallery` | 策展画廊排版、高清灯箱浏览与实时五色板提取 |
| 🎵 冬日音乐馆 | `/music` | 云端真歌单播放器、HTTP 206 断点音频流、Web Audio 三段声场 EQ、LRC 双语桌面歌词与跨页不断播 |
| 📺 二次元角落 | `/acg` | 私藏番剧与游戏记录、每日/每周刷新倒计时与进度追踪 |
| 🎫 友链与留言板 | `/friends` | 友链卡片、雪境特快纪念车票 PNG 生成与冰晶样式 Giscus 留言板 |
| 👤 关于我 | `/about` | 角色设定档案、游戏 UID 一键复制卡片、Bilibili 空间入口与全站架构说明 |
| 🔐 独立管理后台 | `/admin` | 前后端分离、HMAC-SHA256 HttpOnly Cookie 鉴权，覆盖文章/碎碎念/相册/音乐/ACG/友链/站点资料管理与 120MB 大媒体上传 |

---

## 🛠️ 技术栈

- **框架与语言**：Next.js 15 (App Router) · React 19 · TypeScript · Tailwind CSS 4
- **内容与渲染**：MDX (`next-mdx-remote`) · Shiki 语法高亮 · 动态 OG Image (`opengraph-image.tsx`) · Canvas / Web Audio API
- **评论与社交**：Giscus (GitHub Discussions) · RSS (`/rss.xml`) · Sitemap (`/sitemap.xml`)
- **生产托管**：独立 Linux 服务器 · 宝塔面板 · Nginx HTTPS 反向代理（120M 媒体直传）· PM2 (`makicat-blog`) · 本地磁盘持久化

---

## 🚀 本地开发启动

1. 环境要求：**Node.js 20+**（推荐 LTS v22）
2. 安装依赖并启动：

```bash
npm install
npm run dev
```

3. 浏览器打开 [http://localhost:3000](http://localhost:3000) 即可预览。
4. 本地后台 `/admin` 默认管理口令可在 `.env.local` 中通过 `STUDIO_ADMIN_TOKEN` 配置。

---

## 🐧 Linux / 宝塔服务器生产部署与更新

生产环境采用 **独立 Linux 服务器 + 宝塔面板 + Nginx HTTPS + PM2** 运行于 `/www/wwwroot/blog-app`：

1. **环境变量**：在服务器项目根目录准备 `.env.production`（不纳入 Git 追踪）：
   ```env
   NEXT_PUBLIC_SITE_URL=https://makicat.cn
   STUDIO_ADMIN_TOKEN=你的高强度后台口令
   ```
2. **Nginx 配置要点**：反代至 `http://127.0.0.1:3000`，透传 `X-Forwarded-Proto $scheme`，并将 `client_max_body_size` 调至 `120M` 以支持高清视频与无损音乐上传。
3. **安全更新（保护线上运行数据）**：
   拉取代码前务必保护 `.env.production`、`public/uploads/` 以及线上后台产生的 `content/` 运行数据（如访客评论 `moment-comments.json`、点赞/浏览记录及线上编辑过的歌单/碎碎念），再执行构建与重启：
   ```bash
   cd /www/wwwroot/blog-app
   npm run build
   pm2 restart makicat-blog
   ```

---

## 📁 目录结构

```text
yukiblog/
├── content/                  # 文章 MDX 与各板块 JSON 数据
│   ├── posts/*.mdx           # 博客长文（含置顶建站手记）
│   ├── moments.json          # 生活碎碎念
│   ├── gallery.json          # 视觉相册
│   ├── bgm.json              # 音乐歌单与歌词
│   ├── acg.json              # 追番与游戏手账
│   └── friends.json          # 友情链接
├── public/
│   ├── images/               # 二次元插画、头像与四表情雪龙娘立绘
│   └── uploads/              # 后台上传的图片 / 音频 / 视频（生产环境持久保留）
└── src/
    ├── app/                  # Next.js 15 App Router 页面、OG 卡片与 API 路由
    ├── components/           # 磁吸顶栏、3D PV、星霜魔法阵、雪龙娘看板娘、音乐播放器、后台控制台
    └── lib/                  # 内容读写引擎、站点配置、音频合成、鉴权与持久化存储
```
