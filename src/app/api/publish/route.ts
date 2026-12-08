import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { extractBearerToken, verifyAdminToken } from "@/lib/auth";
import { getAllMoments, type MomentItem } from "@/lib/content";
import { publishContentFile } from "@/lib/github";

interface PublishPostPayload {
  kind: "post";
  slug: string;
  title: string;
  date?: string;
  summary: string;
  category: string;
  tags: string[];
  cover?: string;
  covers?: string[];
  mood?: string;
  featured?: boolean;
  body: string;
}

interface PublishMomentPayload {
  kind: "moment";
  content: string;
  mood: string;
  location?: string;
  weather?: string;
  tags: string[];
  images?: string[];
}

type PublishPayload = PublishPostPayload | PublishMomentPayload;

function escapeYaml(str: string): string {
  return JSON.stringify(str.replace(/\r?\n/g, " ").trim());
}

export async function POST(request: Request) {
  try {
    const token = extractBearerToken(request);
    if (!verifyAdminToken(token)) {
      return NextResponse.json(
        { error: "未授权：管理口令不正确，无法发布内容" },
        { status: 401 }
      );
    }

    const payload = (await request.json()) as PublishPayload;

    if (payload.kind === "post") {
      const safeSlug = (payload.slug || "")
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9-_]/g, "-")
        .replace(/-+/g, "-")
        .replace(/^-|-$/g, "");

      if (!safeSlug || !payload.title?.trim() || !payload.body?.trim()) {
        return NextResponse.json(
          { error: "文章 Slug、标题与正文不能为空" },
          { status: 400 }
        );
      }

      const dateStr =
        payload.date?.trim() || new Date().toISOString().slice(0, 10);
      const tagsYaml = (payload.tags || [])
        .map((t) => t.trim())
        .filter(Boolean)
        .map((t) => `  - ${escapeYaml(t)}`)
        .join("\n");

      const normalizedCovers = Array.isArray(payload.covers)
        ? payload.covers.map((c) => c.trim()).filter(Boolean)
        : [];
      const fallbackCover =
        payload.cover?.trim() || "/images/cover-winter-desk.svg";
      const finalCovers =
        normalizedCovers.length > 0 ? normalizedCovers : [fallbackCover];
      const coversYaml = finalCovers
        .map((c) => `  - ${escapeYaml(c)}`)
        .join("\n");

      const frontmatter = [
        "---",
        `title: ${escapeYaml(payload.title)}`,
        `date: ${escapeYaml(dateStr)}`,
        `summary: ${escapeYaml(payload.summary || payload.title)}`,
        `category: ${escapeYaml(payload.category || "生活随笔")}`,
        `cover: ${escapeYaml(finalCovers[0])}`,
        ...(finalCovers.length > 1 ? ["covers:", coversYaml] : []),
        `mood: ${escapeYaml(payload.mood || "❄️ 雪境随记")}`,
        `featured: ${payload.featured ? "true" : "false"}`,
        "tags:",
        tagsYaml || '  - "日常"',
        "---",
        "",
      ].join("\n");

      const fullMdx = `${frontmatter}${payload.body.trim()}\n`;
      const result = await publishContentFile(
        `content/posts/${safeSlug}.mdx`,
        fullMdx,
        `feat(post): publish ${payload.title.trim()}`
      );

      revalidatePath("/");
      revalidatePath("/posts");
      revalidatePath(`/posts/${safeSlug}`);
      revalidatePath("/archive");

      return NextResponse.json({
        ok: true,
        slug: safeSlug,
        url: `/posts/${safeSlug}`,
        ...result,
      });
    }

    if (payload.kind === "moment") {
      if (!payload.content?.trim()) {
        return NextResponse.json(
          { error: "碎碎念内容不能为空" },
          { status: 400 }
        );
      }

      const existing = getAllMoments();
      const now = new Date();
      const pad = (n: number) => String(n).padStart(2, "0");
      const formattedDate = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(
        now.getDate()
      )} ${pad(now.getHours())}:${pad(now.getMinutes())}`;

      const newMoment: MomentItem = {
        id: `m-${Date.now()}`,
        date: formattedDate,
        content: payload.content.trim(),
        mood: payload.mood || "❄️ 雪落时分",
        location: payload.location?.trim() || "雪境观测站",
        weather: payload.weather?.trim() || "微雪 -1°C",
        tags: (payload.tags || []).map((t) => t.trim()).filter(Boolean),
        images: (payload.images || []).filter(Boolean),
        likes: 1,
      };

      const updated = [newMoment, ...existing];
      const result = await publishContentFile(
        "content/moments.json",
        `${JSON.stringify(updated, null, 2)}\n`,
        `feat(moment): add moment ${newMoment.id}`
      );

      revalidatePath("/");
      revalidatePath("/moments");

      return NextResponse.json({
        ok: true,
        moment: newMoment,
        url: "/moments",
        ...result,
      });
    }

    return NextResponse.json({ error: "不支持的发布类型" }, { status: 400 });
  } catch (error) {
    console.error("[API /publish] Error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "发布失败" },
      { status: 500 }
    );
  }
}
