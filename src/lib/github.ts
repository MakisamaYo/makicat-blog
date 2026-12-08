import fs from "fs";
import path from "path";

export interface PublishResult {
  provider: "github" | "local";
  filePath: string;
  commitUrl?: string;
  message: string;
}

function isGitHubConfigured(): boolean {
  return Boolean(
    process.env.GITHUB_TOKEN &&
      process.env.GITHUB_OWNER &&
      process.env.GITHUB_REPO
  );
}

async function upsertGitHubFile(
  repoFilePath: string,
  content: string,
  commitMessage: string
): Promise<PublishResult> {
  const owner = process.env.GITHUB_OWNER!;
  const repo = process.env.GITHUB_REPO!;
  const branch = process.env.GITHUB_BRANCH || "main";
  const token = process.env.GITHUB_TOKEN!;

  const apiUrl = `https://api.github.com/repos/${encodeURIComponent(
    owner
  )}/${encodeURIComponent(repo)}/contents/${repoFilePath}`;

  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    Authorization: `Bearer ${token}`,
    "X-GitHub-Api-Version": "2022-11-28",
    "Content-Type": "application/json",
  };

  // Check if file already exists to retrieve its SHA for updates
  let existingSha: string | undefined;
  const checkRes = await fetch(`${apiUrl}?ref=${encodeURIComponent(branch)}`, {
    method: "GET",
    headers,
    cache: "no-store",
  });
  if (checkRes.ok) {
    const existing = (await checkRes.json()) as { sha?: string };
    existingSha = existing.sha;
  }

  const putRes = await fetch(apiUrl, {
    method: "PUT",
    headers,
    body: JSON.stringify({
      message: commitMessage,
      content: Buffer.from(content, "utf8").toString("base64"),
      branch,
      ...(existingSha ? { sha: existingSha } : {}),
    }),
  });

  if (!putRes.ok) {
    const errText = await putRes.text();
    throw new Error(`GitHub API 发布失败 (${putRes.status}): ${errText}`);
  }

  const data = (await putRes.json()) as { commit?: { html_url?: string } };
  return {
    provider: "github",
    filePath: repoFilePath,
    commitUrl: data.commit?.html_url,
    message: "已通过 GitHub API 提交至仓库，CI/Vercel 将自动构建上线！",
  };
}

export async function publishContentFile(
  relativeRepoPath: string,
  content: string,
  commitMessage: string
): Promise<PublishResult> {
  // Prevent path traversal
  const normalized = relativeRepoPath.replace(/\\/g, "/").replace(/^\/+/, "");
  if (normalized.includes("..") || !normalized.startsWith("content/")) {
    throw new Error("非法的文件写入路径");
  }

  if (isGitHubConfigured()) {
    return upsertGitHubFile(normalized, content, commitMessage);
  }

  const absPath = path.join(process.cwd(), normalized);
  fs.mkdirSync(path.dirname(absPath), { recursive: true });
  fs.writeFileSync(absPath, content, "utf8");

  return {
    provider: "local",
    filePath: normalized,
    message: "未配置 GITHUB_TOKEN，已写入本地仓库 content/ 目录并即时生效！",
  };
}

async function deleteGitHubFile(
  repoFilePath: string,
  commitMessage: string
): Promise<PublishResult> {
  const owner = process.env.GITHUB_OWNER!;
  const repo = process.env.GITHUB_REPO!;
  const branch = process.env.GITHUB_BRANCH || "main";
  const token = process.env.GITHUB_TOKEN!;

  const apiUrl = `https://api.github.com/repos/${encodeURIComponent(
    owner
  )}/${encodeURIComponent(repo)}/contents/${repoFilePath}`;

  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    Authorization: `Bearer ${token}`,
    "X-GitHub-Api-Version": "2022-11-28",
    "Content-Type": "application/json",
  };

  const checkRes = await fetch(`${apiUrl}?ref=${encodeURIComponent(branch)}`, {
    method: "GET",
    headers,
    cache: "no-store",
  });
  if (!checkRes.ok) {
    throw new Error("未在 GitHub 仓库中找到该文件，无法删除");
  }
  const existing = (await checkRes.json()) as { sha?: string };
  if (!existing.sha) {
    throw new Error("无法获取文件 SHA，删除失败");
  }

  const delRes = await fetch(apiUrl, {
    method: "DELETE",
    headers,
    body: JSON.stringify({
      message: commitMessage,
      sha: existing.sha,
      branch,
    }),
  });

  if (!delRes.ok) {
    const errText = await delRes.text();
    throw new Error(`GitHub API 删除失败 (${delRes.status}): ${errText}`);
  }

  const data = (await delRes.json()) as { commit?: { html_url?: string } };
  return {
    provider: "github",
    filePath: repoFilePath,
    commitUrl: data.commit?.html_url,
    message: "已通过 GitHub API 删除该内容并提交 Commit！",
  };
}

export async function deleteContentFile(
  relativeRepoPath: string,
  commitMessage: string
): Promise<PublishResult> {
  const normalized = relativeRepoPath.replace(/\\/g, "/").replace(/^\/+/, "");
  if (normalized.includes("..") || !normalized.startsWith("content/")) {
    throw new Error("非法的文件删除路径");
  }

  if (isGitHubConfigured()) {
    return deleteGitHubFile(normalized, commitMessage);
  }

  const absPath = path.join(process.cwd(), normalized);
  if (fs.existsSync(absPath)) {
    fs.unlinkSync(absPath);
  }

  return {
    provider: "local",
    filePath: normalized,
    message: "已从本地 content/ 目录安全移除并即时生效！",
  };
}
