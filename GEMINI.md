---
description: Maki Cat の小破站（makicat.cn）开发、GitHub 推送与宝塔服务器分阶段发布护栏
---

# 发布与部署护栏（Maki Cat の小破站）

1. **先推 GitHub，严禁自动更新宝塔**：
   - 每次修改网页代码并完成本地校验与提交后，**只推送到 GitHub（`MakisamaYo/makicat-blog` 的 `main` 分支）后即停止**。
   - **未经用户明确指令（如「更新宝塔」「同步上线」），禁止自动登录或操作宝塔面板执行拉取、构建与重启**，避免频繁触发耗时构建。
2. **GitHub 推送代理**：
   - 本地终端直连 `github.com:443` 易超时，推送前应先检查 Windows 系统代理（`HKCU:\Software\Microsoft\Windows\CurrentVersion\Internet Settings`）并通过本地代理推送（如 `http://127.0.0.1:7897`）。
3. **收到指令后再更新宝塔服务器**：
   - 线上正式域名为 `https://makicat.cn`，宝塔项目目录为 `/www/wwwroot/blog-app`，PM2 进程名为 `makicat-blog`。
   - 执行服务器更新前必须先保护线上运行数据（`.env.production`、`content/` 与 `public/uploads/`，通过 `git stash` 或备份恢复），避免覆盖线上后台文章、上传媒体与访客评论/点赞。
