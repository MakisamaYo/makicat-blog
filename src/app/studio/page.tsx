import type { Metadata } from "next";
import { StudioEditor } from "@/components/StudioEditor";

export const metadata: Metadata = {
  title: "写作与管理台 Studio",
  description:
    "在线撰写与管理 MDX 文章、生活碎碎念与 ACG 追番进度，支持 S3/R2 图床上传与 GitHub API 一键发布。",
  robots: { index: false, follow: false },
};

export default async function StudioPage({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string }>;
}) {
  const params = await searchParams;
  const initialMode =
    params.mode === "moment" ||
    params.mode === "acg" ||
    params.mode === "manage"
      ? params.mode
      : "post";
  return <StudioEditor initialMode={initialMode} />;
}
