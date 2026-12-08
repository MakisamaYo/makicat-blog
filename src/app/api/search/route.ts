import { NextResponse } from "next/server";
import { getAllAcgItems, getAllMoments, getAllPosts } from "@/lib/content";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") || "").trim().toLowerCase();

  const posts = getAllPosts();
  const moments = getAllMoments();
  const acg = getAllAcgItems();

  if (!q) {
    return NextResponse.json({
      posts: posts.slice(0, 6),
      moments: moments.slice(0, 4),
      acg: acg.slice(0, 4),
    });
  }

  const matchedPosts = posts.filter(
    (p) =>
      p.title.toLowerCase().includes(q) ||
      p.summary.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q) ||
      p.tags.some((t) => t.toLowerCase().includes(q))
  );

  const matchedMoments = moments.filter(
    (m) =>
      m.content.toLowerCase().includes(q) ||
      m.mood.toLowerCase().includes(q) ||
      m.tags.some((t) => t.toLowerCase().includes(q))
  );

  const matchedAcg = acg.filter(
    (a) =>
      a.title.toLowerCase().includes(q) ||
      (a.originalTitle && a.originalTitle.toLowerCase().includes(q)) ||
      a.comment.toLowerCase().includes(q) ||
      a.tags.some((t) => t.toLowerCase().includes(q))
  );

  return NextResponse.json({
    posts: matchedPosts.slice(0, 8),
    moments: matchedMoments.slice(0, 6),
    acg: matchedAcg.slice(0, 6),
  });
}
