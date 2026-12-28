# Maki Cat の小破站 — 独立服务器 + 域名 + 宝塔面板保姆级部署文档

本文档面向想要从零搭建同款二次元全栈博客的开发者与个人站长，完整覆盖 **选购域名、选购云服务器、DNS 解析、宝塔面板初始化、源码部署、HTTPS 证书配置、后台个性化改造、安全迭代更新与 CDN 联调** 全流程。

- 开源仓库：[MakisamaYo/makicat-blog](https://github.com/MakisamaYo/makicat-blog)
- 在线演示：[https://makicat.cn](https://makicat.cn)
- 开源边界说明：本仓库仅公开博客前后端源代码与基础示例数据，**不包含作者的线上服务器、域名环境、管理密码及私人媒体数据**，每位站长需在自己的服务器与域名下独立运行。

---

## 一、前期准备：域名与服务器选购避坑

### 1. 选购域名（购买前必读须知）

本站教程演示的域名与独立云服务器均可在 **汉堡云 IDC** 一站式选购：

- **作者推广入口（通过此链接注册购买可支持开源维护）**：[https://hbyidc.com/recommend/O0gR51NLWyte](https://hbyidc.com/recommend/O0gR51NLWyte)
- **平台官网地址**：[https://hb.bkvm.info/](https://hb.bkvm.info/)
- **官方域名购买前须知（必看）**：[汉堡云 IDC — 域名产品选购指南](https://docs.bkvm.info/node/0197b5b2-0570-75ab-b6bb-d7677f2ebf15)

#### 汉堡云三种域名产品区别（选购前请先核对）

| 域名类型 | 办理与实名要求 | 备案说明 | 适用场景 |
| --- | --- | --- | --- |
| **国内一级域名** | 需提交实名模板（家庭住址、身份证正面照片等），等待注册局审核（通常 24 小时内完成） | 解析至非中国内地（香港/境外）服务器**无需备案**；比国际一级域名便宜 | 性价比高，日常建站首选 |
| **国际一级域名** | 由平台通过国外渠道人工办理，**无需提交实名模板**，注册完成即可使用 | **本产品无法备案**（如有备案需求请购买前联系客服确认） | 搭配香港/海外免备案服务器，不打算做国内备案 |
| **二级域名** | 基于一级域名的子域名扩展，由一级域名所有者管理 | 依主域名情况 | 预算有限练手、子站点或功能分区 |

> 选购原则：下单前务必在购买页面看清「首年价」与「次年续费价」；若选择国内一级域名，提交实名模板后耐心等待审核通过（一般 24 小时内）再配置解析；若未来有国内 ICP 备案计划，切勿购买「国际一级域名」。

### 2. 选购独立云服务器（轻量应用服务器即可）

同样可以直接在推荐平台一站式购买服务器与域名（[通过作者推广链接进入](https://hbyidc.com/recommend/O0gR51NLWyte) ｜ [平台官网 `hb.bkvm.info`](https://hb.bkvm.info/)），购买后在控制台即可拿到服务器公网 IP 与 SSH 登录信息。

| 配置项 | 最低可用 | 推荐配置 | 说明 |
| --- | --- | --- | --- |
| CPU / 内存 | 2 核 2G | **2 核 4G** | 2G 内存可稳定运行，但构建前**必须添加 2GB Swap 虚拟内存** |
| 系统镜像 | Ubuntu 22.04 LTS | **Ubuntu 22.04 LTS** | 兼容性好，Next.js / Node.js / Sharp 支持最稳 |
| 硬盘空间 | 30 GB SSD | 40 ~ 60 GB SSD | 若打算上传大量高清壁纸、相册与无损音频，建议 40GB 起 |
| 地域选择 | 中国香港 / 新加坡 / 日本 / 中国大陆 | 按备案意愿选择 | **重点区别见下文** |

#### 地域与备案区别（新手最容易踩坑）
- **中国大陆地域（上海 / 北京 / 广州等）**：国内直连延迟最低，但**绑定域名通过 80/443 端口公开访问前，必须完成工信部 ICP 备案**（通常耗时 1~2 周，按云厂商指引提交资料即可）。
- **中国香港 / 新加坡 / 日本等境外地域**：**免备案**，买完配置好域名解析即可立刻访问，适合个人博客快速上线；如需进一步提速，后续可接入合规 CDN。

---

## 二、域名 DNS 解析配置

买完域名和服务器后，进入域名控制台的 **DNS 解析管理**，添加两条 `A` 记录（把 `你的服务器公网IP` 替换成实际 IPv4 地址）：

| 记录类型 | 主机记录 | 记录值 | TTL | 说明 |
| --- | --- | --- | --- | --- |
| `A` | `@` | `你的服务器公网IP` | 600 | 根域名（如 `example.com`） |
| `A` | `www` | `你的服务器公网IP` | 600 | `www` 子域名（如 `www.example.com`） |

等待 1~5 分钟生效后，在本地终端执行 `ping your-domain.com`，返回你的服务器公网 IP 即解析成功。

---

## 三、安装与初始化宝塔面板

### 1. 放行云厂商安全组 / 防火墙端口

在云服务器控制台的「防火墙 / 安全组」中，确保放行以下入站端口：
- `22`（SSH 终端连接）
- `80`（HTTP 与 SSL 证书签发校验）
- `443`（HTTPS 网站访问）
- 宝塔面板安装完成后随机生成的**安全面板端口**

### 2. 安装宝塔面板（Ubuntu / Debian）

SSH 登录服务器后执行官方安装脚本：

```bash
wget -O install.sh https://download.bt.cn/install/install-ubuntu_6.0.sh && sudo bash install.sh ed8484bec
```

安装完成后，记录终端输出的外网面板地址、用户名与初始密码，登录宝塔面板后建议第一时间修改默认用户名与密码。

### 3. 安装必需环境

在宝塔面板左侧进入 **「软件商店」**：
1. 安装 **Nginx**（用于反向代理与 HTTPS 证书托管）
2. 搜索并安装 **Node.js 版本管理器**，安装 **Node.js 22 LTS**（最低要求 Node 20+），并将其设为**命令行默认版本**
3. 若服务器内存为 **2GB**，强烈建议在「软件商店」安装 **Linux 工具箱** → **Swap/虚拟内存** → 添加 **2048 MB**（2GB）Swap，避免 Next.js 15 构建时因内存不足被系统终止（OOM）。

打开宝塔左侧 **「终端」**，检查 Node 与 PM2 是否就绪：

```bash
node -v
npm -v
npm install -g pm2
pm2 -v
```

---

## 四、拉取源码、配置环境变量与构建启动

### 1. 克隆开源仓库到网站目录

在宝塔终端中执行：

```bash
mkdir -p /www/wwwroot
cd /www/wwwroot
git clone https://github.com/MakisamaYo/makicat-blog.git blog-app
cd /www/wwwroot/blog-app
```

> 若服务器访问 GitHub 较慢，可先在本地下载仓库压缩包后通过宝塔「文件」上传解压至 `/www/wwwroot/blog-app`。

### 2. 创建生产环境变量 `.env.production`

先生成一段高强度随机后台口令（不要使用简单密码）：

```bash
openssl rand -hex 24
```

创建 `.env.production` 文件（请将 `your-domain.com` 和 `生成的强随机口令` 替换为你自己的值）：

```bash
cat > /www/wwwroot/blog-app/.env.production << 'EOF'
NEXT_PUBLIC_SITE_URL=https://your-domain.com
STUDIO_ADMIN_TOKEN=替换成你刚才生成的强随机口令
EOF
```

保护权限，避免被同机其他用户读取：

```bash
chmod 600 /www/wwwroot/blog-app/.env.production
```

### 3. 安装依赖、编译生产版本并用 PM2 启动

```bash
cd /www/wwwroot/blog-app
npm install
npm run build
pm2 start npm --name "makicat-blog" -- start
pm2 save
pm2 startup
```

> 若 `pm2 startup` 输出了一行 `sudo env PATH=...` 的提示命令，复制并执行它即可实现服务器重启后自动拉起博客。

验证本地 3000 端口是否正常响应：

```bash
pm2 list
curl -I http://127.0.0.1:3000
```

看到 `makicat-blog` 状态为 `online`，且 `curl` 返回 `HTTP/1.1 200 OK` 即启动成功。

---

## 五、宝塔配置网站、反向代理与免费 HTTPS

### 1. 新建站点
1. 进入宝塔左侧 **「网站」→「PHP项目」→「添加站点」**
2. 域名填写你的根域名和 `www` 域名（每行一个，如 `your-domain.com` 和 `www.your-domain.com`）
3. 根目录选择 `/www/wwwroot/blog-app`
4. PHP 版本选择 **「纯静态」**，数据库选择「不创建」，点击提交。

### 2. 申请免费 Let's Encrypt SSL 证书
1. 点击刚创建站点右侧的 **「设置」→「SSL」→「Let's Encrypt」**
2. 勾选两个域名，选择文件验证，点击 **「申请证书」**
3. 签发成功后，开启右上角的 **「强制 HTTPS」**。

### 3. 配置 Nginx 反向代理（关键步骤）
在站点设置弹窗中点击 **「反向代理」→「添加反向代理」**：
- 代理名称：`makicat-nextjs`
- 目标 URL：`http://127.0.0.1:3000`
- 发送域名：`$host`
- 点击保存。

随后点击该站点设置里的 **「配置文件」**，确认包含以下两项关键配置：
1. 在 `server { ... }` 块中确认有上传体积上限（支持后台上传高清图片与大体积音频）：
```nginx
client_max_body_size 120M;
```
2. 在反向代理 `location /` 配置中确认已正确透传域名、协议与真实 IP 链：
```nginx
proxy_pass http://127.0.0.1:3000;
proxy_http_version 1.1;
proxy_set_header Host $host;
proxy_set_header X-Real-IP $remote_addr;
proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
proxy_set_header X-Forwarded-Proto $scheme;
proxy_set_header Upgrade $http_upgrade;
proxy_set_header Connection "upgrade";
```

保存配置后，在浏览器访问 `https://your-domain.com` 即可看到你的博客正式上线。

---

## 六、进入 `/admin` 后台，3 分钟改造成你的专属小站

访问 `https://your-domain.com/admin`，输入 `.env.production` 中设置的 `STUDIO_ADMIN_TOKEN` 登录独立管理后台：

1. **外观 & 配置**：
   - 修改博主昵称、签名、头像、关于我简介、GitHub 与 B 站链接、游戏 UID 名片
   - 切换全站 6 套主题配色，或选择「全站壁纸 / 极简纯色模式」
   - 自由替换首页 2K 壁纸、壁纸模式居中标题与滚动短句、双星盘魔法阵、纸飞机样式、时段问候语与看板娘开关
2. **文章和项目 / 碎碎念 / 雪境相册 / 二次元清单**：
   - 删除仓库自带示例数据，发布你的第一篇 MDX 文章、日常动态与插画作品
3. **友链 & 歌单**：
   - 上传你的专属冬日歌单 MP3/FLAC（支持 2MB 自动分片上传，最高 100MB）与 LRC 歌词
   - 管理友情链接顺序，审批访客在 `/friends` 提交的友链申请（一键通过直接上架）
4. **定期备份**：
   - 后台顶部栏提供 **「一键备份」** 按钮，可将全站文章、评论、相册、歌单、友链、访客日历打包导出为 JSON。

---

## 七、后续拉取新版代码（不丢线上数据的标准脚本）

如果你后续想同步 GitHub 仓库的新功能，**切勿直接 `git reset --hard` 覆盖服务器目录**，请先备份线上运行数据（`.env.production`、`content/`、`public/uploads/`）再拉取构建：

```bash
BK="/tmp/makicat-backup-$(date +%Y%m%d-%H%M%S)"
mkdir -p "$BK"
cp -a /www/wwwroot/blog-app/.env.production "$BK/"
cp -a /www/wwwroot/blog-app/content "$BK/"
cp -a /www/wwwroot/blog-app/public/uploads "$BK/"

cd /www/wwwroot/blog-app
git fetch origin main
git reset --hard origin/main

cp -a "$BK/.env.production" .env.production
rm -rf content && cp -a "$BK/content" content
mkdir -p public/uploads && cp -a "$BK/uploads/." public/uploads/

npm install
rm -rf .next
npm run build
pm2 restart makicat-blog --update-env
pm2 save
```

---

## 八、接入 CDN 加速注意事项

如果你后续给域名套了 CDN（Cloudflare / EdgeOne / 阿里云 CDN / 腾讯云 CDN 等）：

1. **缓存策略**：
   - 可强缓存静态资源：`/images/*`、`/uploads/*`、`/_next/static/*`
   - **禁止缓存动态路由**：`/admin*`、`/api/*`（本项目已在 `next.config.ts` 中对后台和动态接口自动下发 `Cache-Control: private, no-store` 与 `CDN-Cache-Control: no-store`，请确保 CDN 尊重源站响应头）
2. **真实 IP 识别**：
   - 本项目限流模块（`src/lib/rate-limit.ts`）已优先读取 `CF-Connecting-IP` / `EO-Connecting-IP` / `Ali-CDN-Real-IP` / `True-Client-IP` 与 `X-Forwarded-For` 首段公网 IP，防止套 CDN 后所有访客共享节点 IP 误触限流。

---

## 九、常见报错排查 FAQ

| 现象 | 常见原因 | 解决方案 |
| --- | --- | --- |
| `npm run build` 卡死或报 `Killed` | 2GB 内存不足触发 OOM | 在宝塔「Linux 工具箱」添加 2048MB Swap 后重试 |
| 访问域名出现 502 Bad Gateway | Next.js 未启动或端口不是 3000 | 执行 `pm2 list` 与 `pm2 logs makicat-blog --lines 50` 排查启动日志 |
| 后台上传大音频/图片报 HTTP 413 | Nginx 默认请求体限制过小 | 在站点 Nginx 配置文件添加 `client_max_body_size 120M;` 并重载 Nginx |
| 后台登录提示密码错误或未配置 | `.env.production` 未生效 | 确认文件位于项目根目录且无多余空格，执行 `pm2 restart makicat-blog --update-env` |
| 服务器 `git clone` 超时 | 机房直连 GitHub 波动 | 先本地下载 ZIP 上传至 `/www/wwwroot/blog-app` 解压，或为 git 配置可用代理 |
