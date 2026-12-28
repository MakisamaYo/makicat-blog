"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  Bot,
  CalendarDays,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Cloud,
  CornerDownRight,
  Crown,
  Database,
  Download,
  ExternalLink,
  Eye,
  Film,
  Footprints,
  Gamepad2,
  Github,
  HeartHandshake,
  Image as ImageIcon,
  ImagePlus,
  LayoutDashboard,
  Link2,
  Loader2,
  LogOut,
  MessageCircle,
  Music2,
  Palette,
  Pencil,
  Plus,
  Radio,
  RefreshCw,
  Save,
  Send,
  Settings,
  Sparkles,
  Trash2,
  Tv,
  Type,
  Upload,
  X,
} from "lucide-react";
import type {
  AcgItem,
  BgmTrackItem,
  FriendApplication,
  FriendLink,
  GalleryPhoto,
  MomentItem,
  PostMeta,
} from "@/lib/content";
import type {
  MomentComment,
  MomentCommentsMap,
} from "@/lib/moment-comments";
import type {
  BackgroundScene,
  GameUidEntry,
  SiteSettings,
} from "@/lib/site-settings";
import {
  DEFAULT_BACKDROP_SETTINGS,
  DEFAULT_GREETING_SETTINGS,
  DEFAULT_MAGIC_CIRCLES_SETTINGS,
  DEFAULT_MAGIC_QUOTE_SETTINGS,
  DEFAULT_MASCOT_SETTINGS,
  DEFAULT_PAPER_PLANE_SETTINGS,
  GALLERY_ALBUMS,
  getWallpaperFontClass,
  isLightHexColor,
  MAGIC_CIRCLE_STYLES,
  normalizeBackdropSettings,
  normalizeGalleryAlbum,
  normalizeGreetingSettings,
  normalizeMagicCirclesSettings,
  normalizeMagicQuoteSettings,
  normalizeMascotSettings,
  normalizePaperPlaneSettings,
  SITE_SOLID_COLORS,
  SITE_THEME_PALETTES,
  splitWallpaperTitle,
  WALLPAPER_FONT_PRESETS,
  WALLPAPER_SUBTITLE_EFFECTS,
  type GalleryAlbum,
  type GreetingSettings,
  type MagicCirclesSettings,
  type MagicQuoteSettings,
  type MascotSettings,
  type PaperPlaneSettings,
  type SiteBackdropSettings,
  type ThemePaletteId,
} from "@/lib/site-customization";
import { BilibiliTvIcon } from "@/components/BilibiliTvIcon";
import { WallpaperRollingSubtitle } from "@/components/HomeWallpaperMode";
import { PaperPlaneSvg } from "@/components/HeroPaperPlane";
import type { VisitorSummary } from "@/lib/visitor-types";
import { getOptimizedImageUrl } from "@/lib/media";
import { CrystalImage } from "@/components/CrystalImage";

type BatchScope =
  | "post"
  | "moment"
  | "comment"
  | "gallery"
  | "acg"
  | "friend"
  | "bgm";

const EMPTY_SELECTION: Record<BatchScope, string[]> = {
  post: [],
  moment: [],
  comment: [],
  gallery: [],
  acg: [],
  friend: [],
  bgm: [],
};

type TabKey =
  | "overview"
  | "posts"
  | "moments"
  | "comments"
  | "gallery"
  | "acg"
  | "community"
  | "settings";

interface EditablePost extends PostMeta {
  body: string;
}

interface ManageResponse {
  ok: boolean;
  storageProvider: "netlify-blobs" | "github" | "local";
  posts: EditablePost[];
  moments: MomentItem[];
  acg: AcgItem[];
  friends: FriendLink[];
  friendApplications?: FriendApplication[];
  bgm: BgmTrackItem[];
  gallery: GalleryPhoto[];
  momentComments: MomentCommentsMap;
  siteSettings: SiteSettings;
  visitorSummary?: VisitorSummary;
}

function isVideoUrl(url: string): boolean {
  return /\.(mp4|webm|mov|ogv|m4v|mkv)(\?.*)?$/i.test(url);
}

function isGifUrl(url: string): boolean {
  return /\.(gif|apng)(\?.*)?$/i.test(url);
}

const INPUT_CLASS =
  "w-full rounded-xl border border-sky-300/45 bg-white/75 px-3.5 py-2 text-sm text-[var(--fg-primary)] placeholder:text-[var(--fg-muted)] focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/20 dark:bg-slate-900/55";

const LABEL_CLASS = "mb-1 block text-xs font-bold text-[var(--fg-secondary)]";

const CHUNK_THRESHOLD_BYTES = Math.floor(2.5 * 1024 * 1024);
const CHUNK_SIZE_BYTES = 2 * 1024 * 1024;

interface UploadApiPayload {
  ok?: boolean;
  done?: boolean;
  url?: string;
  error?: string;
}

async function safeParseUploadJson(res: Response): Promise<UploadApiPayload> {
  const raw = await res.text();
  try {
    return JSON.parse(raw) as UploadApiPayload;
  } catch {
    if (res.status === 413) {
      return { error: "单个请求体过大（HTTP 413），已触发网关限制，请重试" };
    }
    return {
      error: `上传接口返回异常（HTTP ${res.status}）${raw ? `：${raw.slice(0, 80)}` : ""}`,
    };
  }
}

function parseAudioMetaFromFilename(filename: string): {
  title: string;
  artist: string;
} {
  const base = filename.replace(/\.[^.]+$/, "").trim();
  const dashIdx = base.indexOf(" - ");
  if (dashIdx > 0 && dashIdx < base.length - 3) {
    return {
      artist: base.slice(0, dashIdx).trim(),
      title: base.slice(dashIdx + 3).trim(),
    };
  }
  return { title: base, artist: "" };
}

function readLocalAudioDuration(file: File): Promise<string> {
  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const audio = new Audio();
    audio.preload = "metadata";
    let settled = false;
    const finish = (val: string) => {
      if (settled) return;
      settled = true;
      URL.revokeObjectURL(objectUrl);
      resolve(val);
    };
    const timer = window.setTimeout(() => finish(""), 3500);
    audio.onloadedmetadata = () => {
      window.clearTimeout(timer);
      const secs = Math.round(audio.duration);
      if (Number.isFinite(secs) && secs > 0) {
        const m = String(Math.floor(secs / 60)).padStart(2, "0");
        const s = String(secs % 60).padStart(2, "0");
        finish(`${m}:${s}`);
      } else {
        finish("");
      }
    };
    audio.onerror = () => {
      window.clearTimeout(timer);
      finish("");
    };
    audio.src = objectUrl;
  });
}

async function decodeLyricsFile(file: File): Promise<string> {
  const buf = await file.arrayBuffer();
  const bytes = new Uint8Array(buf);
  // Check UTF-16 BOM
  if (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xfe) {
    return new TextDecoder("utf-16le").decode(bytes).replace(/^\uFEFF/, "");
  }
  if (bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff) {
    return new TextDecoder("utf-16be").decode(bytes).replace(/^\uFEFF/, "");
  }
  try {
    return new TextDecoder("utf-8", { fatal: true })
      .decode(bytes)
      .replace(/^\uFEFF/, "");
  } catch {
    try {
      return new TextDecoder("gb18030").decode(bytes).replace(/^\uFEFF/, "");
    } catch {
      return new TextDecoder("utf-8").decode(bytes).replace(/^\uFEFF/, "");
    }
  }
}

function extractLrcTags(raw: string): { title: string; artist: string } {
  const tiMatch = raw.match(/^\s*\[ti:([^\]]+)\]/im);
  const arMatch = raw.match(/^\s*\[ar:([^\]]+)\]/im);
  return {
    title: tiMatch ? tiMatch[1].trim() : "",
    artist: arMatch ? arMatch[1].trim() : "",
  };
}

function summarizeLyricsText(raw: string): string {
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return "";
  const timedCount = lines.filter((l) =>
    /\[\d{1,3}:\d{2}(?:[.:]\d{1,3})?\]/.test(l)
  ).length;
  if (timedCount > 0) {
    return `已识别 ${timedCount} 句时间轴歌词（LRC 精准滚动）`;
  }
  return `已识别 ${lines.length} 行纯文本歌词（将按时长自动滚动）`;
}

export function AdminConsole() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TabKey>("overview");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [selectedMap, setSelectedMap] =
    useState<Record<BatchScope, string[]>>(EMPTY_SELECTION);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<string | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);
  const [toast, setToast] = useState<{
    type: "ok" | "err";
    text: string;
    href?: string;
  } | null>(null);

  // Inventory from backend
  const [storageProvider, setStorageProvider] = useState<
    "netlify-blobs" | "github" | "local"
  >("local");
  const [posts, setPosts] = useState<EditablePost[]>([]);
  const [moments, setMoments] = useState<MomentItem[]>([]);
  const [acgList, setAcgList] = useState<AcgItem[]>([]);
  const [friends, setFriends] = useState<FriendLink[]>([]);
  const [friendApplications, setFriendApplications] = useState<
    FriendApplication[]
  >([]);
  const [bgmList, setBgmList] = useState<BgmTrackItem[]>([]);
  const [galleryList, setGalleryList] = useState<GalleryPhoto[]>([]);
  const [commentsMap, setCommentsMap] = useState<MomentCommentsMap>({});
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [visitorSummary, setVisitorSummary] = useState<VisitorSummary | null>(
    null
  );
  const [visitorBusy, setVisitorBusy] = useState(false);
  const [exportingBackup, setExportingBackup] = useState(false);

  // 1) Post Editor State
  const [editingPostSlug, setEditingPostSlug] = useState<string | null>(null);
  const [postTitle, setPostTitle] = useState("");
  const [postSlug, setPostSlug] = useState("");
  const [postDate, setPostDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [postCategory, setPostCategory] = useState("生活随笔");
  const [postTags, setPostTags] = useState("冬日, 日常");
  const [postMood, setPostMood] = useState("❄️ 雪境随记");
  const [postSummary, setPostSummary] = useState("");
  const [postCovers, setPostCovers] = useState<string[]>([
    "/images/cover-winter-desk.svg",
  ]);
  const [postCoverUrlInput, setPostCoverUrlInput] = useState("");
  const [postFeatured, setPostFeatured] = useState(false);
  const [postBody, setPostBody] = useState(
    "## 雪落窗边\n\n在这里记录今天的灵感与故事……"
  );
  const [postPreview, setPostPreview] = useState(false);

  // 2) Moment Editor State
  const [editingMomentId, setEditingMomentId] = useState<string | null>(null);
  const [momentContent, setMomentContent] = useState("");
  const [momentMood, setMomentMood] = useState("❄️ 雪落时分");
  const [momentLocation, setMomentLocation] = useState("初雪窗边小屋");
  const [momentWeather, setMomentWeather] = useState("微雪 -1°C");
  const [momentTags, setMomentTags] = useState("日常, 碎片");
  const [momentImages, setMomentImages] = useState<string[]>([]);
  const [momentUrlInput, setMomentUrlInput] = useState("");
  const [momentDragging, setMomentDragging] = useState(false);

  // 3) Comments Moderation State
  const [commentFilter, setCommentFilter] = useState("");
  const [commentStatusFilter, setCommentStatusFilter] = useState<
    "all" | "pending" | "approved" | "guestbook" | "post"
  >("all");
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  // 4) ACG Editor State
  const [editingAcgId, setEditingAcgId] = useState<string | null>(null);
  const [acgTitle, setAcgTitle] = useState("");
  const [acgOriginalTitle, setAcgOriginalTitle] = useState("");
  const [acgKind, setAcgKind] = useState<"anime" | "game" | "music">("anime");
  const [acgStatus, setAcgStatus] = useState<
    "watching" | "completed" | "wishlist"
  >("watching");
  const [acgRating, setAcgRating] = useState("9.5");
  const [acgProgress, setAcgProgress] = useState("第 12 集 / 24 集");
  const [acgProgressPercent, setAcgProgressPercent] = useState("50");
  const [acgCover, setAcgCover] = useState("/images/cover-acg-crystal.svg");
  const [acgTags, setAcgTags] = useState("治愈, 推荐");
  const [acgLinkUrl, setAcgLinkUrl] = useState("");
  const [acgLinkLabel, setAcgLinkLabel] = useState("");
  const [acgComment, setAcgComment] = useState("");

  // 5) Friends & BGM Editor State
  const [editingFriendId, setEditingFriendId] = useState<string | null>(null);
  const [friendName, setFriendName] = useState("");
  const [friendUrl, setFriendUrl] = useState("");
  const [friendAvatar, setFriendAvatar] = useState("/images/avatar-maki.jpg");
  const [friendTag, setFriendTag] = useState("二次元");
  const [friendDesc, setFriendDesc] = useState("");

  const [editingBgmId, setEditingBgmId] = useState<string | null>(null);
  const [bgmTitle, setBgmTitle] = useState("");
  const [bgmArtist, setBgmArtist] = useState("");
  const [bgmDuration, setBgmDuration] = useState("");
  const [bgmCover, setBgmCover] = useState("/images/cover-acg-crystal.svg");
  const [bgmAudioUrl, setBgmAudioUrl] = useState("");
  const [bgmLyrics, setBgmLyrics] = useState("");

  // 6) Gallery Photo Editor State
  const [editingGalleryId, setEditingGalleryId] = useState<string | null>(null);
  const [galTitle, setGalTitle] = useState("");
  const [galUrl, setGalUrl] = useState("");
  const [galAlbum, setGalAlbum] = useState<GalleryAlbum>("AI绘图");
  const [galFilterAlbum, setGalFilterAlbum] = useState<"全部图片" | GalleryAlbum>(
    "全部图片"
  );
  const [galDate, setGalDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [galLocation, setGalLocation] = useState("雪境观测站");
  const [galCamera, setGalCamera] = useState("AI绘图");
  const [galTags, setGalTags] = useState("AI绘图, 精选");
  const [galCaption, setGalCaption] = useState("");
  const [galFeatured, setGalFeatured] = useState(false);

  // 7) Background Wallpaper Quick-Add & Collapsible Panel State
  const [newBgUrl, setNewBgUrl] = useState("");
  const [newBgTitle, setNewBgTitle] = useState("");
  const [backgroundsCollapsed, setBackgroundsCollapsed] = useState(true);

  const showToast = useCallback(
    (type: "ok" | "err", text: string, href?: string) => {
      setToast({ type, text, href });
    },
    []
  );

  const loadInventory = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/manage", { cache: "no-store" });
      if (res.status === 401) {
        router.refresh();
        return;
      }
      const data = (await res.json()) as ManageResponse & { error?: string };
      if (!res.ok) {
        showToast("err", data.error || "加载后台数据失败");
        return;
      }
      setStorageProvider(data.storageProvider || "local");
      setPosts(data.posts || []);
      setMoments(data.moments || []);
      setAcgList(data.acg || []);
      setFriends(data.friends || []);
      setFriendApplications(data.friendApplications || []);
      setBgmList(data.bgm || []);
      setGalleryList(data.gallery || []);
      setCommentsMap(data.momentComments || {});
      setSettings(data.siteSettings || null);
      setVisitorSummary(data.visitorSummary || null);
    } catch {
      showToast("err", "无法连接到后端 API");
    } finally {
      setLoading(false);
    }
  }, [router, showToast]);

  const handleRefreshVisitors = useCallback(async () => {
    setVisitorBusy(true);
    try {
      const res = await fetch("/api/visitors", { cache: "no-store" });
      const data = (await res.json()) as {
        ok?: boolean;
        summary?: VisitorSummary;
        error?: string;
      };
      if (!res.ok || !data.summary) {
        showToast("err", data.error || "刷新访客数据失败");
        return;
      }
      setVisitorSummary(data.summary);
      showToast("ok", "访客到访数据已同步");
    } catch {
      showToast("err", "刷新访客数据时网络异常");
    } finally {
      setVisitorBusy(false);
    }
  }, [showToast]);

  const handleResetVisitors = useCallback(async () => {
    const confirmed = window.confirm(
      "确定要清空全部到访统计与每日日历记录吗？\n清空后累计到访、今日到访与日历每日人数将全部归零。"
    );
    if (!confirmed) return;

    setVisitorBusy(true);
    setToast(null);
    try {
      const res = await fetch("/api/visitors", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reset" }),
      });
      if (res.status === 401) {
        router.refresh();
        return;
      }
      const data = (await res.json()) as {
        ok?: boolean;
        summary?: VisitorSummary;
        message?: string;
        error?: string;
      };
      if (!res.ok || !data.summary) {
        showToast("err", data.error || "清空访客记录失败");
        return;
      }
      setVisitorSummary(data.summary);
      showToast("ok", data.message || "访客记录已全部清空", "/#scene-visitors");
    } catch {
      showToast("err", "清空访客记录时网络异常");
    } finally {
      setVisitorBusy(false);
    }
  }, [router, showToast]);

  useEffect(() => {
    void loadInventory();
  }, [loadInventory]);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await fetch("/api/admin/logout", { method: "POST" });
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  };

  const handleExportBackup = useCallback(async () => {
    setExportingBackup(true);
    setToast(null);
    try {
      const res = await fetch("/api/admin/backup", { cache: "no-store" });
      if (res.status === 401) {
        router.refresh();
        return;
      }
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        showToast("err", err.error || "导出全站备份失败");
        return;
      }
      const blob = await res.blob();
      const cd = res.headers.get("content-disposition") || "";
      const nameMatch = cd.match(/filename="([^"]+)"/i);
      const filename =
        nameMatch?.[1] ||
        `makicat-backup-${new Date().toISOString().slice(0, 10)}.json`;

      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast("ok", `全站数据快照已导出：${filename}`);
    } catch {
      showToast("err", "导出备份时发生网络异常");
    } finally {
      setExportingBackup(false);
    }
  }, [router, showToast]);

  // Unified File Upload Helper (auto-chunks >2.5MB files to bypass Netlify 6MB limit)
  const uploadSingleFile = async (file: File): Promise<string | null> => {
    if (file.name.toLowerCase().endsWith(".ncm")) {
      throw new Error(
        "检测到网易云加密缓存文件 (.ncm)，浏览器无法直接解码播放，请先使用标准 MP3 / FLAC / M4A / OGG / WAV 音频文件"
      );
    }

    if (file.size <= CHUNK_THRESHOLD_BYTES) {
      setUploadProgress(`正在上传 ${file.name}...`);
      const fd = new FormData();
      fd.append("mode", "single");
      fd.append("file", file);
      const res = await fetch("/api/upload", {
        method: "POST",
        body: fd,
      });
      const data = await safeParseUploadJson(res);
      if (!res.ok || !data.url) {
        throw new Error(data.error || `上传失败：${file.name}`);
      }
      return data.url;
    }

    // Large file (>2.5MB): upload sequentially in 2MB chunks
    const uploadId = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
    const totalChunks = Math.ceil(file.size / CHUNK_SIZE_BYTES);
    let finalUrl: string | null = null;

    for (let chunkIndex = 0; chunkIndex < totalChunks; chunkIndex++) {
      const start = chunkIndex * CHUNK_SIZE_BYTES;
      const end = Math.min(file.size, start + CHUNK_SIZE_BYTES);
      const slice = file.slice(start, end);
      const pct = Math.min(
        99,
        Math.round(((chunkIndex + 0.5) / totalChunks) * 100)
      );
      setUploadProgress(
        `分片上传 ${file.name} (${chunkIndex + 1}/${totalChunks} · ${pct}%)`
      );

      const fd = new FormData();
      fd.append("mode", "chunk");
      fd.append("uploadId", uploadId);
      fd.append("filename", file.name);
      fd.append("mimeType", file.type || "");
      fd.append("chunkIndex", String(chunkIndex));
      fd.append("totalChunks", String(totalChunks));
      fd.append("totalSize", String(file.size));
      fd.append("chunkSize", String(CHUNK_SIZE_BYTES));
      fd.append("file", slice, `chunk-${chunkIndex}`);

      const res = await fetch("/api/upload", {
        method: "POST",
        body: fd,
      });
      const data = await safeParseUploadJson(res);
      if (!res.ok || !data.ok) {
        throw new Error(
          data.error ||
            `分片 ${chunkIndex + 1}/${totalChunks} 上传失败（HTTP ${res.status}）`
        );
      }
      if (chunkIndex === totalChunks - 1) {
        finalUrl = data.url || null;
      }
    }

    if (!finalUrl) {
      throw new Error(`分片合并未返回文件地址：${file.name}`);
    }
    return finalUrl;
  };

  const uploadBatchFiles = async (
    files: FileList | File[],
    onUploaded: (urls: string[]) => void
  ) => {
    const list = Array.from(files);
    if (list.length === 0) return;
    setUploading(true);
    setUploadProgress(null);
    setToast(null);
    const uploadedUrls: string[] = [];
    try {
      for (const file of list) {
        const url = await uploadSingleFile(file);
        if (url) uploadedUrls.push(url);
      }
      if (uploadedUrls.length > 0) {
        onUploaded(uploadedUrls);
        showToast("ok", `已上传 ${uploadedUrls.length} 个媒体文件至云端存储 ✨`);
      }
    } catch (err) {
      showToast("err", err instanceof Error ? err.message : "上传失败");
    } finally {
      setUploading(false);
      setUploadProgress(null);
    }
  };

  // ---------- Computed Comments List ----------
  const flatComments = useMemo(() => {
    const momentLookup = new Map(moments.map((m) => [m.id, m]));
    const postLookup = new Map(posts.map((p) => [p.slug, p.title]));
    const rows: Array<{
      comment: MomentComment;
      momentSnippet: string;
      momentDate: string;
    }> = [];
    for (const [mId, list] of Object.entries(commentsMap)) {
      const m = momentLookup.get(mId);
      const isGuestbook = mId === "guestbook";
      const isPost = mId.startsWith("post-");
      const postSlug = isPost ? mId.slice(5) : "";
      const postTitle = isPost ? postLookup.get(postSlug) : undefined;
      for (const c of list || []) {
        rows.push({
          comment: c,
          momentSnippet: isGuestbook
            ? "雪境留言贴纸墙 (/friends)"
            : isPost
              ? postTitle
                ? `文章：《${postTitle}》`
                : `文章 /posts/${postSlug}`
              : m
                ? m.content.slice(0, 42)
                : `动态 ${mId}`,
          momentDate: m ? m.date : "",
        });
      }
    }
    rows.sort((a, b) => {
      const aPending = a.comment.status === "pending" ? 0 : 1;
      const bPending = b.comment.status === "pending" ? 0 : 1;
      if (aPending !== bPending) return aPending - bPending;
      return a.comment.createdAt < b.comment.createdAt ? 1 : -1;
    });
    const statusFiltered = rows.filter((r) => {
      if (commentStatusFilter === "pending") {
        return r.comment.status === "pending";
      }
      if (commentStatusFilter === "approved") {
        return r.comment.status !== "pending";
      }
      if (commentStatusFilter === "guestbook") {
        return r.comment.momentId === "guestbook";
      }
      if (commentStatusFilter === "post") {
        return r.comment.momentId.startsWith("post-");
      }
      return true;
    });
    const q = commentFilter.trim().toLowerCase();
    if (!q) return statusFiltered;
    return statusFiltered.filter(
      (r) =>
        r.comment.author.toLowerCase().includes(q) ||
        r.comment.content.toLowerCase().includes(q) ||
        r.momentSnippet.toLowerCase().includes(q)
    );
  }, [commentsMap, moments, posts, commentFilter, commentStatusFilter]);

  const pendingCommentsCount = useMemo(
    () =>
      Object.values(commentsMap).reduce(
        (sum, list) =>
          sum +
          (Array.isArray(list)
            ? list.filter((c) => c.status === "pending").length
            : 0),
        0
      ),
    [commentsMap]
  );

  const totalCommentsCount = useMemo(
    () =>
      Object.values(commentsMap).reduce(
        (sum, list) => sum + (Array.isArray(list) ? list.length : 0),
        0
      ),
    [commentsMap]
  );

  // ---------- Post Actions ----------
  const resetPostForm = () => {
    setEditingPostSlug(null);
    setPostTitle("");
    setPostSlug("");
    setPostDate(new Date().toISOString().slice(0, 10));
    setPostCategory("生活随笔");
    setPostTags("冬日, 日常");
    setPostMood("❄️ 雪境随记");
    setPostSummary("");
    setPostCovers(["/images/cover-winter-desk.svg"]);
    setPostCoverUrlInput("");
    setPostFeatured(false);
    setPostBody("## 雪落窗边\n\n在这里记录今天的灵感与故事……");
  };

  const startEditPost = (post: EditablePost) => {
    setEditingPostSlug(post.slug);
    setPostTitle(post.title);
    setPostSlug(post.slug);
    setPostDate(post.date);
    setPostCategory(post.category);
    setPostTags(post.tags.join(", "));
    setPostMood(post.mood || "❄️ 雪境随记");
    setPostSummary(post.summary);
    setPostCovers(
      post.covers && post.covers.length > 0 ? [...post.covers] : [post.cover]
    );
    setPostFeatured(Boolean(post.featured));
    setPostBody(post.body || "");
    setActiveTab("posts");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSavePost = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setToast(null);
    try {
      const cleanCovers = postCovers.map((c) => c.trim()).filter(Boolean);
      const res = await fetch("/api/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "post",
          slug: postSlug || postTitle,
          title: postTitle,
          date: postDate,
          summary: postSummary,
          category: postCategory,
          tags: postTags
            .split(/[,，]/)
            .map((t) => t.trim())
            .filter(Boolean),
          cover: cleanCovers[0] || "/images/cover-winter-desk.svg",
          covers: cleanCovers,
          mood: postMood,
          featured: postFeatured,
          body: postBody,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        url?: string;
        message?: string;
        error?: string;
      };
      if (!res.ok) {
        showToast("err", data.error || "文章发布失败");
        return;
      }
      showToast("ok", data.message || "文章已保存上线！", data.url);
      await loadInventory();
      if (!editingPostSlug) resetPostForm();
    } catch {
      showToast("err", "保存文章时发生网络错误");
    } finally {
      setSaving(false);
    }
  };

  // ---------- Moment Actions ----------
  const resetMomentForm = () => {
    setEditingMomentId(null);
    setMomentContent("");
    setMomentMood("❄️ 雪落时分");
    setMomentLocation("初雪窗边小屋");
    setMomentWeather("微雪 -1°C");
    setMomentTags("日常, 碎片");
    setMomentImages([]);
    setMomentUrlInput("");
  };

  const startEditMoment = (m: MomentItem) => {
    setEditingMomentId(m.id);
    setMomentContent(m.content);
    setMomentMood(m.mood);
    setMomentLocation(m.location || "");
    setMomentWeather(m.weather || "");
    setMomentTags(m.tags.join(", "));
    setMomentImages(m.images ? [...m.images] : []);
    setActiveTab("moments");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSaveMoment = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setToast(null);
    try {
      const tagsArr = momentTags
        .split(/[,，]/)
        .map((t) => t.trim())
        .filter(Boolean);

      const res = editingMomentId
        ? await fetch("/api/manage", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              action: "update_moment",
              item: {
                id: editingMomentId,
                content: momentContent,
                mood: momentMood,
                location: momentLocation,
                weather: momentWeather,
                tags: tagsArr,
                images: momentImages,
              },
            }),
          })
        : await fetch("/api/publish", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              kind: "moment",
              content: momentContent,
              mood: momentMood,
              location: momentLocation,
              weather: momentWeather,
              tags: tagsArr,
              images: momentImages,
            }),
          });

      const data = (await res.json()) as {
        ok?: boolean;
        message?: string;
        error?: string;
      };
      if (!res.ok) {
        showToast("err", data.error || "保存碎碎念失败");
        return;
      }
      showToast("ok", data.message || "碎碎念已同步至云端！", "/moments");
      resetMomentForm();
      await loadInventory();
    } catch {
      showToast("err", "保存碎碎念时发生网络错误");
    } finally {
      setSaving(false);
    }
  };

  // ---------- Comment Moderation Actions ----------
  const handleReplyComment = async (
    momentId: string,
    replyTo: string,
    draftKey: string
  ) => {
    const text = (replyDrafts[draftKey] || "").trim();
    if (!text) return;
    setSaving(true);
    try {
      const res = await fetch("/api/manage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "reply_comment",
          momentId,
          replyTo,
          content: text,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        momentComments?: MomentCommentsMap;
        message?: string;
        error?: string;
      };
      if (!res.ok) {
        showToast("err", data.error || "回复失败");
        return;
      }
      if (data.momentComments) setCommentsMap(data.momentComments);
      setReplyDrafts((prev) => ({ ...prev, [draftKey]: "" }));
      showToast(
        "ok",
        data.message || "已以站长身份回复！",
        momentId === "guestbook"
          ? "/friends"
          : momentId.startsWith("post-")
            ? `/posts/${momentId.slice(5)}`
            : "/moments"
      );
    } finally {
      setSaving(false);
    }
  };

  const handleModerateComment = async (
    momentId: string,
    commentId: string,
    nextStatus: "approved" | "pending"
  ) => {
    setSaving(true);
    try {
      const res = await fetch("/api/manage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "moderate_comment",
          momentId,
          commentId,
          status: nextStatus,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        momentComments?: MomentCommentsMap;
        message?: string;
        error?: string;
      };
      if (!res.ok) {
        showToast("err", data.error || "审核状态更新失败");
        return;
      }
      if (data.momentComments) setCommentsMap(data.momentComments);
      showToast(
        "ok",
        data.message ||
          (nextStatus === "approved"
            ? "已通过审核并公开展示！"
            : "已撤回为待审核状态"),
        momentId === "guestbook"
          ? "/friends"
          : momentId.startsWith("post-")
            ? `/posts/${momentId.slice(5)}`
            : "/moments"
      );
    } finally {
      setSaving(false);
    }
  };

  // ---------- ACG Actions ----------
  const resetAcgForm = () => {
    setEditingAcgId(null);
    setAcgTitle("");
    setAcgOriginalTitle("");
    setAcgKind("anime");
    setAcgStatus("watching");
    setAcgRating("9.5");
    setAcgProgress("第 12 集 / 24 集");
    setAcgProgressPercent("50");
    setAcgCover("/images/cover-acg-crystal.svg");
    setAcgTags("治愈, 推荐");
    setAcgLinkUrl("");
    setAcgLinkLabel("");
    setAcgComment("");
  };

  const startEditAcg = (item: AcgItem) => {
    setEditingAcgId(item.id);
    setAcgTitle(item.title);
    setAcgOriginalTitle(item.originalTitle || "");
    setAcgKind(item.kind);
    setAcgStatus(item.status);
    setAcgRating(String(item.rating));
    setAcgProgress(item.progress);
    setAcgProgressPercent(String(item.progressPercent));
    setAcgCover(item.cover);
    setAcgTags(item.tags.join(", "));
    setAcgLinkUrl(item.linkUrl || "");
    setAcgLinkLabel(item.linkLabel || "");
    setAcgComment(item.comment);
    setActiveTab("acg");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSaveAcg = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/manage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "upsert_acg",
          item: {
            id: editingAcgId || undefined,
            title: acgTitle,
            originalTitle: acgOriginalTitle,
            kind: acgKind,
            status: acgStatus,
            rating: Number(acgRating) || 9.0,
            progress: acgProgress,
            progressPercent: Number(acgProgressPercent) || 0,
            cover: acgCover,
            comment: acgComment,
            linkUrl: acgLinkUrl.trim() || undefined,
            linkLabel: acgLinkLabel.trim() || undefined,
            tags: acgTags
              .split(/[,，]/)
              .map((t) => t.trim())
              .filter(Boolean),
          },
        }),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        showToast("err", data.error || "保存 ACG 条目失败");
        return;
      }
      showToast("ok", data.message || "二次元清单已更新！", "/acg");
      resetAcgForm();
      await loadInventory();
    } finally {
      setSaving(false);
    }
  };

  // ---------- Friend & BGM Actions ----------
  const resetFriendForm = () => {
    setEditingFriendId(null);
    setFriendName("");
    setFriendUrl("");
    setFriendAvatar("/images/avatar-maki.jpg");
    setFriendTag("二次元");
    setFriendDesc("");
  };

  const handleSaveFriend = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/manage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "upsert_friend",
          item: {
            id: editingFriendId || undefined,
            name: friendName,
            url: friendUrl,
            avatar: friendAvatar,
            tag: friendTag,
            desc: friendDesc,
          },
        }),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        showToast("err", data.error || "保存友链失败");
        return;
      }
      showToast("ok", data.message || "友链已更新！", "/friends");
      resetFriendForm();
      await loadInventory();
    } finally {
      setSaving(false);
    }
  };

  const handleMoveFriend = async (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= friends.length) return;
    const prevFriends = friends;
    const nextFriends = [...friends];
    const [moved] = nextFriends.splice(index, 1);
    nextFriends.splice(targetIndex, 0, moved);
    setFriends(nextFriends);
    setSaving(true);
    try {
      const res = await fetch("/api/manage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "reorder_friends",
          ids: nextFriends.map((f) => f.id),
        }),
      });
      const data = (await res.json()) as {
        friends?: FriendLink[];
        message?: string;
        error?: string;
      };
      if (!res.ok) {
        setFriends(prevFriends);
        showToast("err", data.error || "调整友链顺序失败");
        return;
      }
      if (Array.isArray(data.friends)) {
        setFriends(data.friends);
      }
      showToast("ok", data.message || "友链展示顺序已更新！", "/friends");
    } catch {
      setFriends(prevFriends);
      showToast("err", "调整友链顺序时网络异常");
    } finally {
      setSaving(false);
    }
  };

  const handleApproveFriendApplication = async (app: FriendApplication) => {
    setSaving(true);
    try {
      const res = await fetch("/api/manage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "approve_friend_application",
          id: app.id,
        }),
      });
      const data = (await res.json()) as {
        friends?: FriendLink[];
        friendApplications?: FriendApplication[];
        message?: string;
        error?: string;
      };
      if (!res.ok) {
        showToast("err", data.error || "通过友链申请失败");
        return;
      }
      if (Array.isArray(data.friends)) setFriends(data.friends);
      if (Array.isArray(data.friendApplications)) {
        setFriendApplications(data.friendApplications);
      }
      showToast(
        "ok",
        data.message || `已通过「${app.name}」并直接上架冰晶友链墙！`,
        "/friends"
      );
    } finally {
      setSaving(false);
    }
  };

  const handleRejectFriendApplication = async (app: FriendApplication) => {
    const confirmed = window.confirm(
      `确定拒绝并删除「${app.name}」（${app.url}）的友链申请吗？`
    );
    if (!confirmed) return;
    setSaving(true);
    try {
      const res = await fetch("/api/manage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "reject_friend_application",
          id: app.id,
        }),
      });
      const data = (await res.json()) as {
        friendApplications?: FriendApplication[];
        message?: string;
        error?: string;
      };
      if (!res.ok) {
        showToast("err", data.error || "移除友链申请失败");
        return;
      }
      if (Array.isArray(data.friendApplications)) {
        setFriendApplications(data.friendApplications);
      }
      showToast("ok", data.message || "已拒绝并删除该条友链申请");
    } finally {
      setSaving(false);
    }
  };

  const resetBgmForm = () => {
    setEditingBgmId(null);
    setBgmTitle("");
    setBgmArtist("");
    setBgmDuration("");
    setBgmCover("/images/cover-acg-crystal.svg");
    setBgmAudioUrl("");
    setBgmLyrics("");
  };

  const handleSaveBgm = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/manage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "upsert_bgm",
          item: {
            id: editingBgmId || undefined,
            title: bgmTitle,
            artist: bgmArtist,
            duration: bgmDuration,
            cover: bgmCover,
            audioUrl: bgmAudioUrl,
            lyrics: bgmLyrics,
          },
        }),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        showToast("err", data.error || "保存 BGM 失败");
        return;
      }
      showToast("ok", data.message || "BGM 歌单已更新！", "/music");
      window.dispatchEvent(new Event("yukilog:bgm-reload"));
      resetBgmForm();
      await loadInventory();
    } finally {
      setSaving(false);
    }
  };

  // ---------- Gallery Actions ----------
  const resetGalleryForm = () => {
    setEditingGalleryId(null);
    setGalTitle("");
    setGalUrl("");
    setGalAlbum("AI绘图");
    setGalDate(new Date().toISOString().slice(0, 10));
    setGalLocation("雪境观测站");
    setGalCamera("AI绘图");
    setGalTags("AI绘图, 精选");
    setGalCaption("");
    setGalFeatured(false);
  };

  const startEditGallery = (photo: GalleryPhoto) => {
    setEditingGalleryId(photo.id);
    setGalTitle(photo.title);
    setGalUrl(photo.url);
    setGalAlbum(normalizeGalleryAlbum(photo.album));
    setGalDate(photo.date);
    setGalLocation(photo.location || "");
    setGalCamera(photo.camera || "");
    setGalTags((photo.tags || []).join(", "));
    setGalCaption(photo.caption || "");
    setGalFeatured(Boolean(photo.featured));
    setActiveTab("gallery");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSaveGallery = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/manage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "upsert_gallery",
          item: {
            id: editingGalleryId || undefined,
            title: galTitle,
            url: galUrl,
            album: galAlbum,
            date: galDate,
            location: galLocation,
            camera: galCamera,
            caption: galCaption,
            featured: galFeatured,
            tags: galTags
              .split(/[,，]/)
              .map((t) => t.trim())
              .filter(Boolean),
          },
        }),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        showToast("err", data.error || "保存相册照片失败");
        return;
      }
      showToast("ok", data.message || "相册已更新上线！", "/gallery");
      resetGalleryForm();
      await loadInventory();
    } finally {
      setSaving(false);
    }
  };

  // ---------- Site Settings & UIDs Action ----------
  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    try {
      const res = await fetch("/api/manage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "upsert_settings",
          settings,
        }),
      });
      const data = (await res.json()) as {
        siteSettings?: SiteSettings;
        message?: string;
        error?: string;
      };
      if (!res.ok) {
        showToast("err", data.error || "保存站点资料失败");
        return;
      }
      const savedSettings = data.siteSettings || settings;
      if (data.siteSettings) setSettings(data.siteSettings);
      const savedBackdrop = normalizeBackdropSettings(savedSettings.backdrop);
      document.documentElement.dataset.palette =
        savedSettings.themePalette || "glacier";
      document.documentElement.dataset.backdropMode = savedBackdrop.mode;
      document.documentElement.dataset.solidTone = isLightHexColor(
        savedBackdrop.solidColor
      )
        ? "light"
        : "dark";
      document.documentElement.style.setProperty(
        "--site-solid-bg",
        savedBackdrop.solidColor
      );
      window.dispatchEvent(new Event("yukilog:backgrounds-updated"));
      window.dispatchEvent(
        new CustomEvent("yukilog:site-settings-updated", {
          detail: {
            themePalette: savedSettings.themePalette,
            backdrop: savedBackdrop,
            mascot: savedSettings.mascot,
            paperPlane: savedSettings.paperPlane,
            greetings: savedSettings.greetings,
            magicQuote: savedSettings.magicQuote,
          },
        })
      );
      showToast(
        "ok",
        data.message || "主题配色、看板娘、纸飞机、时段问候、壁纸与站点配置已全站同步生效！",
        "/"
      );
    } finally {
      setSaving(false);
    }
  };

  const patchBackdrop = (
    patch: Partial<SiteBackdropSettings>,
    preserveRawLines = false
  ) => {
    const cur = settings?.backdrop ?? normalizeBackdropSettings(undefined);
    const merged: SiteBackdropSettings = {
      ...cur,
      ...patch,
    };
    const normalized = normalizeBackdropSettings(merged);
    setSettings((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        backdrop: preserveRawLines ? merged : normalized,
      };
    });
    document.documentElement.dataset.backdropMode = normalized.mode;
    document.documentElement.dataset.solidTone = isLightHexColor(
      normalized.solidColor
    )
      ? "light"
      : "dark";
    document.documentElement.style.setProperty(
      "--site-solid-bg",
      normalized.solidColor
    );
    window.dispatchEvent(
      new CustomEvent("yukilog:site-settings-updated", {
        detail: { backdrop: normalized },
      })
    );
  };

  const updateGreetingField = <K extends keyof GreetingSettings>(
    field: K,
    value: GreetingSettings[K]
  ) => {
    setSettings((prev) => {
      if (!prev) return prev;
      const cur = prev.greetings ?? normalizeGreetingSettings(undefined);
      return {
        ...prev,
        greetings: {
          ...cur,
          [field]: value,
        },
      };
    });
  };

  const updateMagicQuoteField = <K extends keyof MagicQuoteSettings>(
    field: K,
    value: MagicQuoteSettings[K]
  ) => {
    setSettings((prev) => {
      if (!prev) return prev;
      const cur = prev.magicQuote ?? normalizeMagicQuoteSettings(undefined);
      return {
        ...prev,
        magicQuote: {
          ...cur,
          [field]: value,
        },
      };
    });
  };

  const updatePaperPlaneField = <K extends keyof PaperPlaneSettings>(
    field: K,
    value: PaperPlaneSettings[K]
  ) => {
    setSettings((prev) => {
      if (!prev) return prev;
      const cur = prev.paperPlane ?? normalizePaperPlaneSettings(undefined);
      return {
        ...prev,
        paperPlane: {
          ...cur,
          [field]: value,
        },
      };
    });
  };

  const updateThemePalette = (nextPalette: ThemePaletteId) => {
    document.documentElement.dataset.palette = nextPalette;
    setSettings((prev) =>
      prev ? { ...prev, themePalette: nextPalette } : prev
    );
  };

  const updateMascotField = <K extends keyof MascotSettings>(
    field: K,
    value: MascotSettings[K]
  ) => {
    setSettings((prev) => {
      if (!prev) return prev;
      const cur = prev.mascot ?? normalizeMascotSettings(undefined);
      return {
        ...prev,
        mascot: {
          ...cur,
          [field]: value,
        },
      };
    });
  };

  const updateBackgroundScene = (
    idx: number,
    field: keyof BackgroundScene,
    value: string
  ) => {
    setSettings((prev) => {
      if (!prev) return prev;
      const list = prev.backgrounds || [];
      return {
        ...prev,
        backgrounds: list.map((bg, i) =>
          i === idx ? { ...bg, [field]: value } : bg
        ),
      };
    });
  };

  const moveBackgroundScene = (idx: number, delta: -1 | 1) => {
    setSettings((prev) => {
      if (!prev) return prev;
      const list = [...(prev.backgrounds || [])];
      const nextIdx = idx + delta;
      if (nextIdx < 0 || nextIdx >= list.length) return prev;
      [list[idx], list[nextIdx]] = [list[nextIdx], list[idx]];
      return { ...prev, backgrounds: list };
    });
  };

  const removeBackgroundScene = (idx: number) => {
    setSettings((prev) => {
      if (!prev) return prev;
      const list = prev.backgrounds || [];
      if (list.length <= 1) {
        showToast("err", "至少需要保留 1 张主页背景壁纸哦");
        return prev;
      }
      return {
        ...prev,
        backgrounds: list.filter((_, i) => i !== idx),
      };
    });
  };

  const appendBackgroundScenes = (
    entries: Array<{ url: string; title?: string; subtitle?: string }>
  ) => {
    if (entries.length === 0) return;
    setSettings((prev) => {
      if (!prev) return prev;
      const existing = prev.backgrounds || [];
      const additions: BackgroundScene[] = entries.map((item, i) => ({
        id: `bg-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
        title:
          item.title?.trim() || `雪境画布 #${existing.length + i + 1}`,
        subtitle: item.subtitle?.trim() || "Crystal Backdrop",
        url: item.url.trim(),
        focalPoint: "50% 28%",
      }));
      return {
        ...prev,
        backgrounds: [...existing, ...additions],
      };
    });
  };

  const updateGameUid = (
    idx: number,
    field: keyof GameUidEntry,
    value: string
  ) => {
    setSettings((prev) => {
      if (!prev) return prev;
      const nextUids = prev.gameUids.map((g, i) =>
        i === idx ? { ...g, [field]: value } : g
      );
      return { ...prev, gameUids: nextUids };
    });
  };

  // ---------- Unified Delete Handler ----------
  const handleDelete = async (
    kind: "post" | "moment" | "acg" | "friend" | "bgm" | "gallery" | "comment",
    id: string,
    label: string,
    momentId?: string
  ) => {
    if (!window.confirm(`确定要永久删除「${label}」吗？此操作无法撤销。`)) {
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/manage", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind, id, ...(momentId ? { momentId } : {}) }),
      });
      const data = (await res.json()) as {
        momentComments?: MomentCommentsMap;
        message?: string;
        error?: string;
      };
      if (!res.ok) {
        showToast("err", data.error || "删除失败");
        return;
      }
      if (data.momentComments) setCommentsMap(data.momentComments);
      if (kind === "bgm") {
        window.dispatchEvent(new Event("yukilog:bgm-reload"));
      }
      showToast("ok", data.message || `已删除「${label}」`);
      await loadInventory();
    } finally {
      setSaving(false);
    }
  };

  // ---------- Unified Multi-Select & Batch Actions ----------
  const isItemSelected = (scope: BatchScope, id: string) =>
    selectedMap[scope].includes(id);

  const toggleItemSelect = (scope: BatchScope, id: string) => {
    setSelectedMap((prev) => {
      const cur = prev[scope];
      const next = cur.includes(id)
        ? cur.filter((x) => x !== id)
        : [...cur, id];
      return { ...prev, [scope]: next };
    });
  };

  const toggleSelectAll = (scope: BatchScope, allIds: string[]) => {
    setSelectedMap((prev) => {
      const cur = prev[scope];
      const allSelected =
        allIds.length > 0 && allIds.every((id) => cur.includes(id));
      return { ...prev, [scope]: allSelected ? [] : [...allIds] };
    });
  };

  const invertSelection = (scope: BatchScope, allIds: string[]) => {
    setSelectedMap((prev) => {
      const curSet = new Set(prev[scope]);
      return {
        ...prev,
        [scope]: allIds.filter((id) => !curSet.has(id)),
      };
    });
  };

  const clearSelection = (scope: BatchScope) => {
    setSelectedMap((prev) => ({ ...prev, [scope]: [] }));
  };

  const handleBatchDelete = async (
    scope: Exclude<BatchScope, "comment">,
    label: string,
    targetIds?: string[]
  ) => {
    const ids = targetIds ?? selectedMap[scope];
    if (ids.length === 0) return;
    if (
      !window.confirm(
        `确定要永久删除已选中的 ${ids.length} 条${label}吗？此操作无法撤销。`
      )
    ) {
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/manage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "batch_delete", kind: scope, ids }),
      });
      const data = (await res.json()) as {
        message?: string;
        error?: string;
      };
      if (!res.ok) {
        showToast("err", data.error || "批量删除失败");
        return;
      }
      clearSelection(scope);
      if (scope === "bgm") {
        window.dispatchEvent(new Event("yukilog:bgm-reload"));
      }
      showToast("ok", data.message || `已批量删除 ${ids.length} 条${label}`);
      await loadInventory();
    } finally {
      setSaving(false);
    }
  };

  const handleBatchGalleryAlbum = async (
    album: GalleryAlbum,
    targetIds?: string[]
  ) => {
    const ids = targetIds ?? selectedMap.gallery;
    if (ids.length === 0) return;
    setSaving(true);
    try {
      const res = await fetch("/api/manage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "batch_gallery_album", ids, album }),
      });
      const data = (await res.json()) as {
        message?: string;
        error?: string;
      };
      if (!res.ok) {
        showToast("err", data.error || "批量分类失败");
        return;
      }
      clearSelection("gallery");
      showToast("ok", data.message || `已将 ${ids.length} 张作品移至「${album}」`, "/gallery");
      await loadInventory();
    } finally {
      setSaving(false);
    }
  };

  const handleBatchComments = async (
    op: "approved" | "pending" | "delete",
    targetKeys?: string[]
  ) => {
    const keys = targetKeys ?? selectedMap.comment;
    if (keys.length === 0) return;
    if (
      op === "delete" &&
      !window.confirm(
        `确定要永久删除已选中的 ${keys.length} 条评论/留言吗？此操作无法撤销。`
      )
    ) {
      return;
    }
    const items = keys
      .map((key) => {
        const sep = key.indexOf("::");
        if (sep < 0) return null;
        return { momentId: key.slice(0, sep), id: key.slice(sep + 2) };
      })
      .filter((x): x is { momentId: string; id: string } => Boolean(x));
    if (items.length === 0) return;

    setSaving(true);
    try {
      const res = await fetch("/api/manage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "batch_comments", op, items }),
      });
      const data = (await res.json()) as {
        momentComments?: MomentCommentsMap;
        message?: string;
        error?: string;
      };
      if (!res.ok) {
        showToast("err", data.error || "批量处理评论失败");
        return;
      }
      if (data.momentComments) setCommentsMap(data.momentComments);
      clearSelection("comment");
      showToast("ok", data.message || "批量操作已完成！");
    } finally {
      setSaving(false);
    }
  };

  const renderBatchToolbar = (
    scope: BatchScope,
    allIds: string[],
    label: string,
    extraActions?: React.ReactNode
  ) => {
    if (allIds.length === 0) return null;
    const activeIds = selectedMap[scope].filter((id) => allIds.includes(id));
    const count = activeIds.length;
    const allSelected = count > 0 && count === allIds.length;

    return (
      <div
        data-testid={`batch-toolbar-${scope}`}
        className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-sky-300/35 bg-white/55 px-3 py-2 text-xs dark:border-sky-300/18 dark:bg-slate-900/50"
      >
        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex cursor-pointer items-center gap-1.5 font-bold text-[var(--fg-primary)]">
            <input
              type="checkbox"
              data-testid={`batch-select-all-${scope}`}
              checked={allSelected}
              onChange={() => toggleSelectAll(scope, allIds)}
              className="h-3.5 w-3.5 cursor-pointer rounded accent-sky-500"
            />
            <span>全选</span>
          </label>
          <button
            type="button"
            onClick={() => invertSelection(scope, allIds)}
            className="rounded-lg border border-sky-300/35 bg-white/60 px-2 py-0.5 text-[11px] font-semibold text-[var(--fg-secondary)] transition hover:border-sky-400 hover:text-[var(--fg-primary)] dark:bg-slate-900/55"
          >
            反选
          </button>
          <span className="font-mono text-[11px] text-[var(--fg-muted)]">
            已选 <strong className="text-sky-600 dark:text-sky-300">{count}</strong> / {allIds.length}
          </span>
        </div>

        {count > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            {extraActions}
            {scope !== "comment" && (
              <button
                type="button"
                disabled={saving}
                data-testid={`batch-delete-${scope}`}
                onClick={() => void handleBatchDelete(scope, label, activeIds)}
                className="inline-flex items-center gap-1 rounded-xl bg-rose-500/15 px-2.5 py-1 text-[11px] font-bold text-rose-600 transition hover:bg-rose-500/25 disabled:opacity-50 dark:text-rose-300"
              >
                <Trash2 className="h-3 w-3" />
                <span>批量删除 ({count})</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => clearSelection(scope)}
              className="rounded-lg px-1.5 py-1 text-[11px] font-medium text-[var(--fg-muted)] hover:text-[var(--fg-primary)]"
            >
              取消
            </button>
          </div>
        )}
      </div>
    );
  };

  // ---------- Storage Badge ----------
  const storageMeta =
    storageProvider === "netlify-blobs"
      ? {
          label: "Netlify Blobs 云端持久化",
          dot: "bg-emerald-400",
          cls: "border-emerald-400/45 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300",
        }
      : storageProvider === "github"
        ? {
            label: "GitHub API 仓库托管",
            dot: "bg-sky-400",
            cls: "border-sky-400/45 bg-sky-500/12 text-sky-700 dark:text-sky-300",
          }
        : {
            label: "本地文件系统模式",
            dot: "bg-amber-400",
            cls: "border-amber-400/45 bg-amber-500/12 text-amber-700 dark:text-amber-300",
          };

  const TABS: {
    key: TabKey;
    label: string;
    icon: typeof LayoutDashboard;
    count?: number;
  }[] = [
    { key: "overview", label: "概览", icon: LayoutDashboard },
    { key: "posts", label: "文章和项目", icon: BookOpen, count: posts.length },
    { key: "moments", label: "碎碎念", icon: Sparkles, count: moments.length },
    {
      key: "comments",
      label: "评论审核",
      icon: MessageCircle,
      count: totalCommentsCount,
    },
    {
      key: "gallery",
      label: "雪境相册",
      icon: Camera,
      count: galleryList.length,
    },
    { key: "acg", label: "二次元清单", icon: Tv, count: acgList.length },
    {
      key: "community",
      label: "友链 & 歌单",
      icon: Music2,
      count: friends.length + bgmList.length,
    },
    {
      key: "settings",
      label: "外观 & 配置",
      icon: Settings,
      count: settings?.backgrounds?.length,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Admin Header Banner */}
      <header className="ice-glass-strong relative overflow-hidden rounded-[2rem] border border-white/60 p-6 sm:p-7 dark:border-sky-300/25">
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-sky-400 via-cyan-300 to-pink-300"
        />

        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="ice-pill inline-flex items-center gap-1.5 rounded-full px-3 py-0.5 text-[11px] font-bold text-sky-700 dark:text-sky-200">
                <Database className="h-3.5 w-3.5 text-sky-500" />
                <span>BACKEND ADMIN CONSOLE</span>
              </span>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-0.5 text-[11px] font-bold ${storageMeta.cls}`}
              >
                <span className={`h-2 w-2 rounded-full ${storageMeta.dot}`} />
                <Cloud className="h-3 w-3" />
                {storageMeta.label}
              </span>
            </div>
            <h1 className="mt-2.5 text-2xl font-extrabold tracking-tight text-[var(--fg-primary)] sm:text-3xl">
              Maki Cat 后端管理后台
            </h1>
            <p className="mt-1 text-xs text-[var(--fg-secondary)] sm:text-sm">
              服务端 HttpOnly 会话鉴权 · 所有增删改查均通过后端 API 写入持久化存储，前台访客完全不可见。
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleExportBackup()}
              disabled={exportingBackup}
              title="将文章、碎碎念、评论、相册、ACG、友链、歌单与到访日历一键打包导出为 JSON"
              className="ice-glass-subtle inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-[var(--fg-primary)] transition hover:border-emerald-400 disabled:opacity-55"
            >
              {exportingBackup ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-500" />
              ) : (
                <Download className="h-3.5 w-3.5 text-emerald-500" />
              )}
              {exportingBackup ? "打包中..." : "一键备份"}
            </button>
            <button
              type="button"
              onClick={() => void loadInventory()}
              disabled={loading}
              className="ice-glass-subtle inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-[var(--fg-primary)] transition hover:border-sky-400"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 text-sky-500 ${loading ? "animate-spin" : ""}`}
              />
              同步数据
            </button>
            <Link
              href="/"
              className="ice-glass-subtle inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-[var(--fg-primary)] transition hover:border-sky-400"
            >
              <ExternalLink className="h-3.5 w-3.5 text-cyan-500" />
              预览前台
            </Link>
            <button
              type="button"
              onClick={() => void handleLogout()}
              disabled={loggingOut}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-300/50 bg-rose-500/12 px-3.5 py-2 text-xs font-bold text-rose-600 transition hover:bg-rose-500/20 dark:text-rose-300"
            >
              <LogOut className="h-3.5 w-3.5" />
              {loggingOut ? "退出中..." : "退出后台"}
            </button>
          </div>
        </div>

        {/* 7-Module Navigation Tabs */}
        <div className="mt-5 flex flex-wrap gap-2 border-t border-sky-300/25 pt-4">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                  active
                    ? "ice-btn-primary shadow-md"
                    : "border border-sky-300/35 bg-white/45 text-[var(--fg-secondary)] hover:border-sky-400/60 hover:text-[var(--fg-primary)] dark:bg-slate-900/40"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
                {tab.key === "comments" && pendingCommentsCount > 0 ? (
                  <span className="rounded-full bg-amber-400/90 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-950 shadow-sm">
                    待审 {pendingCommentsCount}
                  </span>
                ) : tab.key === "community" && friendApplications.length > 0 ? (
                  <span className="rounded-full bg-amber-400/90 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-950 shadow-sm">
                    待审 {friendApplications.length}
                  </span>
                ) : (
                  typeof tab.count === "number" && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] ${
                        active
                          ? "bg-white/25 text-white"
                          : "bg-sky-500/12 text-sky-700 dark:text-sky-300"
                      }`}
                    >
                      {tab.count}
                    </span>
                  )
                )}
              </button>
            );
          })}
        </div>
      </header>

      {/* Live Upload Progress Banner */}
      {uploading && uploadProgress && (
        <div className="flex items-center gap-2.5 rounded-2xl border border-sky-400/50 bg-sky-500/12 px-4 py-3 text-xs font-semibold text-sky-700 shadow-sm dark:text-sky-200">
          <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
          <span>{uploadProgress}</span>
        </div>
      )}

      {/* Global Toast Notification */}
      {toast && (
        <div
          className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-xs font-semibold shadow-sm ${
            toast.type === "ok"
              ? "border-emerald-400/50 bg-emerald-500/12 text-emerald-700 dark:text-emerald-200"
              : "border-rose-400/50 bg-rose-500/12 text-rose-700 dark:text-rose-200"
          }`}
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{toast.text}</span>
          </div>
          <div className="flex items-center gap-3">
            {toast.href && (
              <Link
                href={toast.href}
                className="underline underline-offset-2 hover:opacity-80"
              >
                去前台查看 →
              </Link>
            )}
            <button
              type="button"
              onClick={() => setToast(null)}
              aria-label="关闭提示"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Initial Loading State */}
      {loading && posts.length === 0 && moments.length === 0 ? (
        <div className="ice-glass flex flex-col items-center justify-center rounded-[2rem] py-20 text-center">
          <Loader2 className="h-7 w-7 animate-spin text-sky-500" />
          <p className="mt-3 text-sm font-medium text-[var(--fg-secondary)]">
            正在从后端加载全站数据...
          </p>
        </div>
      ) : null}

      {/* ===================== TAB 1: OVERVIEW ===================== */}
      {activeTab === "overview" && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4 lg:grid-cols-7">
            {[
              {
                label: "文章和项目",
                value: posts.length,
                tab: "posts" as TabKey,
                icon: BookOpen,
                color: "text-sky-500",
              },
              {
                label: "生活碎碎念",
                value: moments.length,
                tab: "moments" as TabKey,
                icon: Sparkles,
                color: "text-cyan-500",
              },
              {
                label: "碎碎念评论",
                value: totalCommentsCount,
                tab: "comments" as TabKey,
                icon: MessageCircle,
                color: "text-pink-500",
              },
              {
                label: "二次元收藏",
                value: acgList.length,
                tab: "acg" as TabKey,
                icon: Tv,
                color: "text-indigo-500",
              },
              {
                label: "友链伙伴",
                value: friends.length,
                tab: "community" as TabKey,
                icon: HeartHandshake,
                color: "text-rose-500",
              },
              {
                label: "雪境相册",
                value: galleryList.length,
                tab: "gallery" as TabKey,
                icon: Camera,
                color: "text-sky-500",
              },
              {
                label: "BGM 歌单",
                value: bgmList.length,
                tab: "community" as TabKey,
                icon: Music2,
                color: "text-violet-500",
              },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <button
                  key={card.label}
                  type="button"
                  onClick={() => setActiveTab(card.tab)}
                  className="ice-glass-interactive rounded-3xl p-5 text-left"
                >
                  <Icon className={`h-5 w-5 ${card.color}`} />
                  <div className="mt-3 font-mono text-2xl font-extrabold text-[var(--fg-primary)]">
                    {card.value}
                  </div>
                  <div className="mt-0.5 text-xs font-medium text-[var(--fg-muted)]">
                    {card.label}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Quick Actions */}
            <div className="ice-glass rounded-[2rem] p-6">
              <h2 className="text-base font-extrabold text-[var(--fg-primary)]">
                ⚡ 快捷管理入口
              </h2>
              <div className="mt-4 grid grid-cols-2 gap-3">
                {[
                  {
                    title: "写新文章",
                    desc: "支持 3+ 封面缓慢轮播",
                    onClick: () => {
                      resetPostForm();
                      setActiveTab("posts");
                    },
                  },
                  {
                    title: "发一条碎碎念",
                    desc: "图/GIF/视频拖拽上传",
                    onClick: () => {
                      resetMomentForm();
                      setActiveTab("moments");
                    },
                  },
                  {
                    title: "审核 & 回复评论",
                    desc: `共 ${totalCommentsCount} 条互动留言`,
                    onClick: () => setActiveTab("comments"),
                  },
                  {
                    title: "更换主页背景壁纸",
                    desc: `已配 ${settings?.backgrounds?.length || 0} 张 · 时钟旁棱镜切换`,
                    onClick: () => setActiveTab("settings"),
                  },
                ].map((act) => (
                  <button
                    key={act.title}
                    type="button"
                    onClick={act.onClick}
                    className="rounded-2xl border border-sky-300/35 bg-white/45 p-4 text-left transition hover:border-sky-400 hover:bg-sky-500/10 dark:bg-slate-900/40"
                  >
                    <div className="text-sm font-bold text-[var(--fg-primary)]">
                      {act.title}
                    </div>
                    <div className="mt-1 text-xs text-[var(--fg-muted)]">
                      {act.desc}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Latest Comments Preview */}
            <div className="ice-glass rounded-[2rem] p-6">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-extrabold text-[var(--fg-primary)]">
                  💬 最新碎碎念留言
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveTab("comments")}
                  className="text-xs font-semibold text-sky-600 hover:underline dark:text-sky-300"
                >
                  全部审核 →
                </button>
              </div>
              <div className="mt-4 space-y-2.5">
                {flatComments.length === 0 ? (
                  <p className="py-6 text-center text-xs text-[var(--fg-muted)]">
                    暂无碎碎念留言
                  </p>
                ) : (
                  flatComments.slice(0, 4).map(({ comment, momentSnippet }) => (
                    <div
                      key={comment.id}
                      className="rounded-2xl border border-sky-300/25 bg-white/45 px-3.5 py-2.5 dark:bg-slate-900/40"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-[var(--fg-primary)]">
                          {comment.author}
                          {comment.isAuthor && (
                            <span className="ml-1.5 rounded-full bg-amber-400/20 px-1.5 py-0.5 text-[10px] text-amber-700 dark:text-amber-300">
                              站长
                            </span>
                          )}
                        </span>
                        <span className="font-mono text-[10px] text-[var(--fg-muted)]">
                          {comment.createdAt}
                        </span>
                      </div>
                      <p className="mt-1 line-clamp-1 text-xs text-[var(--fg-secondary)]">
                        {comment.content}
                      </p>
                      <p className="mt-1 truncate text-[10px] text-[var(--fg-muted)]">
                        动态：{momentSnippet}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Visitor Telemetry Overview & Reset Panel (Zero-IP Daily Calendar Model) */}
          {(() => {
            const currentMonthPrefix = (visitorSummary?.todayKey || "").slice(0, 7);
            const allDailyEntries = Object.entries(visitorSummary?.dailyCounts || {})
              .filter(([, count]) => count > 0)
              .sort(([a], [b]) => b.localeCompare(a));
            const monthTotal = currentMonthPrefix
              ? allDailyEntries
                  .filter(([date]) => date.startsWith(currentMonthPrefix))
                  .reduce((sum, [, count]) => sum + count, 0)
              : 0;
            const hasVisitorData =
              Boolean(visitorSummary?.totalVisits) || allDailyEntries.length > 0;

            return (
              <section className="ice-glass rounded-[2rem] p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h2 className="inline-flex items-center gap-2 text-base font-extrabold text-[var(--fg-primary)]">
                        <CalendarDays className="h-4 w-4 text-sky-500" />
                        雪境到访日历统计 · VISITOR TELEMETRY
                      </h2>
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                        <span className="relative flex h-2 w-2">
                          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-70" />
                          <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                        </span>
                        {visitorSummary?.onlineNow ?? 0} 人在线
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[var(--fg-muted)]">
                      零 IP / 零设备追踪，仅统计累计到访、当前在线与每日日历人数，支持一键清空重置
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href="/#scene-visitors"
                      target="_blank"
                      className="inline-flex items-center gap-1.5 rounded-xl border border-sky-300/40 bg-white/50 px-3 py-1.5 text-xs font-semibold text-[var(--fg-secondary)] transition hover:border-sky-400 hover:text-[var(--fg-primary)] dark:bg-slate-900/45"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      主页日历板
                    </Link>
                    <button
                      type="button"
                      disabled={visitorBusy}
                      onClick={() => void handleRefreshVisitors()}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-sky-300/40 bg-white/50 px-3 py-1.5 text-xs font-semibold text-[var(--fg-secondary)] transition hover:border-sky-400 hover:text-[var(--fg-primary)] disabled:opacity-50 dark:bg-slate-900/45"
                    >
                      <RefreshCw
                        className={`h-3.5 w-3.5 ${visitorBusy ? "animate-spin" : ""}`}
                      />
                      刷新
                    </button>
                    <button
                      type="button"
                      disabled={visitorBusy || !hasVisitorData}
                      onClick={() => void handleResetVisitors()}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-rose-400/45 bg-rose-500/12 px-3.5 py-1.5 text-xs font-bold text-rose-600 transition hover:bg-rose-500/20 disabled:cursor-not-allowed disabled:opacity-45 dark:text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      清空测试访客记录
                    </button>
                  </div>
                </div>

                <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-12">
                  {/* Left: 4 Metrics + 14-day Trend */}
                  <div className="flex flex-col justify-between gap-4 lg:col-span-5">
                    <div className="grid grid-cols-2 gap-3">
                      {[
                        {
                          label: "累计到访",
                          value: visitorSummary?.totalVisits ?? 0,
                          icon: Footprints,
                          accent: "text-sky-500",
                        },
                        {
                          label: "今日到访",
                          value: visitorSummary?.todayVisits ?? 0,
                          icon: Sparkles,
                          accent: "text-indigo-500",
                        },
                        {
                          label: "当前在线",
                          value: visitorSummary?.onlineNow ?? 0,
                          icon: Radio,
                          accent: "text-emerald-500",
                        },
                        {
                          label: "本月到访",
                          value: monthTotal,
                          icon: CalendarDays,
                          accent: "text-cyan-500",
                        },
                      ].map((item) => {
                        const Icon = item.icon;
                        return (
                          <div
                            key={item.label}
                            className="rounded-2xl border border-sky-300/30 bg-white/45 px-4 py-3.5 dark:bg-slate-900/40"
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-[11px] font-medium text-[var(--fg-muted)]">
                                {item.label}
                              </span>
                              <Icon className={`h-3.5 w-3.5 ${item.accent}`} />
                            </div>
                            <div className="mt-1.5 font-mono text-2xl font-extrabold tabular-nums text-[var(--fg-primary)]">
                              {item.value.toLocaleString()}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* 14-Day Activity Pulse */}
                    <div className="rounded-2xl border border-sky-300/30 bg-white/40 p-4 dark:bg-slate-900/35">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-semibold text-[var(--fg-secondary)]">
                          近 14 日到访趋势
                        </span>
                        <span className="font-mono text-[10px] text-[var(--fg-muted)]">
                          峰值{" "}
                          {Math.max(
                            0,
                            ...(visitorSummary?.dailySeries || []).map((d) => d.count)
                          )}{" "}
                          人/日
                        </span>
                      </div>
                      <div className="mt-3 flex h-16 items-end gap-1.5">
                        {(visitorSummary?.dailySeries || []).map((pt, idx) => {
                          const maxVal = Math.max(
                            1,
                            ...(visitorSummary?.dailySeries || []).map((d) => d.count)
                          );
                          const pct =
                            pt.count > 0
                              ? Math.max(16, Math.round((pt.count / maxVal) * 100))
                              : 8;
                          const isToday =
                            idx === (visitorSummary?.dailySeries.length ?? 0) - 1;
                          return (
                            <div
                              key={pt.date}
                              title={`${pt.date}：${pt.count} 人到访`}
                              className="group flex h-full flex-1 flex-col items-center justify-end"
                            >
                              <div
                                style={{ height: `${pct}%` }}
                                className={`w-full rounded-t-md transition-all ${
                                  pt.count > 0
                                    ? isToday
                                      ? "bg-gradient-to-t from-sky-500 to-cyan-300 shadow-[0_0_10px_rgba(56,189,248,0.4)]"
                                      : "bg-sky-400/70 group-hover:bg-sky-500"
                                    : "bg-sky-200/35 dark:bg-slate-700/45"
                                }`}
                              />
                            </div>
                          );
                        })}
                      </div>
                      <div className="mt-1.5 flex items-center justify-between font-mono text-[10px] text-[var(--fg-muted)]">
                        <span>
                          {visitorSummary?.dailySeries?.[0]?.date.slice(5) || "--"}
                        </span>
                        <span>今日</span>
                      </div>
                    </div>
                  </div>

                  {/* Right: Daily Visitor Ledger (Zero IP, Date -> Count Only) */}
                  <div className="rounded-2xl border border-sky-300/30 bg-white/40 p-4 dark:bg-slate-900/35 lg:col-span-7">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[var(--fg-primary)]">
                        每日到访人数明细（最近 30 个有访客的日期）
                      </span>
                      <span className="font-mono text-[11px] text-[var(--fg-muted)]">
                        共 {allDailyEntries.length} 天有记录
                      </span>
                    </div>

                    {allDailyEntries.length === 0 ? (
                      <div className="flex h-52 flex-col items-center justify-center text-center text-xs text-[var(--fg-muted)]">
                        <CalendarDays className="mb-2 h-6 w-6 opacity-40" />
                        <p>暂无每日到访记录</p>
                        <p className="mt-1 text-[11px] opacity-80">
                          访客浏览站点后，将在日历中自动累计当天到访人数
                        </p>
                      </div>
                    ) : (
                      <div className="mt-3 grid max-h-64 grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-3">
                        {allDailyEntries.slice(0, 30).map(([date, count]) => {
                          const isToday = date === visitorSummary?.todayKey;
                          return (
                            <div
                              key={date}
                              className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs ${
                                isToday
                                  ? "border-sky-400/55 bg-sky-500/10 dark:border-cyan-300/40 dark:bg-cyan-500/12"
                                  : "border-sky-300/25 bg-white/60 dark:bg-slate-950/45"
                              }`}
                            >
                              <span className="font-mono text-[11px] font-semibold text-[var(--fg-secondary)]">
                                {date}
                              </span>
                              <span className="font-mono text-xs font-bold tabular-nums text-sky-600 dark:text-cyan-300">
                                {count} 人
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </section>
            );
          })()}
        </div>
      )}

      {/* ===================== TAB 2: POSTS ===================== */}
      {activeTab === "posts" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Post Composer */}
          <form
            onSubmit={(e) => void handleSavePost(e)}
            className="ice-glass space-y-4 rounded-[2rem] p-6 lg:col-span-8"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-extrabold text-[var(--fg-primary)]">
                {editingPostSlug ? `编辑文章 / 项目：${editingPostSlug}` : "发布新文章 / 项目"}
              </h2>
              <div className="flex items-center gap-2">
                {editingPostSlug && (
                  <button
                    type="button"
                    onClick={resetPostForm}
                    className="rounded-xl border border-sky-300/45 px-3 py-1.5 text-xs font-semibold text-[var(--fg-secondary)] hover:text-[var(--fg-primary)]"
                  >
                    切回新建
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setPostPreview((v) => !v)}
                  className="inline-flex items-center gap-1 rounded-xl border border-sky-300/45 bg-white/50 px-3 py-1.5 text-xs font-semibold text-sky-700 dark:bg-slate-900/40 dark:text-sky-200"
                >
                  <Eye className="h-3.5 w-3.5" />
                  {postPreview ? "返回编辑" : "预览正文"}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className={LABEL_CLASS}>标题 *</label>
                <input
                  required
                  value={postTitle}
                  onChange={(e) => setPostTitle(e.target.value)}
                  placeholder="例：初雪夜的 Next.js 全栈重构手记 / 开源项目架构"
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>URL Slug（英文/数字/连字符）*</label>
                <input
                  required
                  value={postSlug}
                  onChange={(e) => setPostSlug(e.target.value)}
                  placeholder="例：winter-fullstack-notes"
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>发布日期</label>
                <input
                  type="date"
                  value={postDate}
                  onChange={(e) => setPostDate(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>分类（文章 / 项目）</label>
                <input
                  value={postCategory}
                  onChange={(e) => setPostCategory(e.target.value)}
                  placeholder="开源项目 / 架构与设计 / 前端工程 / 生活随笔"
                  className={INPUT_CLASS}
                />
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {["开源项目", "架构与设计", "前端工程", "生活随笔"].map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setPostCategory(cat)}
                      className={`rounded-lg border px-2 py-0.5 text-[10px] font-semibold transition ${
                        postCategory === cat
                          ? "border-sky-400 bg-sky-500/18 text-sky-700 dark:text-sky-200"
                          : "border-sky-300/35 bg-white/50 text-[var(--fg-muted)] hover:border-sky-400/60 dark:bg-slate-900/40"
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className={LABEL_CLASS}>标签（逗号分隔）</label>
                <input
                  value={postTags}
                  onChange={(e) => setPostTags(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>心情徽章</label>
                <input
                  value={postMood}
                  onChange={(e) => setPostMood(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div>
              <label className={LABEL_CLASS}>文章摘要</label>
              <input
                value={postSummary}
                onChange={(e) => setPostSummary(e.target.value)}
                placeholder="一句话概括这篇文章的故事..."
                className={INPUT_CLASS}
              />
            </div>

            {/* Multi-Cover 3+ Carousel Manager */}
            <div className="rounded-2xl border border-sky-300/35 bg-white/40 p-4 dark:bg-slate-950/30">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-extrabold text-[var(--fg-primary)]">
                    🖼️ 封面插画画廊（支持 3 张以上 · 5 秒缓慢浮现轮播）
                  </span>
                  <p className="text-[11px] text-[var(--fg-muted)]">
                    1 张时静默展示；2 张及以上自动启用 5 秒雪霜缓慢显现轮播。
                  </p>
                </div>
                <label className="ice-btn-primary inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold">
                  <ImagePlus className="h-3.5 w-3.5" />
                  <span>{uploading ? "上传中..." : "上传封面插画"}</span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    disabled={uploading}
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files) {
                        void uploadBatchFiles(e.target.files, (urls) =>
                          setPostCovers((prev) => [...prev, ...urls])
                        );
                        e.target.value = "";
                      }
                    }}
                  />
                </label>
              </div>

              <div className="mt-3 flex gap-2">
                <input
                  value={postCoverUrlInput}
                  onChange={(e) => setPostCoverUrlInput(e.target.value)}
                  placeholder="或粘贴图片链接（/uploads/... 或 https://...）"
                  className={INPUT_CLASS}
                />
                <button
                  type="button"
                  onClick={() => {
                    const u = postCoverUrlInput.trim();
                    if (!u) return;
                    setPostCovers((prev) => [...prev, u]);
                    setPostCoverUrlInput("");
                  }}
                  className="shrink-0 rounded-xl border border-sky-400/50 bg-sky-500/15 px-3.5 py-2 text-xs font-bold text-sky-700 hover:bg-sky-500/25 dark:text-sky-200"
                >
                  + 添加
                </button>
              </div>

              {postCovers.length > 0 && (
                <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {postCovers.map((url, idx) => (
                    <div
                      key={`${url}-${idx}`}
                      className="flex items-center gap-2.5 rounded-xl border border-sky-300/35 bg-white/65 p-2 dark:bg-slate-900/55"
                    >
                      <img
                        src={getOptimizedImageUrl(url, 320, 78)}
                        alt={`封面 ${idx + 1}`}
                        loading="lazy"
                        decoding="async"
                        data-zoom-src={url}
                        className="h-12 w-16 shrink-0 rounded-lg object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="text-[11px] font-bold text-sky-600 dark:text-sky-300">
                          {idx === 0 ? "★ 主封面" : `插画 #${idx + 1}`}
                        </div>
                        <div className="truncate font-mono text-[10px] text-[var(--fg-muted)]">
                          {url}
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() =>
                            setPostCovers((prev) => {
                              const copy = [...prev];
                              [copy[idx - 1], copy[idx]] = [
                                copy[idx],
                                copy[idx - 1],
                              ];
                              return copy;
                            })
                          }
                          className="rounded p-1 text-[var(--fg-muted)] hover:bg-sky-500/15 disabled:opacity-30"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === postCovers.length - 1}
                          onClick={() =>
                            setPostCovers((prev) => {
                              const copy = [...prev];
                              [copy[idx + 1], copy[idx]] = [
                                copy[idx],
                                copy[idx + 1],
                              ];
                              return copy;
                            })
                          }
                          className="rounded p-1 text-[var(--fg-muted)] hover:bg-sky-500/15 disabled:opacity-30"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setPostCovers((prev) =>
                              prev.filter((_, i) => i !== idx)
                            )
                          }
                          className="rounded p-1 text-rose-500 hover:bg-rose-500/15"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Body MDX Editor */}
            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="text-xs font-bold text-[var(--fg-secondary)]">
                  文章正文（Markdown / MDX）*
                </label>
                <label className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-sky-600 hover:underline dark:text-sky-300">
                  <Upload className="h-3 w-3" />
                  <span>插入图片/视频到正文</span>
                  <input
                    type="file"
                    accept="image/*,video/*"
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files) {
                        void uploadBatchFiles(e.target.files, (urls) => {
                          const snippets = urls
                            .map((u) =>
                              isVideoUrl(u)
                                ? `\n<video src="${u}" controls className="rounded-2xl w-full" />\n`
                                : `\n![插图](${u})\n`
                            )
                            .join("");
                          setPostBody((prev) => `${prev}${snippets}`);
                        });
                        e.target.value = "";
                      }
                    }}
                  />
                </label>
              </div>
              {postPreview ? (
                <div className="min-h-[260px] whitespace-pre-wrap rounded-2xl border border-sky-300/40 bg-white/60 p-4 text-sm leading-relaxed text-[var(--fg-primary)] dark:bg-slate-900/55">
                  {postBody}
                </div>
              ) : (
                <textarea
                  required
                  rows={12}
                  value={postBody}
                  onChange={(e) => setPostBody(e.target.value)}
                  className={`${INPUT_CLASS} font-mono text-xs leading-relaxed`}
                />
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[var(--fg-primary)]">
                <input
                  type="checkbox"
                  checked={postFeatured}
                  onChange={(e) => setPostFeatured(e.target.checked)}
                  className="h-4 w-4 rounded accent-sky-500"
                />
                设为首页「雪境精选」置顶文章
              </label>

              <button
                type="submit"
                disabled={saving}
                className="ice-btn-primary inline-flex items-center gap-2 rounded-2xl px-6 py-2.5 text-sm font-bold disabled:opacity-50"
              >
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                {editingPostSlug ? "保存文章修改" : "发布文章上线"}
              </button>
            </div>
          </form>

          {/* Existing Posts Inventory */}
          <div className="ice-glass rounded-[2rem] p-5 lg:col-span-4">
            <h3 className="text-sm font-extrabold text-[var(--fg-primary)]">
              📚 已发布文章 ({posts.length})
            </h3>
            {renderBatchToolbar(
              "post",
              posts.map((p) => p.slug),
              "文章"
            )}
            <div className="mt-3 space-y-2.5">
              {posts.map((post) => {
                const checked = isItemSelected("post", post.slug);
                return (
                <div
                  key={post.slug}
                  className={`rounded-2xl border p-3 transition ${
                    checked
                      ? "border-sky-400/80 bg-sky-50/75 ring-1 ring-sky-400/35 dark:bg-sky-950/35"
                      : "border-sky-300/30 bg-white/45 dark:bg-slate-900/40"
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <input
                      type="checkbox"
                      aria-label={`选择文章 ${post.title}`}
                      checked={checked}
                      onChange={() => toggleItemSelect("post", post.slug)}
                      className="mt-1 h-4 w-4 shrink-0 cursor-pointer rounded accent-sky-500"
                    />
                    <img
                      src={getOptimizedImageUrl(post.cover, 320, 78)}
                      alt={post.title}
                      loading="lazy"
                      decoding="async"
                      className="h-12 w-16 shrink-0 rounded-xl object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold text-[var(--fg-primary)]">
                        {post.title}
                      </p>
                      <p className="mt-0.5 text-[10px] text-[var(--fg-muted)]">
                        {post.date} · {post.category} · {post.covers.length} 张封面
                      </p>
                    </div>
                  </div>
                  <div className="mt-2.5 flex items-center justify-end gap-2">
                    <Link
                      href={`/posts/${post.slug}`}
                      className="rounded-lg px-2 py-1 text-[11px] font-medium text-[var(--fg-muted)] hover:text-sky-600"
                    >
                      查看
                    </Link>
                    <button
                      type="button"
                      onClick={() => startEditPost(post)}
                      className="inline-flex items-center gap-1 rounded-lg bg-sky-500/12 px-2.5 py-1 text-[11px] font-semibold text-sky-700 hover:bg-sky-500/20 dark:text-sky-200"
                    >
                      <Pencil className="h-3 w-3" />
                      编辑
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        void handleDelete("post", post.slug, post.title)
                      }
                      className="inline-flex items-center gap-1 rounded-lg bg-rose-500/12 px-2.5 py-1 text-[11px] font-semibold text-rose-600 hover:bg-rose-500/20 dark:text-rose-300"
                    >
                      <Trash2 className="h-3 w-3" />
                      删除
                    </button>
                  </div>
                </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ===================== TAB 3: MOMENTS ===================== */}
      {activeTab === "moments" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form
            onSubmit={(e) => void handleSaveMoment(e)}
            className="ice-glass space-y-4 rounded-[2rem] p-6 lg:col-span-7"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-[var(--fg-primary)]">
                {editingMomentId ? "✏️ 编辑碎碎念" : "✨ 发布新碎碎念"}
              </h2>
              {editingMomentId && (
                <button
                  type="button"
                  onClick={resetMomentForm}
                  className="rounded-xl border border-sky-300/45 px-3 py-1 text-xs font-semibold text-[var(--fg-secondary)]"
                >
                  取消编辑
                </button>
              )}
            </div>

            <textarea
              required
              rows={5}
              value={momentContent}
              onChange={(e) => setMomentContent(e.target.value)}
              onPaste={(e) => {
                const items = Array.from(e.clipboardData.items);
                const files: File[] = [];
                for (const item of items) {
                  if (item.kind === "file") {
                    const f = item.getAsFile();
                    if (f) files.push(f);
                  }
                }
                if (files.length > 0) {
                  e.preventDefault();
                  void uploadBatchFiles(files, (urls) =>
                    setMomentImages((prev) => [...prev, ...urls])
                  );
                }
              }}
              placeholder="记录此刻的心情、日常、抽卡出货或二次元吐槽…（可直接 Ctrl+V 粘贴图片/GIF）"
              className={INPUT_CLASS}
            />

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className={LABEL_CLASS}>心情</label>
                <input
                  value={momentMood}
                  onChange={(e) => setMomentMood(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>地点</label>
                <input
                  value={momentLocation}
                  onChange={(e) => setMomentLocation(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>天气</label>
                <input
                  value={momentWeather}
                  onChange={(e) => setMomentWeather(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>标签（逗号分隔）</label>
                <input
                  value={momentTags}
                  onChange={(e) => setMomentTags(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            {/* Drag & Drop / Multi-file Upload Box for Images, GIFs, Videos */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setMomentDragging(true);
              }}
              onDragLeave={() => setMomentDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setMomentDragging(false);
                if (e.dataTransfer.files?.length) {
                  void uploadBatchFiles(e.dataTransfer.files, (urls) =>
                    setMomentImages((prev) => [...prev, ...urls])
                  );
                }
              }}
              className={`rounded-2xl border-2 border-dashed p-4 transition ${
                momentDragging
                  ? "border-sky-400 bg-sky-500/15"
                  : "border-sky-300/45 bg-white/35 dark:bg-slate-950/30"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold text-[var(--fg-primary)]">
                  <Film className="h-4 w-4 text-sky-500" />
                  <span>图片 / GIF 动图 / 视频附件（支持多选、拖拽或 Ctrl+V）</span>
                </div>
                <label className="ice-btn-primary inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold">
                  <Upload className="h-3.5 w-3.5" />
                  <span>{uploading ? "上传中..." : "选择文件"}</span>
                  <input
                    type="file"
                    multiple
                    accept="image/*,video/*,.gif,.apng,.webp,.avif,.mp4,.webm,.mov,.mkv"
                    disabled={uploading}
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files) {
                        void uploadBatchFiles(e.target.files, (urls) =>
                          setMomentImages((prev) => [...prev, ...urls])
                        );
                        e.target.value = "";
                      }
                    }}
                  />
                </label>
              </div>

              <div className="mt-3 flex gap-2">
                <input
                  value={momentUrlInput}
                  onChange={(e) => setMomentUrlInput(e.target.value)}
                  placeholder="或粘贴图片/GIF/视频外链 URL"
                  className={INPUT_CLASS}
                />
                <button
                  type="button"
                  onClick={() => {
                    const u = momentUrlInput.trim();
                    if (!u) return;
                    setMomentImages((prev) => [...prev, u]);
                    setMomentUrlInput("");
                  }}
                  className="shrink-0 rounded-xl border border-sky-400/50 bg-sky-500/15 px-3 py-2 text-xs font-bold text-sky-700 dark:text-sky-200"
                >
                  + 附加
                </button>
              </div>

              {momentImages.length > 0 && (
                <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {momentImages.map((url, idx) => (
                    <div
                      key={`${url}-${idx}`}
                      className="group relative overflow-hidden rounded-xl border border-sky-300/40 bg-slate-900/10"
                    >
                      {isVideoUrl(url) ? (
                        <video
                          src={url}
                          controls
                          muted
                          className="h-24 w-full object-cover"
                        />
                      ) : (
                        <img
                          src={getOptimizedImageUrl(url, 320, 78)}
                          alt={`附件 ${idx + 1}`}
                          loading="lazy"
                          decoding="async"
                          className="h-24 w-full object-cover"
                        />
                      )}
                      {isGifUrl(url) && (
                        <span className="absolute left-1.5 top-1.5 rounded bg-slate-950/70 px-1.5 py-0.5 text-[10px] font-bold text-white">
                          GIF
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          setMomentImages((prev) =>
                            prev.filter((_, i) => i !== idx)
                          )
                        }
                        aria-label="移除媒体"
                        className="absolute right-1.5 top-1.5 rounded-full bg-rose-500 p-1 text-white shadow"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="ice-btn-primary inline-flex items-center gap-2 rounded-2xl px-6 py-2.5 text-sm font-bold disabled:opacity-50"
              >
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                {editingMomentId ? "保存碎碎念修改" : "发布动态"}
              </button>
            </div>
          </form>

          {/* Moments List */}
          <div className="ice-glass rounded-[2rem] p-5 lg:col-span-5">
            <h3 className="text-sm font-extrabold text-[var(--fg-primary)]">
              💭 全部碎碎念 ({moments.length})
            </h3>
            {renderBatchToolbar(
              "moment",
              moments.map((m) => m.id),
              "碎碎念"
            )}
            <div className="mt-3 max-h-[640px] space-y-3 overflow-y-auto pr-1">
              {moments.map((m) => {
                const checked = isItemSelected("moment", m.id);
                return (
                <div
                  key={m.id}
                  className={`rounded-2xl border p-3.5 transition ${
                    checked
                      ? "border-sky-400/80 bg-sky-50/75 ring-1 ring-sky-400/35 dark:bg-sky-950/35"
                      : "border-sky-300/30 bg-white/45 dark:bg-slate-900/40"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--fg-muted)]">
                    <label className="inline-flex cursor-pointer items-center gap-2 font-semibold text-sky-600 dark:text-sky-300">
                      <input
                        type="checkbox"
                        aria-label={`选择碎碎念 ${m.content.slice(0, 12)}`}
                        checked={checked}
                        onChange={() => toggleItemSelect("moment", m.id)}
                        className="h-3.5 w-3.5 cursor-pointer rounded accent-sky-500"
                      />
                      <span>{m.mood}</span>
                    </label>
                    <span className="font-mono">{m.date}</span>
                  </div>
                  <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-[var(--fg-primary)]">
                    {m.content}
                  </p>
                  <div className="mt-2.5 flex items-center justify-between">
                    <span className="text-[10px] text-[var(--fg-muted)]">
                      附件 {m.images?.length || 0} · 评论{" "}
                      {(commentsMap[m.id] || []).length}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => startEditMoment(m)}
                        className="inline-flex items-center gap-1 rounded-lg bg-sky-500/12 px-2.5 py-1 text-[11px] font-semibold text-sky-700 dark:text-sky-200"
                      >
                        <Pencil className="h-3 w-3" />
                        编辑
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void handleDelete(
                            "moment",
                            m.id,
                            m.content.slice(0, 16)
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-lg bg-rose-500/12 px-2.5 py-1 text-[11px] font-semibold text-rose-600 dark:text-rose-300"
                      >
                        <Trash2 className="h-3 w-3" />
                        删除
                      </button>
                    </div>
                  </div>
                </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ===================== TAB 4: COMMENTS MODERATION ===================== */}
      {activeTab === "comments" && (
        <div className="ice-glass space-y-5 rounded-[2rem] p-6">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-base font-extrabold text-[var(--fg-primary)]">
                💬 评论审核与站长回复 ({totalCommentsCount})
              </h2>
              <p className="text-xs text-[var(--fg-muted)]">
                统一管理碎碎念评论、雪境留言贴纸墙（先审后发）与文章评论（免审直发），支持「👑 站长」回复、隐藏与删除。
              </p>
            </div>
            <input
              value={commentFilter}
              onChange={(e) => setCommentFilter(e.target.value)}
              placeholder="搜索评论者昵称或留言内容..."
              className="w-full rounded-xl border border-sky-300/45 bg-white/70 px-3.5 py-2 text-xs text-[var(--fg-primary)] focus:border-sky-400 focus:outline-none sm:w-64 dark:bg-slate-900/55"
            />
          </div>

          {/* Moderation Status Filter Pills */}
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                {
                  key: "all",
                  label: `全部 (${totalCommentsCount})`,
                  tone: "default",
                },
                {
                  key: "pending",
                  label: `待审核 (${pendingCommentsCount})`,
                  tone: pendingCommentsCount > 0 ? "amber" : "default",
                },
                { key: "approved", label: "已公开", tone: "default" },
                { key: "guestbook", label: "仅看留言板", tone: "default" },
                { key: "post", label: "文章评论", tone: "default" },
              ] as const
            ).map((pill) => {
              const selected = commentStatusFilter === pill.key;
              return (
                <button
                  key={pill.key}
                  type="button"
                  onClick={() => setCommentStatusFilter(pill.key)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                    selected
                      ? pill.tone === "amber"
                        ? "bg-amber-400 text-slate-950 shadow-sm"
                        : "ice-btn-primary"
                      : pill.tone === "amber"
                        ? "border border-amber-400/60 bg-amber-500/15 text-amber-800 hover:bg-amber-500/25 dark:text-amber-200"
                        : "border border-sky-300/35 bg-white/45 text-[var(--fg-secondary)] hover:border-sky-400 dark:bg-slate-900/40"
                  }`}
                >
                  {pill.label}
                </button>
              );
            })}
          </div>

          {renderBatchToolbar(
            "comment",
            flatComments.map(({ comment }) => `${comment.momentId}::${comment.id}`),
            "评论",
            <>
              <button
                type="button"
                disabled={saving}
                onClick={() =>
                  void handleBatchComments(
                    "approved",
                    selectedMap.comment.filter((k) =>
                      flatComments.some(
                        ({ comment }) =>
                          `${comment.momentId}::${comment.id}` === k
                      )
                    )
                  )
                }
                className="inline-flex items-center gap-1 rounded-xl bg-emerald-500/15 px-2.5 py-1 text-[11px] font-bold text-emerald-700 transition hover:bg-emerald-500/25 disabled:opacity-50 dark:text-emerald-300"
              >
                <CheckCircle2 className="h-3 w-3" />
                <span>批量通过</span>
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() =>
                  void handleBatchComments(
                    "pending",
                    selectedMap.comment.filter((k) =>
                      flatComments.some(
                        ({ comment }) =>
                          `${comment.momentId}::${comment.id}` === k
                      )
                    )
                  )
                }
                className="inline-flex items-center gap-1 rounded-xl border border-amber-400/45 bg-amber-500/12 px-2.5 py-1 text-[11px] font-bold text-amber-800 transition hover:bg-amber-500/22 disabled:opacity-50 dark:text-amber-200"
              >
                <span>批量隐藏</span>
              </button>
              <button
                type="button"
                disabled={saving}
                data-testid="batch-delete-comment"
                onClick={() =>
                  void handleBatchComments(
                    "delete",
                    selectedMap.comment.filter((k) =>
                      flatComments.some(
                        ({ comment }) =>
                          `${comment.momentId}::${comment.id}` === k
                      )
                    )
                  )
                }
                className="inline-flex items-center gap-1 rounded-xl bg-rose-500/15 px-2.5 py-1 text-[11px] font-bold text-rose-600 transition hover:bg-rose-500/25 disabled:opacity-50 dark:text-rose-300"
              >
                <Trash2 className="h-3 w-3" />
                <span>批量删除</span>
              </button>
            </>
          )}

          {flatComments.length === 0 ? (
            <div className="rounded-2xl border border-sky-300/30 bg-white/40 py-14 text-center text-sm text-[var(--fg-muted)] dark:bg-slate-900/35">
              没有匹配的碎碎念评论或留言 🐾
            </div>
          ) : (
            <div className="space-y-3">
              {flatComments.map(({ comment, momentSnippet }) => {
                const draftKey = `${comment.momentId}:${comment.id}`;
                const batchKey = `${comment.momentId}::${comment.id}`;
                const checked = isItemSelected("comment", batchKey);
                const isPending = comment.status === "pending";
                return (
                  <div
                    key={comment.id}
                    className={`rounded-2xl border p-4 transition ${
                      checked
                        ? "border-sky-400/80 bg-sky-50/75 ring-1 ring-sky-400/35 dark:bg-sky-950/35"
                        : isPending
                          ? "border-amber-400/65 bg-amber-50/45 dark:border-amber-400/45 dark:bg-amber-950/20"
                          : "border-sky-300/35 bg-white/50 dark:bg-slate-900/45"
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          aria-label={`选择评论 ${comment.author}`}
                          checked={checked}
                          onChange={() => toggleItemSelect("comment", batchKey)}
                          className="h-4 w-4 shrink-0 cursor-pointer rounded accent-sky-500"
                        />
                        {comment.isAuthor ? (
                          <img
                            src="/images/avatar-maki.jpg"
                            alt={comment.author}
                            className="h-8 w-8 shrink-0 rounded-xl border border-white/75 object-cover shadow-sm"
                          />
                        ) : (
                          <span
                            aria-hidden="true"
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/75 bg-gradient-to-br from-sky-400/20 via-cyan-300/20 to-indigo-300/25 text-xs font-extrabold text-sky-700 shadow-sm dark:border-sky-300/20 dark:text-sky-200"
                          >
                            {(comment.author.trim().slice(0, 1) || "雪").toUpperCase()}
                          </span>
                        )}
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-xs font-extrabold text-[var(--fg-primary)]">
                              {comment.author}
                            </span>
                            {isPending ? (
                              <span className="rounded-full bg-amber-400/25 px-1.5 py-0.5 text-[10px] font-bold text-amber-800 dark:text-amber-200">
                                ⏳ 待审核
                              </span>
                            ) : (
                              <span className="rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                                ✓ 已公开
                              </span>
                            )}
                            {comment.isAuthor && (
                              <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-400/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-700 dark:text-amber-300">
                                <Crown className="h-2.5 w-2.5" />
                                站长
                              </span>
                            )}
                            {comment.replyTo && (
                              <span className="inline-flex items-center gap-0.5 rounded-full bg-sky-500/12 px-2 py-0.5 text-[10px] text-sky-700 dark:text-sky-300">
                                <CornerDownRight className="h-2.5 w-2.5" />@
                                {comment.replyTo}
                              </span>
                            )}
                          </div>
                          <p className="text-[10px] text-[var(--fg-muted)]">
                            来源：{momentSnippet} · {comment.createdAt}
                            {comment.website ? ` · 小站：${comment.website}` : ""}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {isPending ? (
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() =>
                              void handleModerateComment(
                                comment.momentId,
                                comment.id,
                                "approved"
                              )
                            }
                            className="inline-flex items-center gap-1 rounded-xl bg-emerald-500/15 px-3 py-1.5 text-xs font-bold text-emerald-700 transition hover:bg-emerald-500/25 disabled:opacity-50 dark:text-emerald-300"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            通过展示
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() =>
                              void handleModerateComment(
                                comment.momentId,
                                comment.id,
                                "pending"
                              )
                            }
                            className="inline-flex items-center gap-1 rounded-xl border border-amber-400/45 bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-800 transition hover:bg-amber-500/20 disabled:opacity-50 dark:text-amber-200"
                          >
                            撤回隐藏
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            void handleDelete(
                              "comment",
                              comment.id,
                              `${comment.author} 的评论`,
                              comment.momentId
                            )
                          }
                          className="inline-flex items-center gap-1 rounded-xl bg-rose-500/12 px-3 py-1.5 text-xs font-bold text-rose-600 transition hover:bg-rose-500/20 dark:text-rose-300"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          {isPending ? "拒绝删除" : "删除评论"}
                        </button>
                      </div>
                    </div>

                    <p className="mt-2.5 whitespace-pre-wrap text-sm text-[var(--fg-primary)]">
                      {comment.content}
                    </p>

                    {/* Quick Admin Reply Row */}
                    <div className="mt-3 flex gap-2 border-t border-sky-300/20 pt-3">
                      <input
                        value={replyDrafts[draftKey] || ""}
                        onChange={(e) =>
                          setReplyDrafts((prev) => ({
                            ...prev,
                            [draftKey]: e.target.value,
                          }))
                        }
                        placeholder={`以「👑 站长」身份回复 @${comment.author}...`}
                        className="flex-1 rounded-xl border border-sky-300/40 bg-white/75 px-3 py-1.5 text-xs text-[var(--fg-primary)] focus:border-sky-400 focus:outline-none dark:bg-slate-950/50"
                      />
                      <button
                        type="button"
                        disabled={saving || !(replyDrafts[draftKey] || "").trim()}
                        onClick={() =>
                          void handleReplyComment(
                            comment.momentId,
                            comment.author,
                            draftKey
                          )
                        }
                        className="ice-btn-primary inline-flex items-center gap-1 rounded-xl px-3.5 py-1.5 text-xs font-bold disabled:opacity-45"
                      >
                        <Send className="h-3 w-3" />
                        站长回复
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ===================== TAB 5: GALLERY ===================== */}
      {activeTab === "gallery" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form
            onSubmit={(e) => void handleSaveGallery(e)}
            className="ice-glass space-y-4 rounded-[2rem] p-6 lg:col-span-6"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-[var(--fg-primary)]">
                {editingGalleryId ? "✏️ 编辑相册作品" : "📷 添加照片 / 插画到雪境相册"}
              </h2>
              {editingGalleryId && (
                <button
                  type="button"
                  onClick={resetGalleryForm}
                  className="rounded-xl border border-sky-300/45 px-3 py-1 text-xs font-semibold text-[var(--fg-secondary)]"
                >
                  取消编辑
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className={LABEL_CLASS}>作品标题 *</label>
                <input
                  required
                  value={galTitle}
                  onChange={(e) => setGalTitle(e.target.value)}
                  placeholder="例：初雪窗边的热红茶"
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>相册分类 *</label>
                <div className="grid grid-cols-2 gap-2">
                  {GALLERY_ALBUMS.map((albumName) => {
                    const active = galAlbum === albumName;
                    return (
                      <button
                        key={albumName}
                        type="button"
                        onClick={() => setGalAlbum(albumName)}
                        className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                          active
                            ? "border-sky-400 bg-sky-500/18 text-sky-700 shadow-sm dark:text-sky-200"
                            : "border-sky-300/35 bg-white/55 text-[var(--fg-secondary)] hover:border-sky-300/70 dark:bg-slate-900/45"
                        }`}
                      >
                        {albumName}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div>
                <label className={LABEL_CLASS}>记录日期</label>
                <input
                  type="date"
                  value={galDate}
                  onChange={(e) => setGalDate(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>拍摄 / 来源标识</label>
                <input
                  value={galCamera}
                  onChange={(e) => setGalCamera(e.target.value)}
                  placeholder="AI绘图 / 游戏插画 / ComfyUI"
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>地点 / 场景</label>
                <input
                  value={galLocation}
                  onChange={(e) => setGalLocation(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>标签（逗号分隔）</label>
                <input
                  value={galTags}
                  onChange={(e) => setGalTags(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="text-xs font-bold text-[var(--fg-secondary)]">
                  图片 / GIF / 短视频链接 *
                </label>
                <label className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-sky-600 hover:underline dark:text-sky-300">
                  <Upload className="h-3 w-3" />
                  <span>{uploading ? "上传中..." : "上传本地文件"}</span>
                  <input
                    type="file"
                    accept="image/*,video/*,.gif,.webp,.avif,.mp4,.webm"
                    disabled={uploading}
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files) {
                        void uploadBatchFiles(e.target.files, (urls) => {
                          if (urls[0]) setGalUrl(urls[0]);
                        });
                        e.target.value = "";
                      }
                    }}
                  />
                </label>
              </div>
              <input
                required
                value={galUrl}
                onChange={(e) => setGalUrl(e.target.value)}
                placeholder="/uploads/... 或 https://..."
                className={INPUT_CLASS}
              />
              {galUrl && (
                <div className="mt-2.5 overflow-hidden rounded-2xl border border-sky-300/35">
                  {isVideoUrl(galUrl) ? (
                    <video src={galUrl} controls className="max-h-48 w-full object-cover" />
                  ) : (
                    <img
                      src={getOptimizedImageUrl(galUrl, 640, 80)}
                      alt="预览"
                      loading="lazy"
                      decoding="async"
                      className="max-h-48 w-full object-cover"
                    />
                  )}
                </div>
              )}
            </div>

            <div>
              <label className={LABEL_CLASS}>配文故事</label>
              <textarea
                rows={3}
                value={galCaption}
                onChange={(e) => setGalCaption(e.target.value)}
                placeholder="写下这张画面的故事或心情..."
                className={INPUT_CLASS}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[var(--fg-primary)]">
                <input
                  type="checkbox"
                  checked={galFeatured}
                  onChange={(e) => setGalFeatured(e.target.checked)}
                  className="h-4 w-4 rounded accent-sky-500"
                />
                标记为相册「★ 精选」作品
              </label>

              <button
                type="submit"
                disabled={saving}
                className="ice-btn-primary inline-flex items-center gap-2 rounded-2xl px-6 py-2.5 text-sm font-bold disabled:opacity-50"
              >
                <Save className="h-4 w-4" />
                {editingGalleryId ? "保存修改" : "发布到雪境相册"}
              </button>
            </div>
          </form>

          <div className="ice-glass rounded-[2rem] p-5 lg:col-span-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-extrabold text-[var(--fg-primary)]">
                🖼️ 已有相册作品 ({galleryList.length})
              </h3>
              <div className="flex items-center gap-1 rounded-xl border border-sky-300/35 bg-white/50 p-0.5 dark:bg-slate-900/50">
                {(["全部图片", ...GALLERY_ALBUMS] as const).map((cat) => {
                  const active = galFilterAlbum === cat;
                  const count =
                    cat === "全部图片"
                      ? galleryList.length
                      : galleryList.filter(
                          (g) => normalizeGalleryAlbum(g.album) === cat
                        ).length;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setGalFilterAlbum(cat)}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                        active
                          ? "bg-sky-500/20 text-sky-700 dark:text-sky-200"
                          : "text-[var(--fg-muted)] hover:text-[var(--fg-primary)]"
                      }`}
                    >
                      {cat} ({count})
                    </button>
                  );
                })}
              </div>
            </div>
            {(() => {
              const visibleGallery = galleryList.filter(
                (photo) =>
                  galFilterAlbum === "全部图片" ||
                  normalizeGalleryAlbum(photo.album) === galFilterAlbum
              );
              return (
                <>
                  {renderBatchToolbar(
                    "gallery",
                    visibleGallery.map((p) => p.id),
                    "相册作品",
                    <>
                      {GALLERY_ALBUMS.map((alb) => (
                        <button
                          key={alb}
                          type="button"
                          disabled={saving}
                          onClick={() =>
                            void handleBatchGalleryAlbum(
                              alb,
                              selectedMap.gallery.filter((id) =>
                                visibleGallery.some((p) => p.id === id)
                              )
                            )
                          }
                          className="rounded-xl bg-sky-500/14 px-2.5 py-1 text-[11px] font-bold text-sky-700 transition hover:bg-sky-500/24 disabled:opacity-50 dark:text-sky-200"
                        >
                          移至 {alb}
                        </button>
                      ))}
                    </>
                  )}
                  <div className="mt-3 max-h-[640px] space-y-2.5 overflow-y-auto pr-1">
                    {visibleGallery.map((photo) => {
                      const checked = isItemSelected("gallery", photo.id);
                      return (
                      <div
                        key={photo.id}
                        className={`flex items-center gap-3 rounded-2xl border p-3 transition ${
                          checked
                            ? "border-sky-400/80 bg-sky-50/75 ring-1 ring-sky-400/35 dark:bg-sky-950/35"
                            : "border-sky-300/30 bg-white/45 dark:bg-slate-900/40"
                        }`}
                      >
                        <input
                          type="checkbox"
                          aria-label={`选择相册作品 ${photo.title}`}
                          checked={checked}
                          onChange={() => toggleItemSelect("gallery", photo.id)}
                          className="h-4 w-4 shrink-0 cursor-pointer rounded accent-sky-500"
                        />
                        <img
                          src={getOptimizedImageUrl(photo.url, 320, 78)}
                          alt={photo.title}
                          loading="lazy"
                          decoding="async"
                          className="h-14 w-20 shrink-0 rounded-xl object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-bold text-[var(--fg-primary)]">
                            {photo.featured ? "★ " : ""}
                            {photo.title}
                          </p>
                          <p className="text-[11px] text-[var(--fg-muted)]">
                            {normalizeGalleryAlbum(photo.album)} · {photo.date}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => startEditGallery(photo)}
                            className="rounded-lg bg-sky-500/12 p-1.5 text-sky-700 dark:text-sky-200"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              void handleDelete("gallery", photo.id, photo.title)
                            }
                            className="rounded-lg bg-rose-500/12 p-1.5 text-rose-600 dark:text-rose-300"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                      );
                    })}
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      )}

      {/* ===================== TAB 6: ACG LIST ===================== */}
      {activeTab === "acg" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form
            onSubmit={(e) => void handleSaveAcg(e)}
            className="ice-glass space-y-4 rounded-[2rem] p-6 lg:col-span-6"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-[var(--fg-primary)]">
                {editingAcgId ? "✏️ 编辑二次元条目" : "🎮 添加番剧 / 游戏 / 音乐"}
              </h2>
              {editingAcgId && (
                <button
                  type="button"
                  onClick={resetAcgForm}
                  className="rounded-xl border border-sky-300/45 px-3 py-1 text-xs font-semibold text-[var(--fg-secondary)]"
                >
                  取消编辑
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className={LABEL_CLASS}>作品名称 *</label>
                <input
                  required
                  value={acgTitle}
                  onChange={(e) => setAcgTitle(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>原名 / 外文名</label>
                <input
                  value={acgOriginalTitle}
                  onChange={(e) => setAcgOriginalTitle(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>类别</label>
                <select
                  value={acgKind}
                  onChange={(e) =>
                    setAcgKind(e.target.value as "anime" | "game" | "music")
                  }
                  className={INPUT_CLASS}
                >
                  <option value="anime">动画 Anime</option>
                  <option value="game">游戏 Game</option>
                  <option value="music">音乐 Music</option>
                </select>
              </div>
              <div>
                <label className={LABEL_CLASS}>状态</label>
                <select
                  value={acgStatus}
                  onChange={(e) =>
                    setAcgStatus(
                      e.target.value as "watching" | "completed" | "wishlist"
                    )
                  }
                  className={INPUT_CLASS}
                >
                  <option value="watching">在追 / 在玩</option>
                  <option value="completed">已完成</option>
                  <option value="wishlist">想看 / 想玩</option>
                </select>
              </div>
              <div>
                <label className={LABEL_CLASS}>评分 (0-10)</label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  max="10"
                  value={acgRating}
                  onChange={(e) => setAcgRating(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>进度百分比 (0-100)</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={acgProgressPercent}
                  onChange={(e) => setAcgProgressPercent(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>进度文案</label>
                <input
                  value={acgProgress}
                  onChange={(e) => setAcgProgress(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>标签（逗号分隔）</label>
                <input
                  value={acgTags}
                  onChange={(e) => setAcgTags(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="text-xs font-bold text-[var(--fg-secondary)]">
                  封面图 URL
                </label>
                <label className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-sky-600 hover:underline dark:text-sky-300">
                  <Upload className="h-3 w-3" />
                  <span>上传封面</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files) {
                        void uploadBatchFiles(e.target.files, (urls) => {
                          if (urls[0]) setAcgCover(urls[0]);
                        });
                        e.target.value = "";
                      }
                    }}
                  />
                </label>
              </div>
              <input
                value={acgCover}
                onChange={(e) => setAcgCover(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label className={LABEL_CLASS}>
                  自定义跳转链接（追番平台 / 游戏官网 / 歌单）
                </label>
                <input
                  value={acgLinkUrl}
                  onChange={(e) => setAcgLinkUrl(e.target.value)}
                  placeholder={
                    acgKind === "game"
                      ? "https://ys.mihoyo.com/"
                      : acgKind === "music"
                        ? "/music 或歌单外链"
                        : "https://www.bilibili.com/bangumi/..."
                  }
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>跳转按钮文字（可选）</label>
                <input
                  value={acgLinkLabel}
                  onChange={(e) => setAcgLinkLabel(e.target.value)}
                  placeholder={
                    acgKind === "game"
                      ? "默认：游戏官网"
                      : acgKind === "music"
                        ? "默认：前往聆听"
                        : "默认：去追番"
                  }
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div>
              <label className={LABEL_CLASS}>短评感想</label>
              <textarea
                rows={3}
                value={acgComment}
                onChange={(e) => setAcgComment(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="ice-btn-primary inline-flex items-center gap-2 rounded-2xl px-6 py-2.5 text-sm font-bold disabled:opacity-50"
              >
                <Save className="h-4 w-4" />
                {editingAcgId ? "保存条目修改" : "添加到清单"}
              </button>
            </div>
          </form>

          <div className="ice-glass rounded-[2rem] p-5 lg:col-span-6">
            <h3 className="text-sm font-extrabold text-[var(--fg-primary)]">
              🌟 已有二次元收藏 ({acgList.length})
            </h3>
            {renderBatchToolbar(
              "acg",
              acgList.map((a) => a.id),
              "二次元收藏"
            )}
            <div className="mt-3 max-h-[640px] space-y-2.5 overflow-y-auto pr-1">
              {acgList.map((item) => {
                const checked = isItemSelected("acg", item.id);
                return (
                <div
                  key={item.id}
                  className={`flex items-center gap-3 rounded-2xl border p-3 transition ${
                    checked
                      ? "border-sky-400/80 bg-sky-50/75 ring-1 ring-sky-400/35 dark:bg-sky-950/35"
                      : "border-sky-300/30 bg-white/45 dark:bg-slate-900/40"
                  }`}
                >
                  <input
                    type="checkbox"
                    aria-label={`选择二次元条目 ${item.title}`}
                    checked={checked}
                    onChange={() => toggleItemSelect("acg", item.id)}
                    className="h-4 w-4 shrink-0 cursor-pointer rounded accent-sky-500"
                  />
                  <img
                    src={getOptimizedImageUrl(item.cover, 320, 78)}
                    alt={item.title}
                    loading="lazy"
                    decoding="async"
                    className="h-14 w-20 shrink-0 rounded-xl object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold text-[var(--fg-primary)]">
                      {item.title}
                    </p>
                    <p className="text-[11px] text-[var(--fg-muted)]">
                      {item.kind} · ★{item.rating} · {item.progress}
                    </p>
                    {item.linkUrl && (
                      <p className="mt-0.5 flex items-center gap-1 truncate text-[11px] text-sky-600 dark:text-sky-300">
                        <ExternalLink className="h-2.5 w-2.5 shrink-0" />
                        <span className="truncate">
                          {item.linkLabel ||
                            (item.kind === "game"
                              ? "游戏官网"
                              : item.kind === "music"
                                ? "前往聆听"
                                : "去追番")}
                          ：{item.linkUrl}
                        </span>
                      </p>
                    )}
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => startEditAcg(item)}
                      className="rounded-lg bg-sky-500/12 p-1.5 text-sky-700 dark:text-sky-200"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        void handleDelete("acg", item.id, item.title)
                      }
                      className="rounded-lg bg-rose-500/12 p-1.5 text-rose-600 dark:text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ===================== TAB 6: FRIENDS & BGM ===================== */}
      {activeTab === "community" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Friends Management */}
          <div className="ice-glass space-y-5 rounded-[2rem] p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-base font-extrabold text-[var(--fg-primary)]">
                <HeartHandshake className="h-4 w-4 text-rose-500" />
                <span>友链管理 ({friends.length})</span>
              </h2>
              <span className="text-[11px] text-[var(--fg-muted)]">
                支持一键审核上架与上下调整前台顺序
              </span>
            </div>

            {/* Pending Friend-Link Applications Queue */}
            {friendApplications.length > 0 && (
              <div className="space-y-3 rounded-2xl border border-amber-400/50 bg-amber-50/65 p-4 dark:border-amber-300/30 dark:bg-amber-950/25">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex h-2 w-2 rounded-full bg-amber-500" />
                    <h3 className="text-xs font-extrabold text-amber-800 dark:text-amber-200">
                      待审核友链申请 ({friendApplications.length})
                    </h3>
                  </div>
                  <span className="text-[11px] text-amber-700/80 dark:text-amber-200/75">
                    通过后将直接变成友链展示在前台
                  </span>
                </div>

                <div className="space-y-2.5">
                  {friendApplications.map((app) => (
                    <div
                      key={app.id}
                      className="rounded-2xl border border-amber-300/45 bg-white/80 p-3 shadow-sm dark:border-amber-200/20 dark:bg-slate-900/65"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-start gap-2.5">
                          <img
                            src={getOptimizedImageUrl(
                              app.avatar || "/images/avatar-maki.jpg",
                              320,
                              78
                            )}
                            alt={app.name}
                            loading="lazy"
                            decoding="async"
                            className="h-10 w-10 shrink-0 rounded-xl border border-sky-200/60 object-cover"
                          />
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="truncate text-xs font-extrabold text-[var(--fg-primary)]">
                                {app.name}
                              </span>
                              <span className="rounded-full border border-sky-300/40 bg-sky-500/10 px-2 py-0.5 text-[10px] font-bold text-sky-700 dark:text-sky-200">
                                {app.tag || "友链"}
                              </span>
                              <span className="font-mono text-[10px] text-[var(--fg-muted)]">
                                {app.createdAt}
                              </span>
                            </div>
                            <a
                              href={app.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="mt-0.5 inline-flex max-w-full items-center gap-1 truncate font-mono text-[11px] text-sky-600 hover:underline dark:text-sky-300"
                            >
                              <span className="truncate">{app.url}</span>
                              <ExternalLink className="h-2.5 w-2.5 shrink-0" />
                            </a>
                            <p className="mt-1 text-xs leading-relaxed text-[var(--fg-secondary)]">
                              {app.desc}
                            </p>
                          </div>
                        </div>

                        <div className="flex shrink-0 flex-col gap-1.5 sm:flex-row">
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() =>
                              void handleApproveFriendApplication(app)
                            }
                            className="inline-flex items-center gap-1 rounded-xl bg-emerald-500 px-3 py-1.5 text-[11px] font-bold text-white shadow-sm transition hover:bg-emerald-600 disabled:opacity-50"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>通过上架</span>
                          </button>
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() =>
                              void handleRejectFriendApplication(app)
                            }
                            className="inline-flex items-center gap-1 rounded-xl bg-rose-500/12 px-2.5 py-1.5 text-[11px] font-bold text-rose-600 transition hover:bg-rose-500/20 disabled:opacity-50 dark:text-rose-300"
                          >
                            <X className="h-3.5 w-3.5" />
                            <span>拒绝</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <form onSubmit={(e) => void handleSaveFriend(e)} className="space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  required
                  value={friendName}
                  onChange={(e) => setFriendName(e.target.value)}
                  placeholder="站点名称 *"
                  className={INPUT_CLASS}
                />
                <input
                  required
                  value={friendUrl}
                  onChange={(e) => setFriendUrl(e.target.value)}
                  placeholder="网址 (https://...) *"
                  className={INPUT_CLASS}
                />
                <input
                  value={friendTag}
                  onChange={(e) => setFriendTag(e.target.value)}
                  placeholder="标签（如：二次元 / 技术）"
                  className={INPUT_CLASS}
                />
                <div className="flex gap-1.5">
                  <input
                    value={friendAvatar}
                    onChange={(e) => setFriendAvatar(e.target.value)}
                    placeholder="头像 URL"
                    className={INPUT_CLASS}
                  />
                  <label className="flex shrink-0 cursor-pointer items-center rounded-xl border border-sky-300/45 bg-white/60 px-2.5 text-xs font-semibold text-sky-700 dark:bg-slate-900/50 dark:text-sky-200">
                    <Upload className="h-3.5 w-3.5" />
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        if (e.target.files) {
                          void uploadBatchFiles(e.target.files, (urls) => {
                            if (urls[0]) setFriendAvatar(urls[0]);
                          });
                          e.target.value = "";
                        }
                      }}
                    />
                  </label>
                </div>
              </div>
              <input
                value={friendDesc}
                onChange={(e) => setFriendDesc(e.target.value)}
                placeholder="一句话介绍..."
                className={INPUT_CLASS}
              />
              <div className="flex justify-end gap-2">
                {editingFriendId && (
                  <button
                    type="button"
                    onClick={resetFriendForm}
                    className="rounded-xl border border-sky-300/45 px-3 py-1.5 text-xs"
                  >
                    取消
                  </button>
                )}
                <button
                  type="submit"
                  disabled={saving}
                  className="ice-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {editingFriendId ? "更新友链" : "添加友链"}
                </button>
              </div>
            </form>

            <div className="space-y-2 border-t border-sky-300/25 pt-4">
              {renderBatchToolbar(
                "friend",
                friends.map((f) => f.id),
                "友链"
              )}
              {friends.map((f, index) => {
                const checked = isItemSelected("friend", f.id);
                return (
                <div
                  key={f.id}
                  className={`flex items-center justify-between gap-2 rounded-2xl border p-2.5 transition ${
                    checked
                      ? "border-sky-400/80 bg-sky-50/75 ring-1 ring-sky-400/35 dark:bg-sky-950/35"
                      : "border-sky-300/25 bg-white/45 dark:bg-slate-900/40"
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <input
                      type="checkbox"
                      aria-label={`选择友链 ${f.name}`}
                      checked={checked}
                      onChange={() => toggleItemSelect("friend", f.id)}
                      className="h-4 w-4 shrink-0 cursor-pointer rounded accent-sky-500"
                    />
                    <span className="w-6 shrink-0 text-center font-mono text-[10px] font-bold text-[var(--fg-muted)]">
                      #{String(index + 1).padStart(2, "0")}
                    </span>
                    <img
                      src={getOptimizedImageUrl(f.avatar, 320, 78)}
                      alt={f.name}
                      loading="lazy"
                      decoding="async"
                      className="h-9 w-9 shrink-0 rounded-xl object-cover"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-[var(--fg-primary)]">
                        {f.name}
                      </p>
                      <p className="truncate text-[10px] text-[var(--fg-muted)]">
                        {f.url}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      disabled={saving || index === 0}
                      onClick={() => void handleMoveFriend(index, -1)}
                      title="上移一位"
                      aria-label={`上移友链 ${f.name}`}
                      className="rounded-lg border border-sky-300/35 bg-white/70 p-1.5 text-[var(--fg-secondary)] transition hover:border-sky-400 hover:text-sky-600 disabled:cursor-not-allowed disabled:opacity-35 dark:bg-slate-900/60 dark:hover:text-sky-300"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={saving || index === friends.length - 1}
                      onClick={() => void handleMoveFriend(index, 1)}
                      title="下移一位"
                      aria-label={`下移友链 ${f.name}`}
                      className="rounded-lg border border-sky-300/35 bg-white/70 p-1.5 text-[var(--fg-secondary)] transition hover:border-sky-400 hover:text-sky-600 disabled:cursor-not-allowed disabled:opacity-35 dark:bg-slate-900/60 dark:hover:text-sky-300"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingFriendId(f.id);
                        setFriendName(f.name);
                        setFriendUrl(f.url);
                        setFriendAvatar(f.avatar);
                        setFriendTag(f.tag);
                        setFriendDesc(f.desc);
                      }}
                      title="编辑友链"
                      className="rounded-lg bg-sky-500/12 p-1.5 text-sky-700 dark:text-sky-200"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete("friend", f.id, f.name)}
                      title="删除友链"
                      className="rounded-lg bg-rose-500/12 p-1.5 text-rose-600 dark:text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                );
              })}
            </div>
          </div>

          {/* BGM Playlist Management */}
          <div className="ice-glass space-y-5 rounded-[2rem] p-6">
            <h2 className="flex items-center gap-2 text-base font-extrabold text-[var(--fg-primary)]">
              <Music2 className="h-4 w-4 text-sky-500" />
              <span>云端 BGM 歌单管理 ({bgmList.length})</span>
            </h2>
            <form onSubmit={(e) => void handleSaveBgm(e)} className="space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  required
                  value={bgmTitle}
                  onChange={(e) => setBgmTitle(e.target.value)}
                  placeholder="曲目名称 *"
                  className={INPUT_CLASS}
                />
                <input
                  value={bgmArtist}
                  onChange={(e) => setBgmArtist(e.target.value)}
                  placeholder="歌手 / 作曲家"
                  className={INPUT_CLASS}
                />
                <input
                  value={bgmDuration}
                  onChange={(e) => setBgmDuration(e.target.value)}
                  placeholder="时长（如 03:45）"
                  className={INPUT_CLASS}
                />
                <div className="flex gap-1.5">
                  <input
                    value={bgmCover}
                    onChange={(e) => setBgmCover(e.target.value)}
                    placeholder="封面 URL"
                    className={INPUT_CLASS}
                  />
                  <label className="flex shrink-0 cursor-pointer items-center rounded-xl border border-sky-300/45 bg-white/60 px-2.5 text-xs text-sky-700 dark:bg-slate-900/50 dark:text-sky-200">
                    <ImagePlus className="h-3.5 w-3.5" />
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        if (e.target.files) {
                          void uploadBatchFiles(e.target.files, (urls) => {
                            if (urls[0]) setBgmCover(urls[0]);
                          });
                          e.target.value = "";
                        }
                      }}
                    />
                  </label>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex gap-2">
                  <input
                    value={bgmAudioUrl}
                    onChange={(e) => setBgmAudioUrl(e.target.value)}
                    placeholder="音频链接 (MP3/FLAC/OGG/M4A/WAV，留空则用内置冰晶合成器)"
                    className={INPUT_CLASS}
                  />
                  <label
                    className={`ice-btn-primary flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold ${
                      uploading
                        ? "pointer-events-none opacity-70"
                        : "cursor-pointer"
                    }`}
                  >
                    {uploading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Upload className="h-3.5 w-3.5" />
                    )}
                    <span>{uploading ? "上传中..." : "上传音频"}</span>
                    <input
                      type="file"
                      disabled={uploading}
                      accept="audio/*,.mp3,.flac,.ogg,.m4a,.wav,.aac,.opus"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          const meta = parseAudioMetaFromFilename(file.name);
                          if (!bgmTitle.trim() && meta.title) {
                            setBgmTitle(meta.title);
                          }
                          if (!bgmArtist.trim() && meta.artist) {
                            setBgmArtist(meta.artist);
                          }
                          if (!bgmDuration.trim()) {
                            void readLocalAudioDuration(file).then((dur) => {
                              if (dur) {
                                setBgmDuration((prev) => prev.trim() || dur);
                              }
                            });
                          }
                          void uploadBatchFiles([file], (urls) => {
                            if (urls[0]) setBgmAudioUrl(urls[0]);
                          });
                          e.target.value = "";
                        }
                      }}
                    />
                  </label>
                </div>
                <p className="text-[11px] text-[var(--fg-muted)]">
                  支持 MP3 / FLAC / M4A / OGG / WAV / AAC（最大 100MB），大文件将自动分片上传并识别歌名与时长 ✨
                </p>
              </div>

              {/* Lyrics (.lrc / .txt) Upload & Editor */}
              <div className="space-y-1.5 rounded-2xl border border-sky-300/30 bg-white/35 p-3 dark:bg-slate-900/35">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-bold text-[var(--fg-secondary)]">
                    滚动歌词（.lrc 时间轴 / 双语翻译 / 纯文本）
                  </label>
                  <div className="flex items-center gap-2">
                    {bgmLyrics.trim() && (
                      <button
                        type="button"
                        onClick={() => setBgmLyrics("")}
                        className="rounded-lg border border-rose-300/45 px-2 py-1 text-[11px] font-semibold text-rose-600 transition hover:bg-rose-500/10 dark:text-rose-300"
                      >
                        清空歌词
                      </button>
                    )}
                    <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-sky-300/50 bg-sky-500/10 px-2.5 py-1 text-[11px] font-semibold text-sky-700 transition hover:bg-sky-500/20 dark:text-sky-200">
                      <Upload className="h-3 w-3" />
                      <span>上传 .lrc / .txt 歌词</span>
                      <input
                        type="file"
                        accept=".lrc,.txt,text/plain"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          void decodeLyricsFile(file)
                            .then((text) => {
                              const cleaned = text.replace(/\r\n/g, "\n").trim();
                              if (!cleaned) {
                                showToast("err", "歌词文件内容为空");
                                return;
                              }
                              setBgmLyrics(cleaned);
                              const tags = extractLrcTags(cleaned);
                              if (!bgmTitle.trim() && tags.title) {
                                setBgmTitle(tags.title);
                              }
                              if (!bgmArtist.trim() && tags.artist) {
                                setBgmArtist(tags.artist);
                              }
                              showToast(
                                "ok",
                                `已导入歌词文件「${file.name}」，${summarizeLyricsText(cleaned)} ✨`
                              );
                            })
                            .catch(() => {
                              showToast("err", "读取歌词文件失败，请确认文件为 UTF-8 或 GBK 编码");
                            });
                          e.target.value = "";
                        }}
                      />
                    </label>
                  </div>
                </div>
                <textarea
                  rows={5}
                  value={bgmLyrics}
                  onChange={(e) => setBgmLyrics(e.target.value)}
                  placeholder={"可点右上角上传 .lrc / .txt 文件，或直接粘贴歌词，例如：\n[00:00.00] 曲名 - 歌手\n[00:12.50] 细碎的雪花落在窗沿上\n[00:12.50] Snowflakes resting on the winter sill（同时间戳自动合并为双语副行）"}
                  className={`${INPUT_CLASS} font-mono text-xs leading-relaxed`}
                />
                {bgmLyrics.trim() && (
                  <p className="text-[11px] font-semibold text-sky-600 dark:text-sky-300">
                    ✨ {summarizeLyricsText(bgmLyrics)}
                  </p>
                )}
              </div>

              <div className="flex justify-end gap-2">
                {editingBgmId && (
                  <button
                    type="button"
                    onClick={resetBgmForm}
                    className="rounded-xl border border-sky-300/45 px-3 py-1.5 text-xs"
                  >
                    取消
                  </button>
                )}
                <button
                  type="submit"
                  disabled={saving}
                  className="ice-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {editingBgmId ? "更新曲目" : "加入歌单"}
                </button>
              </div>
            </form>

            <div className="space-y-2 border-t border-sky-300/25 pt-4">
              {renderBatchToolbar(
                "bgm",
                bgmList.map((b) => b.id),
                "曲目"
              )}
              {bgmList.map((b) => {
                const checked = isItemSelected("bgm", b.id);
                return (
                <div
                  key={b.id}
                  className={`flex items-center justify-between gap-2 rounded-2xl border p-2.5 transition ${
                    checked
                      ? "border-sky-400/80 bg-sky-50/75 ring-1 ring-sky-400/35 dark:bg-sky-950/35"
                      : "border-sky-300/25 bg-white/45 dark:bg-slate-900/40"
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <input
                      type="checkbox"
                      aria-label={`选择曲目 ${b.title}`}
                      checked={checked}
                      onChange={() => toggleItemSelect("bgm", b.id)}
                      className="h-4 w-4 shrink-0 cursor-pointer rounded accent-sky-500"
                    />
                    <img
                      src={getOptimizedImageUrl(b.cover, 320, 78)}
                      alt={b.title}
                      loading="lazy"
                      decoding="async"
                      className="h-9 w-9 shrink-0 rounded-xl object-cover"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-[var(--fg-primary)]">
                        {b.title}
                      </p>
                      <p className="truncate text-[10px] text-[var(--fg-muted)]">
                        {b.artist} ·{" "}
                        {b.audioUrl ? "本地音频" : "冰晶合成器"}
                        {b.duration ? ` · ${b.duration}` : ""}
                        {b.lyrics?.trim() ? " · 含歌词" : ""}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingBgmId(b.id);
                        setBgmTitle(b.title);
                        setBgmArtist(b.artist);
                        setBgmDuration(b.duration || "");
                        setBgmCover(b.cover);
                        setBgmAudioUrl(b.audioUrl || "");
                        setBgmLyrics(b.lyrics || "");
                      }}
                      className="rounded-lg bg-sky-500/12 p-1.5 text-sky-700 dark:text-sky-200"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete("bgm", b.id, b.title)}
                      className="rounded-lg bg-rose-500/12 p-1.5 text-rose-600 dark:text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ===================== TAB 7: SITE THEME, MASCOT, BACKDROPS & PROFILE ===================== */}
      {activeTab === "settings" && settings && (
        <form
          onSubmit={(e) => void handleSaveSettings(e)}
          className="space-y-6"
        >
          {/* 1) Full-Site Theme Palette Switcher */}
          <div
            id="admin-palette-section"
            className="ice-glass space-y-4 rounded-[2rem] p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 text-base font-extrabold text-[var(--fg-primary)]">
                  <Palette className="h-4 w-4 text-sky-500" />
                  <span>全站点主题配色切换（实时预览 · 保存即全站生效）</span>
                </h2>
                <p className="mt-0.5 text-xs text-[var(--fg-muted)]">
                  点击任意配色方案可立即预览全站主色调、按钮、徽章、边框与夜间暗色毛玻璃氛围；点击右侧保存后立即同步给所有访客。
                </p>
              </div>
              <button
                type="submit"
                disabled={saving}
                className="ice-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold disabled:opacity-50"
              >
                {saving ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Save className="h-3.5 w-3.5" />
                )}
                保存全站配色与配置
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {SITE_THEME_PALETTES.map((preset) => {
                const active = (settings.themePalette || "glacier") === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => updateThemePalette(preset.id)}
                    className={`group relative flex flex-col gap-2.5 overflow-hidden rounded-2xl border p-4 text-left transition duration-200 ${
                      active
                        ? "border-sky-400 bg-white/85 ring-2 ring-sky-400/30 shadow-md dark:bg-slate-900/75"
                        : "border-sky-300/30 bg-white/50 hover:-translate-y-0.5 hover:border-sky-400/60 dark:bg-slate-900/45"
                    }`}
                  >
                    <div
                      className="flex h-11 w-full items-center justify-between rounded-xl px-3 shadow-inner"
                      style={{ background: preset.previewBg }}
                    >
                      <div className="flex items-center gap-1.5">
                        {preset.swatches.map((hex) => (
                          <span
                            key={hex}
                            className="h-5 w-5 rounded-full border-2 border-white/90 shadow-sm"
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </div>
                      {active && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-950/70 px-2.5 py-0.5 text-[10px] font-bold text-white backdrop-blur-sm">
                          <CheckCircle2 className="h-3 w-3 text-emerald-300" />
                          当前启用
                        </span>
                      )}
                    </div>

                    <div>
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-sm font-extrabold text-[var(--fg-primary)]">
                          {preset.name}
                        </span>
                        <span className="font-mono text-[10px] tracking-[0.12em] text-[var(--fg-muted)]">
                          {preset.englishName}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] leading-relaxed text-[var(--fg-secondary)]">
                        {preset.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 1.5) Site-Wide Solid-Color Mode & Wallpaper Mode Font Manager */}
          {(() => {
            const backdrop = settings.backdrop || DEFAULT_BACKDROP_SETTINGS;
            const isSolid = backdrop.mode === "solid";
            const isLightSolid = isLightHexColor(backdrop.solidColor);
            const previewFontClass = getWallpaperFontClass(
              backdrop.wallpaperTitleFont
            );
            const titlePreview = splitWallpaperTitle(
              backdrop.wallpaperTitleText
            );
            return (
              <div
                id="admin-backdrop-section"
                className="ice-glass space-y-5 rounded-[2rem] p-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="flex items-center gap-2 text-base font-extrabold text-[var(--fg-primary)]">
                      <Type className="h-4 w-4 text-sky-500" />
                      <span>全站纯色模式 & 壁纸模式字体配置</span>
                    </h2>
                    <p className="mt-0.5 text-xs text-[var(--fg-muted)]">
                      可一键将全站壁纸与卡片主体切换为极简纯色风格（点击即时预览），并自定义主页壁纸模式下居中主标题文案、字体与下方滚动短句，点底部保存按钮后全站永久生效。
                    </p>
                  </div>
                  <span className="rounded-full border border-sky-400/35 bg-sky-500/10 px-3 py-1 font-mono text-[11px] font-bold text-sky-700 dark:text-sky-200">
                    {isSolid ? `纯色 · ${backdrop.solidColor.toUpperCase()}` : "2K 雪境壁纸"}
                  </span>
                </div>

                {/* Part A: Site-Wide Backdrop Mode (Wallpaper vs Solid) */}
                <div className="space-y-3 rounded-2xl border border-sky-300/30 bg-white/45 p-4 dark:bg-slate-900/40">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <button
                      type="button"
                      data-testid="admin-backdrop-wallpaper-btn"
                      onClick={() => patchBackdrop({ mode: "wallpaper" })}
                      className={`flex items-start gap-3 rounded-2xl border p-3.5 text-left transition ${
                        !isSolid
                          ? "border-sky-400 bg-sky-500/12 ring-2 ring-sky-400/35"
                          : "border-sky-300/30 bg-white/55 hover:border-sky-400/60 dark:bg-slate-900/50"
                      }`}
                    >
                      <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-500/15 text-sky-600 dark:text-sky-300">
                        <ImageIcon className="h-4 w-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-extrabold text-[var(--fg-primary)]">
                            2K 雪境壁纸模式
                          </span>
                          {!isSolid && (
                            <span className="rounded-full bg-sky-500 px-2 py-0.5 text-[10px] font-bold text-white">
                              当前
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-[11px] text-[var(--fg-muted)]">
                          全站展示 2K 动态雪境壁纸与通透冰晶毛玻璃主体卡片。
                        </p>
                      </div>
                    </button>

                    <button
                      type="button"
                      data-testid="admin-backdrop-solid-btn"
                      onClick={() => patchBackdrop({ mode: "solid" })}
                      className={`flex items-start gap-3 rounded-2xl border p-3.5 text-left transition ${
                        isSolid
                          ? "border-sky-400 bg-sky-500/12 ring-2 ring-sky-400/35"
                          : "border-sky-300/30 bg-white/55 hover:border-sky-400/60 dark:bg-slate-900/50"
                      }`}
                    >
                      <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-600 dark:text-indigo-300">
                        <Palette className="h-4 w-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-extrabold text-[var(--fg-primary)]">
                            极简纯色模式
                          </span>
                          {isSolid && (
                            <span className="rounded-full bg-sky-500 px-2 py-0.5 text-[10px] font-bold text-white">
                              当前
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-[11px] text-[var(--fg-muted)]">
                          隐藏图片壁纸，将全站背景与卡片主体切换为纯净极简纯色，并自动适配明暗字色对比度。
                        </p>
                      </div>
                    </button>
                  </div>

                  {/* Solid Color Swatches + Custom Color Picker */}
                  <div className="space-y-2 pt-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[var(--fg-secondary)]">
                        纯色背景与主体基色（选择颜色会自动开启纯色预览）
                      </span>
                      <span className="font-mono text-[11px] text-[var(--fg-muted)]">
                        {isLightSolid ? "浅色基调 · 深墨文字" : "深色基调 · 雪白文字"}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {SITE_SOLID_COLORS.map((preset) => {
                        const selected =
                          backdrop.solidColor.toLowerCase() ===
                          preset.hex.toLowerCase();
                        return (
                          <button
                            key={preset.hex}
                            type="button"
                            onClick={() =>
                              patchBackdrop({
                                mode: "solid",
                                solidColor: preset.hex,
                              })
                            }
                            className={`inline-flex items-center gap-2 rounded-xl border px-2.5 py-1.5 text-xs font-bold transition ${
                              selected && isSolid
                                ? "border-sky-400 bg-sky-500/15 text-sky-700 ring-1 ring-sky-400/40 dark:text-sky-200"
                                : "border-sky-300/30 bg-white/60 text-[var(--fg-secondary)] hover:border-sky-400/60 dark:bg-slate-900/50"
                            }`}
                          >
                            <span
                              className="h-4 w-4 rounded-full border border-slate-400/40 shadow-inner"
                              style={{ backgroundColor: preset.hex }}
                            />
                            <span>{preset.name}</span>
                          </button>
                        );
                      })}

                      <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-sky-300/35 bg-white/65 px-2.5 py-1.5 text-xs font-bold text-[var(--fg-secondary)] transition hover:border-sky-400 dark:bg-slate-900/50">
                        <span
                          className="relative h-4 w-4 overflow-hidden rounded-full border border-slate-400/40"
                          style={{
                            background:
                              "conic-gradient(from 0deg, #38bdf8, #818cf8, #f472b6, #fb923c, #4ade80, #38bdf8)",
                          }}
                        >
                          <input
                            type="color"
                            aria-label="自定义全站纯色"
                            value={backdrop.solidColor}
                            onChange={(e) =>
                              patchBackdrop({
                                mode: "solid",
                                solidColor: e.target.value,
                              })
                            }
                            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                          />
                        </span>
                        <span className="font-mono text-[11px]">
                          自定义 {backdrop.solidColor.toUpperCase()}
                        </span>
                      </label>
                    </div>
                  </div>
                </div>

                {/* Part B: Wallpaper Mode Centered "Maki Cat" Font Selector + Live Preview */}
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                  {/* Live Wallpaper Center Preview */}
                  <div
                    className="relative flex flex-col items-center justify-center overflow-hidden rounded-2xl border border-sky-300/35 px-4 py-7 text-center lg:col-span-5"
                    style={{
                      background: isSolid
                        ? backdrop.solidColor
                        : "linear-gradient(135deg, #0f294d 0%, #1c4678 52%, #2c659c 100%)",
                    }}
                  >
                    <span
                      className={`absolute left-3 top-2.5 rounded-full px-2 py-0.5 font-mono text-[9.5px] font-bold tracking-wider ${
                        isSolid && isLightSolid
                          ? "bg-slate-900/8 text-slate-600"
                          : "bg-white/14 text-sky-100"
                      }`}
                    >
                      WALLPAPER TITLE PREVIEW
                    </span>

                    <div
                      data-testid="admin-wallpaper-font-preview"
                      className={`mt-3 max-w-full break-words text-4xl leading-none transition-all duration-300 ${previewFontClass} ${
                        isSolid && isLightSolid ? "text-slate-900" : "text-white"
                      }`}
                    >
                      <span>{titlePreview.primary}</span>
                      {titlePreview.accent && (
                        <span
                          className={
                            isSolid && isLightSolid
                              ? "text-sky-600"
                              : "text-sky-300"
                          }
                        >
                          {titlePreview.accent}
                        </span>
                      )}
                    </div>

                    <WallpaperRollingSubtitle
                      lines={backdrop.wallpaperSubtitleLines || []}
                      fontId={backdrop.wallpaperSubtitleFont || "wenkai"}
                      effect={backdrop.wallpaperSubtitleEffect || "wave"}
                      isLightSurface={isSolid && isLightSolid}
                      compact
                    />

                    <div className="mt-3.5 flex items-center gap-2.5">
                      <span
                        className={`inline-flex h-7 w-7 items-center justify-center rounded-full border ${
                          isSolid && isLightSolid
                            ? "border-slate-900/15 bg-white text-slate-700"
                            : "border-white/28 bg-slate-950/35 text-white/90"
                        }`}
                      >
                        <BilibiliTvIcon className="h-3.5 w-3.5" />
                      </span>
                      <span
                        className={`inline-flex h-7 w-7 items-center justify-center rounded-full border ${
                          isSolid && isLightSolid
                            ? "border-slate-900/15 bg-white text-slate-700"
                            : "border-white/28 bg-slate-950/35 text-white/90"
                        }`}
                      >
                        <Github className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </div>

                  {/* Title Text Input + 6 Title Font Cards */}
                  <div className="space-y-3 lg:col-span-7">
                    <div className="rounded-2xl border border-sky-300/30 bg-white/45 p-3.5 dark:bg-slate-900/40">
                      <label className={LABEL_CLASS}>
                        居中主标题自定义文案（留空默认 Maki Cat；空格分隔时末尾词自动高亮冰蓝色）
                      </label>
                      <input
                        type="text"
                        maxLength={36}
                        data-testid="admin-wallpaper-title-input"
                        value={backdrop.wallpaperTitleText ?? ""}
                        onChange={(e) =>
                          patchBackdrop(
                            { wallpaperTitleText: e.target.value },
                            true
                          )
                        }
                        placeholder="Maki Cat"
                        className={INPUT_CLASS}
                      />
                    </div>

                    <div>
                      <p className="mb-2 text-xs font-bold text-[var(--fg-secondary)]">
                        居中主标题字体
                      </p>
                      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                        {WALLPAPER_FONT_PRESETS.map((font) => {
                          const active = backdrop.wallpaperTitleFont === font.id;
                          return (
                            <button
                              key={font.id}
                              type="button"
                              data-testid={`admin-wallpaper-font-${font.id}`}
                              onClick={() =>
                                patchBackdrop({ wallpaperTitleFont: font.id })
                              }
                              className={`flex flex-col justify-between rounded-2xl border p-3 text-left transition ${
                                active
                                  ? "border-sky-400 bg-sky-500/12 ring-2 ring-sky-400/35"
                                  : "border-sky-300/30 bg-white/55 hover:border-sky-400/60 dark:bg-slate-900/45"
                              }`}
                            >
                              <div className="flex items-center justify-between gap-1">
                                <span className="text-xs font-extrabold text-[var(--fg-primary)]">
                                  {font.name}
                                </span>
                                {active && (
                                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-sky-500" />
                                )}
                              </div>
                              <div
                                className={`my-2 truncate text-lg text-[var(--fg-primary)] ${font.className}`}
                              >
                                {titlePreview.full}
                              </div>
                              <p className="text-[10px] leading-snug text-[var(--fg-muted)]">
                                {font.description}
                              </p>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Subtitle Font + Custom Rolling Lines */}
                    <div className="space-y-2.5 rounded-2xl border border-sky-300/30 bg-white/45 p-3.5 dark:bg-slate-900/40">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[var(--fg-secondary)]">
                          下方滚动短句字体
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {WALLPAPER_FONT_PRESETS.map((font) => {
                            const active =
                              (backdrop.wallpaperSubtitleFont || "wenkai") ===
                              font.id;
                            return (
                              <button
                                key={font.id}
                                type="button"
                                data-testid={`admin-wallpaper-subfont-${font.id}`}
                                onClick={() =>
                                  patchBackdrop({
                                    wallpaperSubtitleFont: font.id,
                                  })
                                }
                                className={`rounded-lg border px-2 py-1 text-[11px] font-bold transition ${
                                  active
                                    ? "border-sky-400 bg-sky-500/18 text-sky-700 dark:text-sky-200"
                                    : "border-sky-300/30 bg-white/60 text-[var(--fg-secondary)] hover:border-sky-400/60 dark:bg-slate-900/50"
                                }`}
                              >
                                {font.name}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div>
                        <span className="mb-1.5 block text-xs font-bold text-[var(--fg-secondary)]">
                          下方短句创意动效
                        </span>
                        <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-3">
                          {WALLPAPER_SUBTITLE_EFFECTS.map((ef) => {
                            const active =
                              (backdrop.wallpaperSubtitleEffect || "wave") ===
                              ef.id;
                            return (
                              <button
                                key={ef.id}
                                type="button"
                                data-testid={`admin-wallpaper-subeffect-${ef.id}`}
                                onClick={() =>
                                  patchBackdrop({
                                    wallpaperSubtitleEffect: ef.id,
                                  })
                                }
                                className={`rounded-xl border px-2.5 py-2 text-left transition ${
                                  active
                                    ? "border-sky-400 bg-sky-500/16 text-sky-700 ring-1 ring-sky-400/35 dark:text-sky-200"
                                    : "border-sky-300/30 bg-white/60 text-[var(--fg-secondary)] hover:border-sky-400/60 dark:bg-slate-900/50"
                                }`}
                              >
                                <div className="text-[11px] font-extrabold">
                                  {ef.name}
                                </div>
                                <div className="mt-0.5 text-[10px] text-[var(--fg-muted)]">
                                  {ef.desc}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div>
                        <label className={LABEL_CLASS}>
                          下方自定义滚动内容（一行一条，多条自动轮播切换，点击短句也可手动切下一句；留空使用默认冬日短句）
                        </label>
                        <textarea
                          rows={3}
                          data-testid="admin-wallpaper-subtitle-input"
                          value={(backdrop.wallpaperSubtitleLines || []).join(
                            "\n"
                          )}
                          onChange={(e) =>
                            patchBackdrop(
                              {
                                wallpaperSubtitleLines:
                                  e.target.value.split(/\r?\n/),
                              },
                              true
                            )
                          }
                          placeholder={
                            "在飘雪的蓝调时光里，收藏生活碎片与二次元星光\n隔窗听雪，白银静谧，愿与你的每次相遇都开心喵"
                          }
                          className={INPUT_CLASS}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* 2) Site Mascot Manager */}
          {(() => {
            const mascot = settings.mascot || DEFAULT_MASCOT_SETTINGS;
            const previewImg =
              mascot.style === "custom" && mascot.customImage
                ? mascot.customImage
                : "/images/maki-dragon-idle.png";
            return (
              <div
                id="admin-mascot-section"
                className="ice-glass space-y-4 rounded-[2rem] p-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="flex items-center gap-2 text-base font-extrabold text-[var(--fg-primary)]">
                      <Bot className="h-4 w-4 text-sky-500" />
                      <span>看板娘管理（形象立绘 · 开关位置 · 专属互动台词）</span>
                    </h2>
                    <p className="mt-0.5 text-xs text-[var(--fg-muted)]">
                      支持一键开关、切换内置 8 表情雪龙娘或上传自定义透明底立绘，并自由调节停靠位置、大小与摸头台词。
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => updateMascotField("enabled", !mascot.enabled)}
                    className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
                      mascot.enabled
                        ? "border-emerald-400/55 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                        : "border-slate-400/40 bg-slate-500/12 text-[var(--fg-muted)]"
                    }`}
                  >
                    <span
                      className={`h-2 w-2 rounded-full ${
                        mascot.enabled ? "bg-emerald-500" : "bg-slate-400"
                      }`}
                    />
                    <span>{mascot.enabled ? "全站展示中（点击隐藏）" : "已隐藏看板娘（点击开启）"}</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                  {/* Live Visual Preview Card */}
                  <div className="flex flex-col items-center justify-between rounded-2xl border border-sky-300/35 bg-white/50 p-4 text-center lg:col-span-4 dark:bg-slate-900/45">
                    <div className="w-full text-left">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-500/12 px-2.5 py-0.5 font-mono text-[10px] font-bold text-sky-700 dark:text-sky-200">
                        LIVE PREVIEW · {mascot.enabled ? "ACTIVE" : "HIDDEN"}
                      </span>
                    </div>

                    <div className="my-3 flex flex-col items-center">
                      <div className="mb-2 max-w-[220px] rounded-2xl border border-sky-200/80 bg-white/95 px-3 py-2 text-left text-[11px] leading-relaxed text-slate-700 shadow-sm dark:border-sky-300/30 dark:bg-slate-900/90 dark:text-sky-100">
                        <p className="font-mono text-[9px] font-bold tracking-[0.14em] text-sky-600 dark:text-sky-300">
                          {mascot.name}
                        </p>
                        <p className="mt-0.5 line-clamp-2">
                          {mascot.welcomeMessage}
                        </p>
                      </div>
                      <div
                        className={`relative flex items-end justify-center transition-opacity ${
                          mascot.enabled ? "opacity-100" : "opacity-35 grayscale"
                        } ${
                          mascot.scale === "sm"
                            ? "h-28 w-28"
                            : mascot.scale === "lg"
                              ? "h-40 w-40"
                              : "h-34 w-34"
                        }`}
                      >
                        <img
                          src={getOptimizedImageUrl(previewImg, 480, 86)}
                          alt={mascot.name}
                          className="h-full w-full object-contain object-bottom drop-shadow-md"
                        />
                      </div>
                    </div>

                    <div className="flex w-full flex-wrap items-center justify-center gap-1.5 text-[10px] font-semibold text-[var(--fg-muted)]">
                      <span className="rounded-lg bg-sky-500/10 px-2 py-0.5">
                        {mascot.style === "dragon" ? "内置 8 表情雪龙娘" : "自定义立绘"}
                      </span>
                      <span className="rounded-lg bg-sky-500/10 px-2 py-0.5">
                        {mascot.position === "right" ? "右下角" : "左下角"}
                      </span>
                      <span className="rounded-lg bg-sky-500/10 px-2 py-0.5">
                        尺寸 {mascot.scale.toUpperCase()}
                      </span>
                    </div>
                  </div>

                  {/* Mascot Controls */}
                  <div className="space-y-3.5 lg:col-span-8">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label className={LABEL_CLASS}>看板娘名称</label>
                        <input
                          value={mascot.name}
                          onChange={(e) =>
                            updateMascotField("name", e.target.value)
                          }
                          placeholder="Maki 雪龙娘"
                          className={INPUT_CLASS}
                        />
                      </div>

                      <div>
                        <label className={LABEL_CLASS}>看板娘形象模式</label>
                        <div className="grid grid-cols-2 gap-2">
                          {(
                            [
                              { id: "dragon", label: "内置 8 表情雪龙娘" },
                              { id: "custom", label: "自定义立绘图片" },
                            ] as const
                          ).map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => updateMascotField("style", opt.id)}
                              className={`rounded-xl border px-2.5 py-2 text-xs font-bold transition ${
                                mascot.style === opt.id
                                  ? "border-sky-400 bg-sky-500/18 text-sky-700 dark:text-sky-200"
                                  : "border-sky-300/35 bg-white/55 text-[var(--fg-secondary)] dark:bg-slate-900/45"
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    {mascot.style === "custom" && (
                      <div className="rounded-2xl border border-sky-300/35 bg-white/45 p-3.5 dark:bg-slate-900/40">
                        <div className="mb-1.5 flex items-center justify-between gap-2">
                          <label className="text-xs font-bold text-[var(--fg-secondary)]">
                            自定义立绘 / 形象图地址（推荐透明底 PNG / WebP / GIF）
                          </label>
                          <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-sky-500/15 px-2.5 py-1 text-xs font-bold text-sky-700 transition hover:bg-sky-500/25 dark:text-sky-200">
                            <Upload className="h-3 w-3" />
                            <span>{uploading ? "上传中..." : "上传本地立绘"}</span>
                            <input
                              type="file"
                              accept="image/*,.png,.webp,.gif"
                              disabled={uploading}
                              className="hidden"
                              onChange={(e) => {
                                if (e.target.files?.[0]) {
                                  void uploadBatchFiles(
                                    [e.target.files[0]],
                                    (urls) => {
                                      if (urls[0]) {
                                        updateMascotField("customImage", urls[0]);
                                      }
                                    }
                                  );
                                  e.target.value = "";
                                }
                              }}
                            />
                          </label>
                        </div>
                        <input
                          value={mascot.customImage}
                          onChange={(e) =>
                            updateMascotField("customImage", e.target.value)
                          }
                          placeholder="/uploads/... 或 /images/maki-dragon-idle.png"
                          className={`${INPUT_CLASS} font-mono text-xs`}
                        />
                      </div>
                    )}

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <div>
                        <label className={LABEL_CLASS}>停靠位置</label>
                        <div className="grid grid-cols-2 gap-1.5">
                          {(
                            [
                              { id: "left", label: "左下角" },
                              { id: "right", label: "右下角" },
                            ] as const
                          ).map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() =>
                                updateMascotField("position", opt.id)
                              }
                              className={`rounded-xl border px-2 py-2 text-xs font-bold transition ${
                                mascot.position === opt.id
                                  ? "border-sky-400 bg-sky-500/18 text-sky-700 dark:text-sky-200"
                                  : "border-sky-300/35 bg-white/55 text-[var(--fg-secondary)] dark:bg-slate-900/45"
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <label className={LABEL_CLASS}>立绘尺寸</label>
                        <div className="grid grid-cols-3 gap-1.5">
                          {(
                            [
                              { id: "sm", label: "精巧" },
                              { id: "md", label: "标准" },
                              { id: "lg", label: "大号" },
                            ] as const
                          ).map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => updateMascotField("scale", opt.id)}
                              className={`rounded-xl border px-2 py-2 text-xs font-bold transition ${
                                mascot.scale === opt.id
                                  ? "border-sky-400 bg-sky-500/18 text-sky-700 dark:text-sky-200"
                                  : "border-sky-300/35 bg-white/55 text-[var(--fg-secondary)] dark:bg-slate-900/45"
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <label className={LABEL_CLASS}>首次访问默认状态</label>
                        <div className="grid grid-cols-2 gap-1.5">
                          {(
                            [
                              { val: false, label: "默认展开" },
                              { val: true, label: "默认收起" },
                            ] as const
                          ).map((opt) => (
                            <button
                              key={String(opt.val)}
                              type="button"
                              onClick={() =>
                                updateMascotField("defaultCollapsed", opt.val)
                              }
                              className={`rounded-xl border px-2 py-2 text-xs font-bold transition ${
                                mascot.defaultCollapsed === opt.val
                                  ? "border-sky-400 bg-sky-500/18 text-sky-700 dark:text-sky-200"
                                  : "border-sky-300/35 bg-white/55 text-[var(--fg-secondary)] dark:bg-slate-900/45"
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className={LABEL_CLASS}>首页默认问候语</label>
                      <input
                        value={mascot.welcomeMessage}
                        onChange={(e) =>
                          updateMascotField("welcomeMessage", e.target.value)
                        }
                        placeholder="欢迎来到 Maki Cat の小破站！今天也要开开心心哒 ❄️"
                        className={INPUT_CLASS}
                      />
                    </div>

                    <div>
                      <label className={LABEL_CLASS}>
                        自定义摸头互动台词（一行一条，留空则使用内置 8 表情台词库）
                      </label>
                      <textarea
                        rows={3}
                        value={mascot.customLines.join("\n")}
                        onChange={(e) =>
                          updateMascotField(
                            "customLines",
                            e.target.value.split(/\r?\n/)
                          )
                        }
                        placeholder={"示例：\n今天也要元气满满哦～\n别老戳我呆毛啦！"}
                        className={INPUT_CLASS}
                      />
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* 3) Hero Paper Plane Manager */}
          {(() => {
            const plane = settings.paperPlane || DEFAULT_PAPER_PLANE_SETTINGS;
            return (
              <div
                id="admin-paper-plane-section"
                className="ice-glass space-y-4 rounded-[2rem] p-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="flex items-center gap-2 text-base font-extrabold text-[var(--fg-primary)]">
                      <Send className="h-4 w-4 text-sky-500" />
                      <span>首页纸飞机管理（模型样式 · 创意拖尾 · 速度与小纸条）</span>
                    </h2>
                    <p className="mt-0.5 text-xs text-[var(--fg-muted)]">
                      控制首页空中掠过的折纸飞机：支持一键开关、切换 3 款精修模型与 4 种拖尾模式（彗星冰晶 / 花瓣风羽 / 星轨音符 / 纯净无尾），以及定制接住飞机后弹出的冬日小纸条。
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      updatePaperPlaneField("enabled", !plane.enabled)
                    }
                    className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
                      plane.enabled
                        ? "border-emerald-400/55 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                        : "border-slate-400/40 bg-slate-500/12 text-[var(--fg-muted)]"
                    }`}
                  >
                    <span
                      className={`h-2 w-2 rounded-full ${
                        plane.enabled ? "bg-emerald-500" : "bg-slate-400"
                      }`}
                    />
                    <span>
                      {plane.enabled
                        ? "首页飞行中（点击关闭）"
                        : "已关闭纸飞机（点击开启）"}
                    </span>
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                  {/* Live Paper Plane + Contrail Preview Stage */}
                  <div className="relative flex flex-col justify-between overflow-hidden rounded-2xl border border-sky-300/35 bg-gradient-to-br from-[#0f294d] via-[#1c4678] to-[#2e6aa4] p-4 text-white lg:col-span-4">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-0.5 font-mono text-[10px] font-bold tracking-wider text-sky-100 backdrop-blur-sm">
                        FLIGHT PREVIEW · {plane.enabled ? "ON" : "OFF"}
                      </span>
                      <span className="font-mono text-[10px] text-sky-200/80">
                        {plane.intervalSeconds}s / 趟
                      </span>
                    </div>

                    <div
                      className={`relative my-6 flex h-28 items-center justify-center transition-opacity ${
                        plane.enabled ? "opacity-100" : "opacity-30 grayscale"
                      }`}
                    >
                      {/* Stylized Miniature Creative Contrail Preview */}
                      <svg
                        viewBox="0 0 260 90"
                        className="pointer-events-none absolute inset-0 h-full w-full"
                        fill="none"
                      >
                        <defs>
                          <linearGradient
                            id="adminTrailGrad"
                            x1="12"
                            y1="72"
                            x2="178"
                            y2="42"
                            gradientUnits="userSpaceOnUse"
                          >
                            <stop
                              offset="0%"
                              stopColor={
                                plane.trailStyle === "stardust"
                                  ? "#c084fc"
                                  : plane.trailStyle === "petals"
                                    ? "#f9a8d4"
                                    : "#38bdf8"
                              }
                              stopOpacity="0"
                            />
                            <stop
                              offset="55%"
                              stopColor={
                                plane.trailStyle === "stardust"
                                  ? "#67e8f9"
                                  : plane.trailStyle === "petals"
                                    ? "#fbcfe8"
                                    : "#bae6fd"
                              }
                              stopOpacity="0.62"
                            />
                            <stop
                              offset="100%"
                              stopColor="#ffffff"
                              stopOpacity="0.96"
                            />
                          </linearGradient>
                        </defs>

                        {plane.trailStyle === "none" ? null : plane.trailStyle === "petals" ? (
                          <>
                            {/* Airy wind breeze + drifting sakura/snow petals */}
                            <path
                              d="M 18 70 Q 88 76, 174 44"
                              stroke="url(#adminTrailGrad)"
                              strokeWidth="3.2"
                              strokeLinecap="round"
                              opacity="0.48"
                            />
                            <ellipse cx="44" cy="70" rx="5.5" ry="3.2" transform="rotate(-24 44 70)" fill="#fbcfe8" opacity="0.88" />
                            <ellipse cx="76" cy="61" rx="4.8" ry="2.6" transform="rotate(28 76 61)" fill="#ffffff" opacity="0.92" />
                            <ellipse cx="104" cy="72" rx="5.2" ry="3" transform="rotate(-18 104 72)" fill="#f9a8d4" opacity="0.9" />
                            <ellipse cx="132" cy="54" rx="4.5" ry="2.5" transform="rotate(20 132 54)" fill="#e0f2fe" opacity="0.94" />
                            <ellipse cx="152" cy="62" rx="4.2" ry="2.4" transform="rotate(-32 152 62)" fill="#fbcfe8" opacity="0.95" />
                            <circle cx="92" cy="66" r="1.8" fill="#ffffff" opacity="0.8" />
                          </>
                        ) : plane.trailStyle === "stardust" ? (
                          <>
                            {/* Constellation starlight filament + gold nodes + tiny musical notes */}
                            <path
                              d="M 16 70 Q 86 77, 174 44"
                              stroke="url(#adminTrailGrad)"
                              strokeWidth="6.5"
                              strokeLinecap="round"
                              opacity="0.4"
                            />
                            <path
                              d="M 20 70 Q 86 77, 174 44"
                              stroke="#ffffff"
                              strokeWidth="1.6"
                              strokeLinecap="round"
                              opacity="0.86"
                            />
                            <circle cx="52" cy="71" r="2.2" fill="#fef08a" opacity="0.9" />
                            <circle cx="98" cy="67" r="2.6" fill="#67e8f9" opacity="0.95" />
                            <circle cx="144" cy="55" r="2.4" fill="#fef08a" opacity="0.95" />
                            <text x="68" y="59" fill="#fef08a" fontSize="13" opacity="0.92">♪</text>
                            <text x="118" y="48" fill="#f9a8d4" fontSize="11" opacity="0.92">✦</text>
                            <text x="148" y="72" fill="#67e8f9" fontSize="12" opacity="0.88">♪</text>
                          </>
                        ) : (
                          <>
                            {/* Shinkai Comet Plume: true tapered ice wedge + crystal shards */}
                            <path
                              d="M 12 71 Q 88 79, 174 37 L 176 49 Q 88 83, 12 71 Z"
                              fill="url(#adminTrailGrad)"
                              opacity="0.52"
                            />
                            <path
                              d="M 38 71 Q 102 74, 175 41.5 L 175.5 45.5 Q 102 76, 38 71 Z"
                              fill="#ffffff"
                              opacity="0.92"
                            />
                            <path d="M88 57 L89.2 60.8 L93 62 L89.2 63.2 L88 67 L86.8 63.2 L83 62 L86.8 60.8 Z" fill="#ffffff" opacity="0.95" />
                            <path d="M132 45 L132.9 47.6 L135.5 48.5 L132.9 49.4 L132 52 L131.1 49.4 L128.5 48.5 L131.1 47.6 Z" fill="#bae6fd" opacity="0.92" />
                            <circle cx="62" cy="75" r="1.8" fill="#e0f2fe" opacity="0.82" />
                            <circle cx="116" cy="68" r="2.2" fill="#ffffff" opacity="0.85" />
                          </>
                        )}
                      </svg>

                      <div
                        className="relative z-10 translate-x-10 -translate-y-1 -rotate-[12deg] transition-transform duration-300"
                        style={{
                          transform: `translate(40px, -4px) rotate(-12deg) scale(${
                            plane.scale === "sm"
                              ? 0.88
                              : plane.scale === "lg"
                                ? 1.18
                                : 1.02
                          })`,
                        }}
                      >
                        <PaperPlaneSvg
                          model={plane.model}
                          className="h-12 w-[78px]"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-center gap-1.5 text-[10px] font-semibold text-sky-100/90">
                      <span className="rounded-lg bg-white/15 px-2 py-0.5 backdrop-blur-sm">
                        {plane.model === "crystal"
                          ? "棱镜冰晶翼"
                          : plane.model === "sakura"
                            ? "樱雪信笺机"
                            : "冰晶经典折纸"}
                      </span>
                      <span className="rounded-lg bg-white/15 px-2 py-0.5 backdrop-blur-sm">
                        {plane.trailStyle === "none"
                          ? "纯净无尾"
                          : plane.trailStyle === "petals"
                            ? "花瓣风羽尾"
                            : plane.trailStyle === "stardust"
                              ? "星轨音符尾"
                              : "彗星冰晶尾"}
                      </span>
                      <span className="rounded-lg bg-white/15 px-2 py-0.5 backdrop-blur-sm">
                        {plane.speed === "slow"
                          ? "悠缓"
                          : plane.speed === "fast"
                            ? "疾风"
                            : "标准速度"}
                      </span>
                    </div>
                  </div>

                  {/* Paper Plane Controls */}
                  <div className="space-y-3.5 lg:col-span-8">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label className={LABEL_CLASS}>纸飞机模型</label>
                        <div className="grid grid-cols-3 gap-1.5">
                          {(
                            [
                              { id: "origami", label: "冰晶折纸" },
                              { id: "crystal", label: "棱镜冰翼" },
                              { id: "sakura", label: "樱雪信笺" },
                            ] as const
                          ).map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() =>
                                updatePaperPlaneField("model", opt.id)
                              }
                              className={`rounded-xl border px-2 py-2 text-xs font-bold transition ${
                                plane.model === opt.id
                                  ? "border-sky-400 bg-sky-500/18 text-sky-700 dark:text-sky-200"
                                  : "border-sky-300/35 bg-white/55 text-[var(--fg-secondary)] dark:bg-slate-900/45"
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <label className={LABEL_CLASS}>创意拖尾特效</label>
                        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                          {(
                            [
                              { id: "comet", label: "彗星冰晶" },
                              { id: "petals", label: "花瓣风羽" },
                              { id: "stardust", label: "星轨音符" },
                              { id: "none", label: "纯净无尾" },
                            ] as const
                          ).map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() =>
                                updatePaperPlaneField("trailStyle", opt.id)
                              }
                              className={`rounded-xl border px-2 py-2 text-xs font-bold transition ${
                                plane.trailStyle === opt.id
                                  ? "border-sky-400 bg-sky-500/18 text-sky-700 dark:text-sky-200"
                                  : "border-sky-300/35 bg-white/55 text-[var(--fg-secondary)] dark:bg-slate-900/45"
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <div>
                        <label className={LABEL_CLASS}>飞行速度</label>
                        <div className="grid grid-cols-3 gap-1.5">
                          {(
                            [
                              { id: "slow", label: "悠缓" },
                              { id: "normal", label: "标准" },
                              { id: "fast", label: "疾风" },
                            ] as const
                          ).map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() =>
                                updatePaperPlaneField("speed", opt.id)
                              }
                              className={`rounded-xl border px-2 py-2 text-xs font-bold transition ${
                                plane.speed === opt.id
                                  ? "border-sky-400 bg-sky-500/18 text-sky-700 dark:text-sky-200"
                                  : "border-sky-300/35 bg-white/55 text-[var(--fg-secondary)] dark:bg-slate-900/45"
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <label className={LABEL_CLASS}>机体尺寸</label>
                        <div className="grid grid-cols-3 gap-1.5">
                          {(
                            [
                              { id: "sm", label: "精巧" },
                              { id: "md", label: "标准" },
                              { id: "lg", label: "醒目" },
                            ] as const
                          ).map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() =>
                                updatePaperPlaneField("scale", opt.id)
                              }
                              className={`rounded-xl border px-2 py-2 text-xs font-bold transition ${
                                plane.scale === opt.id
                                  ? "border-sky-400 bg-sky-500/18 text-sky-700 dark:text-sky-200"
                                  : "border-sky-300/35 bg-white/55 text-[var(--fg-secondary)] dark:bg-slate-900/45"
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <label className={LABEL_CLASS}>
                          起飞间隔（{plane.intervalSeconds} 秒）
                        </label>
                        <div className="flex h-[34px] items-center gap-2 rounded-xl border border-sky-300/35 bg-white/55 px-3 dark:bg-slate-900/45">
                          <input
                            type="range"
                            min={4}
                            max={30}
                            step={1}
                            value={plane.intervalSeconds}
                            onChange={(e) =>
                              updatePaperPlaneField(
                                "intervalSeconds",
                                Number(e.target.value)
                              )
                            }
                            className="w-full accent-sky-500"
                          />
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className={LABEL_CLASS}>
                        点击接住后弹出的小纸条台词（一行一条，留空使用内置 6 条冬日来信）
                      </label>
                      <textarea
                        rows={3}
                        value={plane.messages.join("\n")}
                        onChange={(e) =>
                          updatePaperPlaneField(
                            "messages",
                            e.target.value.split(/\r?\n/)
                          )
                        }
                        placeholder={"示例：\n折一架蓝调纸飞机，飞向下一站星光 ✦\n捕捉到一封冬日来信 · 今日幸运值 +1"}
                        className={INPUT_CLASS}
                      />
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* 4) Homepage Time-of-Day Greeting & Atmosphere Config */}
          {(() => {
            const greet = settings.greetings || DEFAULT_GREETING_SETTINGS;
            return (
              <div
                id="admin-greetings-section"
                className="ice-glass space-y-4 rounded-[2rem] p-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="flex items-center gap-2 text-base font-extrabold text-[var(--fg-primary)]">
                      <Sparkles className="h-4 w-4 text-sky-500" />
                      <span>首页时段问候与深夜气氛（主标题 + 时钟双联动）</span>
                    </h2>
                    <p className="mt-0.5 text-xs text-[var(--fg-muted)]">
                      根据访客本地时间自动切换「早安 / 上午好 / 午安 / 下午好 / 晚上好 / 该睡觉了」文案与光点色调，并在深夜时段于时钟旁点亮轻柔睡眠提醒。
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => updateGreetingField("enabled", !greet.enabled)}
                    className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
                      greet.enabled
                        ? "border-emerald-400/55 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                        : "border-slate-400/40 bg-slate-500/12 text-[var(--fg-muted)]"
                    }`}
                  >
                    <span
                      className={`h-2 w-2 rounded-full ${
                        greet.enabled ? "bg-emerald-500" : "bg-slate-400"
                      }`}
                    />
                    <span>
                      {greet.enabled
                        ? "时段问候已开启（点击关闭）"
                        : "已关闭时段问候（点击开启）"}
                    </span>
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  <div>
                    <label className={LABEL_CLASS}>清晨（05:00 – 08:59）</label>
                    <input
                      value={greet.dawn}
                      onChange={(e) =>
                        updateGreetingField("dawn", e.target.value)
                      }
                      className={`${INPUT_CLASS} text-xs`}
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLASS}>上午（09:00 – 11:59）</label>
                    <input
                      value={greet.morning}
                      onChange={(e) =>
                        updateGreetingField("morning", e.target.value)
                      }
                      className={`${INPUT_CLASS} text-xs`}
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLASS}>中午（12:00 – 13:59）</label>
                    <input
                      value={greet.noon}
                      onChange={(e) =>
                        updateGreetingField("noon", e.target.value)
                      }
                      className={`${INPUT_CLASS} text-xs`}
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLASS}>下午（14:00 – 17:59）</label>
                    <input
                      value={greet.afternoon}
                      onChange={(e) =>
                        updateGreetingField("afternoon", e.target.value)
                      }
                      className={`${INPUT_CLASS} text-xs`}
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLASS}>傍晚/夜间（18:00 – 22:59）</label>
                    <input
                      value={greet.evening}
                      onChange={(e) =>
                        updateGreetingField("evening", e.target.value)
                      }
                      className={`${INPUT_CLASS} text-xs`}
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLASS}>深夜（23:00 – 04:59）</label>
                    <input
                      value={greet.lateNight}
                      onChange={(e) =>
                        updateGreetingField("lateNight", e.target.value)
                      }
                      className={`${INPUT_CLASS} text-xs`}
                    />
                  </div>
                </div>

                <div className="max-w-sm">
                  <label className={LABEL_CLASS}>
                    深夜时钟旁提醒徽章文案（23:00 – 04:59 自动点亮）
                  </label>
                  <input
                    value={greet.sleepReminder}
                    onChange={(e) =>
                      updateGreetingField("sleepReminder", e.target.value)
                    }
                    placeholder="该睡觉啦"
                    className={`${INPUT_CLASS} text-xs`}
                  />
                </div>
              </div>
            );
          })()}

          {/* Homepage Mid-Page Astral Magic Quote Card Customizer */}
          {(() => {
            const mq = settings.magicQuote || DEFAULT_MAGIC_QUOTE_SETTINGS;
            return (
              <div
                id="admin-magic-quote-section"
                className="ice-glass space-y-4 rounded-[2rem] p-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="flex items-center gap-2 text-base font-extrabold text-[var(--fg-primary)]">
                      <Sparkles className="h-4 w-4 text-sky-500" />
                      <span>首页星霜魔法阵语录卡片（中段互动横幅）</span>
                    </h2>
                    <p className="mt-0.5 text-xs text-[var(--fg-muted)]">
                      自定义首页中段带旋转魔法阵与星尘特效的语录卡片文案（三行自由编辑，可留空隐藏某一行，也可一键开关整张卡片）。
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setSettings((prev) =>
                          prev
                            ? {
                                ...prev,
                                magicQuote: {
                                  ...DEFAULT_MAGIC_QUOTE_SETTINGS,
                                  enabled: mq.enabled,
                                },
                              }
                            : prev
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-xl border border-sky-300/40 bg-white/55 px-3 py-1.5 text-xs font-semibold text-[var(--fg-secondary)] transition hover:border-sky-400 hover:text-sky-600 dark:bg-slate-900/45 dark:hover:text-sky-300"
                    >
                      恢复默认文案
                    </button>

                    <button
                      type="button"
                      data-testid="admin-magic-quote-toggle"
                      onClick={() =>
                        updateMagicQuoteField("enabled", !mq.enabled)
                      }
                      className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                        mq.enabled
                          ? "border-emerald-400/50 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                          : "border-slate-300/50 bg-white/50 text-[var(--fg-muted)] dark:bg-slate-900/40"
                      }`}
                    >
                      <span
                        className={`h-2 w-2 rounded-full ${
                          mq.enabled ? "bg-emerald-500" : "bg-slate-400"
                        }`}
                      />
                      <span>
                        {mq.enabled
                          ? "语录卡片已开启（点击隐藏）"
                          : "已隐藏语录卡片（点击开启）"}
                      </span>
                    </button>
                  </div>
                </div>

                {/* Live Preview */}
                <div
                  data-testid="admin-magic-quote-preview"
                  className={`rounded-2xl border border-sky-300/35 bg-white/55 px-5 py-4 transition dark:bg-slate-900/45 ${
                    mq.enabled ? "opacity-100" : "opacity-50"
                  }`}
                >
                  <div className="mb-2 font-mono text-[10px] font-bold tracking-[0.18em] text-sky-600/80 dark:text-sky-300/80">
                    LIVE QUOTE PREVIEW
                  </div>
                  <div className="space-y-1.5">
                    {mq.line1 && (
                      <p className="text-xs font-medium text-[var(--fg-secondary)] sm:text-sm">
                        {mq.line1}
                      </p>
                    )}
                    {mq.line2 && (
                      <p className="text-xs font-medium text-[var(--fg-secondary)] sm:text-sm">
                        {mq.line2}
                      </p>
                    )}
                    {(mq.punchlinePrefix || mq.punchlineHighlight) && (
                      <p className="pt-0.5 text-sm font-semibold text-slate-900 sm:text-base dark:text-white">
                        <span>{mq.punchlinePrefix}</span>
                        <span className="bg-gradient-to-r from-sky-600 via-indigo-500 to-sky-500 bg-clip-text text-transparent dark:from-sky-300 dark:via-violet-300 dark:to-cyan-200">
                          {mq.punchlineHighlight}
                        </span>
                        <span className="ml-1 text-xs text-amber-400">✦</span>
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label className={LABEL_CLASS}>第一行文案（可留空）</label>
                    <input
                      type="text"
                      maxLength={120}
                      data-testid="admin-magic-quote-line1"
                      value={mq.line1}
                      onChange={(e) =>
                        updateMagicQuoteField("line1", e.target.value)
                      }
                      placeholder={DEFAULT_MAGIC_QUOTE_SETTINGS.line1}
                      className={`${INPUT_CLASS} text-xs`}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className={LABEL_CLASS}>第二行文案（可留空）</label>
                    <input
                      type="text"
                      maxLength={120}
                      data-testid="admin-magic-quote-line2"
                      value={mq.line2}
                      onChange={(e) =>
                        updateMagicQuoteField("line2", e.target.value)
                      }
                      placeholder={DEFAULT_MAGIC_QUOTE_SETTINGS.line2}
                      className={`${INPUT_CLASS} text-xs`}
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLASS}>
                      第三行前半句（普通加粗色，可留空）
                    </label>
                    <input
                      type="text"
                      maxLength={48}
                      data-testid="admin-magic-quote-prefix"
                      value={mq.punchlinePrefix}
                      onChange={(e) =>
                        updateMagicQuoteField("punchlinePrefix", e.target.value)
                      }
                      placeholder={DEFAULT_MAGIC_QUOTE_SETTINGS.punchlinePrefix}
                      className={`${INPUT_CLASS} text-xs`}
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLASS}>
                      第三行高亮金句（冰蓝渐变高亮）
                    </label>
                    <input
                      type="text"
                      maxLength={120}
                      data-testid="admin-magic-quote-highlight"
                      value={mq.punchlineHighlight}
                      onChange={(e) =>
                        updateMagicQuoteField(
                          "punchlineHighlight",
                          e.target.value
                        )
                      }
                      placeholder={
                        DEFAULT_MAGIC_QUOTE_SETTINGS.punchlineHighlight
                      }
                      className={`${INPUT_CLASS} text-xs`}
                    />
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Homepage Dual Celestial Magic Circles Manager */}
          {(() => {
            const backdrop = settings.backdrop || DEFAULT_BACKDROP_SETTINGS;
            const mc: MagicCirclesSettings = normalizeMagicCirclesSettings(
              backdrop.magicCircles
            );
            const patchMagicCircles = (patch: Partial<MagicCirclesSettings>) => {
              patchBackdrop({
                magicCircles: {
                  ...mc,
                  ...patch,
                },
              });
            };
            return (
              <div
                id="admin-magic-circles-section"
                className="ice-glass space-y-4 rounded-[2rem] p-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="flex items-center gap-2 text-base font-extrabold text-[var(--fg-primary)]">
                      <Sparkles className="h-4 w-4 text-sky-500" />
                      <span>背景双魔法阵管理（右上主阵 · 左下副阵）</span>
                    </h2>
                    <p className="mt-0.5 text-xs text-[var(--fg-muted)]">
                      控制主页与全站背景的 2 个旋转星盘魔法阵：支持分别开关、切换阵型样式、调节尺寸、透明度与转速（点击立即实时预览，保存后全站生效）。
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        patchBackdrop({
                          magicCircles: { ...DEFAULT_MAGIC_CIRCLES_SETTINGS },
                        })
                      }
                      className="inline-flex items-center gap-1 rounded-xl border border-sky-300/40 bg-white/55 px-3 py-1.5 text-xs font-semibold text-[var(--fg-secondary)] transition hover:border-sky-400 hover:text-sky-600 dark:bg-slate-900/45 dark:hover:text-sky-300"
                    >
                      恢复默认
                    </button>

                    <button
                      type="button"
                      data-testid="admin-magic-circles-toggle"
                      onClick={() =>
                        patchMagicCircles({ enabled: !mc.enabled })
                      }
                      className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                        mc.enabled
                          ? "border-emerald-400/50 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                          : "border-slate-300/50 bg-white/50 text-[var(--fg-muted)] dark:bg-slate-900/40"
                      }`}
                    >
                      <span
                        className={`h-2 w-2 rounded-full ${
                          mc.enabled ? "bg-emerald-500" : "bg-slate-400"
                        }`}
                      />
                      <span>
                        {mc.enabled
                          ? "双魔法阵已开启（点击关闭）"
                          : "已关闭双魔法阵（点击开启）"}
                      </span>
                    </button>
                  </div>
                </div>

                {/* Individual Switches for Top-Right & Bottom-Left Magic Circles */}
                <div
                  className={`grid grid-cols-1 gap-3 sm:grid-cols-2 ${
                    mc.enabled ? "opacity-100" : "opacity-55"
                  }`}
                >
                  <button
                    type="button"
                    data-testid="admin-magic-circle-topright"
                    onClick={() =>
                      patchMagicCircles({
                        enabled: true,
                        showTopRight: !mc.showTopRight,
                      })
                    }
                    className={`flex items-center justify-between rounded-2xl border px-4 py-3 text-left transition ${
                      mc.enabled && mc.showTopRight
                        ? "border-sky-400/60 bg-sky-500/12 text-[var(--fg-primary)]"
                        : "border-sky-300/25 bg-white/45 text-[var(--fg-muted)] dark:bg-slate-900/40"
                    }`}
                  >
                    <div>
                      <p className="text-xs font-extrabold">右上角 · 主星盘魔法阵</p>
                      <p className="mt-0.5 text-[11px] opacity-80">
                        位于首页右上蓝调微光处的大型星盘法阵
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        mc.enabled && mc.showTopRight
                          ? "bg-sky-500 text-white"
                          : "bg-slate-400/25 text-[var(--fg-muted)]"
                      }`}
                    >
                      {mc.enabled && mc.showTopRight ? "显示" : "隐藏"}
                    </span>
                  </button>

                  <button
                    type="button"
                    data-testid="admin-magic-circle-bottomleft"
                    onClick={() =>
                      patchMagicCircles({
                        enabled: true,
                        showBottomLeft: !mc.showBottomLeft,
                      })
                    }
                    className={`flex items-center justify-between rounded-2xl border px-4 py-3 text-left transition ${
                      mc.enabled && mc.showBottomLeft
                        ? "border-sky-400/60 bg-sky-500/12 text-[var(--fg-primary)]"
                        : "border-sky-300/25 bg-white/45 text-[var(--fg-muted)] dark:bg-slate-900/40"
                    }`}
                  >
                    <div>
                      <p className="text-xs font-extrabold">左下角 · 副星盘魔法阵</p>
                      <p className="mt-0.5 text-[11px] opacity-80">
                        位于左下对角呼应的逆向旋转星盘法阵
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        mc.enabled && mc.showBottomLeft
                          ? "bg-sky-500 text-white"
                          : "bg-slate-400/25 text-[var(--fg-muted)]"
                      }`}
                    >
                      {mc.enabled && mc.showBottomLeft ? "显示" : "隐藏"}
                    </span>
                  </button>
                </div>

                {/* Style Selector */}
                <div
                  className={`space-y-3 ${
                    mc.enabled ? "opacity-100" : "opacity-55"
                  }`}
                >
                  <div>
                    <p className="mb-1.5 text-xs font-bold text-[var(--fg-secondary)]">
                      法阵几何样式
                    </p>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                      {MAGIC_CIRCLE_STYLES.map((st) => {
                        const active = mc.style === st.id;
                        return (
                          <button
                            key={st.id}
                            type="button"
                            data-testid={`admin-magic-circle-style-${st.id}`}
                            onClick={() =>
                              patchMagicCircles({ enabled: true, style: st.id })
                            }
                            className={`rounded-2xl border px-3.5 py-2.5 text-left transition ${
                              active
                                ? "border-sky-400 bg-sky-500/14 ring-1 ring-sky-400/35"
                                : "border-sky-300/30 bg-white/50 hover:border-sky-400/60 dark:bg-slate-900/45"
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-xs font-extrabold text-[var(--fg-primary)]">
                                {st.name}
                              </span>
                              {active && (
                                <CheckCircle2 className="h-3.5 w-3.5 text-sky-500" />
                              )}
                            </div>
                            <p className="mt-0.5 text-[10.5px] text-[var(--fg-muted)]">
                              {st.desc}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Size / Opacity / Speed Presets */}
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                    <div className="rounded-2xl border border-sky-300/25 bg-white/45 p-3 dark:bg-slate-900/40">
                      <p className="mb-2 text-[11px] font-bold text-[var(--fg-secondary)]">
                        尺寸比例（当前 {mc.scale.toFixed(1)}x）
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {[
                          { label: "小巧", val: 0.8 },
                          { label: "标准", val: 1 },
                          { label: "大气", val: 1.2 },
                        ].map((opt) => (
                          <button
                            key={opt.label}
                            type="button"
                            onClick={() =>
                              patchMagicCircles({ enabled: true, scale: opt.val })
                            }
                            className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${
                              Math.abs(mc.scale - opt.val) < 0.05
                                ? "border-sky-400 bg-sky-500/18 text-sky-700 dark:text-sky-200"
                                : "border-sky-300/30 bg-white/60 text-[var(--fg-secondary)] dark:bg-slate-900/50"
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="rounded-2xl border border-sky-300/25 bg-white/45 p-3 dark:bg-slate-900/40">
                      <p className="mb-2 text-[11px] font-bold text-[var(--fg-secondary)]">
                        线条透明度（当前 {Math.round(mc.opacity * 100)}%）
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {[
                          { label: "轻柔", val: 0.6 },
                          { label: "标准", val: 1 },
                          { label: "醒目", val: 1.35 },
                        ].map((opt) => (
                          <button
                            key={opt.label}
                            type="button"
                            onClick={() =>
                              patchMagicCircles({
                                enabled: true,
                                opacity: opt.val,
                              })
                            }
                            className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${
                              Math.abs(mc.opacity - opt.val) < 0.05
                                ? "border-sky-400 bg-sky-500/18 text-sky-700 dark:text-sky-200"
                                : "border-sky-300/30 bg-white/60 text-[var(--fg-secondary)] dark:bg-slate-900/50"
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="rounded-2xl border border-sky-300/25 bg-white/45 p-3 dark:bg-slate-900/40">
                      <p className="mb-2 text-[11px] font-bold text-[var(--fg-secondary)]">
                        旋转速度（当前 {mc.speed === 0 ? "静止" : `${mc.speed.toFixed(1)}x`}）
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {[
                          { label: "静止", val: 0 },
                          { label: "舒缓", val: 0.6 },
                          { label: "标准", val: 1 },
                          { label: "灵动", val: 1.6 },
                        ].map((opt) => (
                          <button
                            key={opt.label}
                            type="button"
                            onClick={() =>
                              patchMagicCircles({ enabled: true, speed: opt.val })
                            }
                            className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${
                              Math.abs(mc.speed - opt.val) < 0.05
                                ? "border-sky-400 bg-sky-500/18 text-sky-700 dark:text-sky-200"
                                : "border-sky-300/30 bg-white/60 text-[var(--fg-secondary)] dark:bg-slate-900/50"
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Homepage / Site Background Wallpapers Manager (Collapsible) */}
          <div
            id="admin-backgrounds-section"
            className="ice-glass space-y-4 rounded-[2rem] p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 text-base font-extrabold text-[var(--fg-primary)]">
                  <Sparkles className="h-4 w-4 text-sky-500" />
                  <span>
                    🖼️ 首页背景壁纸管理（时钟旁棱镜切换 · 共{" "}
                    {(settings.backgrounds || []).length} 张）
                  </span>
                </h2>
                <p className="mt-0.5 text-xs text-[var(--fg-muted)]">
                  支持多图上传、粘贴链接、调整顺序与取景焦点；第 1 张为默认首屏背景，保存后前台棱镜即刻同步并自动 WebP 极速加载。
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  data-testid="admin-backgrounds-collapse-btn"
                  aria-expanded={!backgroundsCollapsed}
                  onClick={() => setBackgroundsCollapsed((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-sky-300/45 bg-white/65 px-3 py-2 text-xs font-bold text-[var(--fg-primary)] transition hover:border-sky-400 hover:bg-white/90 dark:bg-slate-900/55 dark:hover:bg-slate-900/80"
                >
                  {backgroundsCollapsed ? (
                    <>
                      <ChevronDown className="h-3.5 w-3.5 text-sky-500" />
                      <span>
                        展开壁纸列表 ({(settings.backgrounds || []).length})
                      </span>
                    </>
                  ) : (
                    <>
                      <ChevronUp className="h-3.5 w-3.5 text-sky-500" />
                      <span>收起壁纸列表</span>
                    </>
                  )}
                </button>

                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-sky-400/50 bg-sky-500/12 px-3.5 py-2 text-xs font-bold text-sky-700 transition hover:bg-sky-500/20 dark:text-sky-200">
                  <ImagePlus className="h-3.5 w-3.5" />
                  <span>{uploading ? "上传中..." : "上传新壁纸"}</span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    disabled={uploading}
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files && e.target.files.length > 0) {
                        const files = Array.from(e.target.files);
                        const names = files.map((f) =>
                          f.name.replace(/\.[^.]+$/, "").slice(0, 24)
                        );
                        setBackgroundsCollapsed(false);
                        void uploadBatchFiles(files, (urls) => {
                          appendBackgroundScenes(
                            urls.map((u, idx) => ({
                              url: u,
                              title: names[idx] || undefined,
                            }))
                          );
                        });
                        e.target.value = "";
                      }
                    }}
                  />
                </label>

                <button
                  type="submit"
                  disabled={saving}
                  className="ice-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold disabled:opacity-50"
                >
                  {saving ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Save className="h-3.5 w-3.5" />
                  )}
                  保存壁纸与全部配置
                </button>
              </div>
            </div>

            {/* Compact Thumbnail Strip When Collapsed */}
            {backgroundsCollapsed ? (
              <div
                data-testid="admin-backgrounds-compact-strip"
                className="flex items-center gap-2.5 overflow-x-auto pb-1"
              >
                {(settings.backgrounds || []).map((bg, idx) => (
                  <button
                    key={bg.id}
                    type="button"
                    onClick={() => setBackgroundsCollapsed(false)}
                    title={`点击展开编辑：${bg.title}`}
                    className="group relative h-[64px] w-[112px] shrink-0 overflow-hidden rounded-xl border border-sky-300/35 bg-sky-100/40 text-left transition hover:-translate-y-0.5 hover:border-sky-400 dark:bg-slate-900/50"
                  >
                    <img
                      src={getOptimizedImageUrl(bg.url, 320, 75)}
                      alt={bg.title}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/15 to-transparent" />
                    <span className="absolute left-1.5 top-1 rounded-full bg-slate-950/65 px-1.5 py-0.5 font-mono text-[9px] font-bold text-sky-200">
                      {idx === 0
                        ? "★01"
                        : String(idx + 1).padStart(2, "0")}
                    </span>
                    <span className="absolute inset-x-1.5 bottom-1 truncate text-[10px] font-semibold text-white">
                      {bg.title}
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <>
                {/* Quick Add by URL */}
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                  <input
                    value={newBgTitle}
                    onChange={(e) => setNewBgTitle(e.target.value)}
                    placeholder="场景名称（如：冬日樱花雪）"
                    className={`${INPUT_CLASS} sm:col-span-4`}
                  />
                  <input
                    value={newBgUrl}
                    onChange={(e) => setNewBgUrl(e.target.value)}
                    placeholder="图片链接（/uploads/... /images/... 或 https://...）"
                    className={`${INPUT_CLASS} sm:col-span-6`}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const u = newBgUrl.trim();
                      if (!u) return;
                      appendBackgroundScenes([
                        { url: u, title: newBgTitle.trim() || undefined },
                      ]);
                      setNewBgUrl("");
                      setNewBgTitle("");
                    }}
                    className="inline-flex items-center justify-center gap-1 rounded-xl border border-sky-400/50 bg-sky-500/15 px-3 py-2 text-xs font-bold text-sky-700 transition hover:bg-sky-500/25 sm:col-span-2 dark:text-sky-200"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    添加画布
                  </button>
                </div>

                {/* Wallpaper Cards Grid */}
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {(settings.backgrounds || []).map((bg, idx) => (
                <div
                  key={bg.id}
                  className="space-y-3 rounded-2xl border border-sky-300/35 bg-white/50 p-3.5 dark:bg-slate-900/45"
                >
                  <div className="relative aspect-[16/9] w-full overflow-hidden rounded-xl border border-sky-300/30 bg-sky-100/40 dark:bg-slate-900/60">
                    <CrystalImage
                      src={bg.url}
                      alt={bg.title}
                      thumbWidth={480}
                      quality={80}
                      zoomable
                      wrapperClassName="relative h-full w-full overflow-hidden"
                      className="h-full w-full object-cover"
                    />
                    <span className="pointer-events-none absolute left-2 top-2 rounded-full bg-slate-950/65 px-2.5 py-0.5 text-[10px] font-bold text-white backdrop-blur-md">
                      {idx === 0
                        ? "★ #01 默认首屏背景"
                        : `#${String(idx + 1).padStart(2, "0")} 棱镜画布`}
                    </span>
                    <div className="absolute right-2 top-2 flex items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveBackgroundScene(idx, -1)}
                        title="上移顺序"
                        className="rounded-lg bg-slate-950/60 p-1 text-white backdrop-blur-md transition hover:bg-sky-500/80 disabled:opacity-35"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === (settings.backgrounds || []).length - 1}
                        onClick={() => moveBackgroundScene(idx, 1)}
                        title="下移顺序"
                        className="rounded-lg bg-slate-950/60 p-1 text-white backdrop-blur-md transition hover:bg-sky-500/80 disabled:opacity-35"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeBackgroundScene(idx)}
                        title="删除这张壁纸"
                        className="rounded-lg bg-rose-500/80 p-1 text-white backdrop-blur-md transition hover:bg-rose-500"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className={LABEL_CLASS}>画布名称</label>
                      <input
                        value={bg.title}
                        onChange={(e) =>
                          updateBackgroundScene(idx, "title", e.target.value)
                        }
                        className={`${INPUT_CLASS} text-xs`}
                      />
                    </div>
                    <div>
                      <label className={LABEL_CLASS}>英文副标题</label>
                      <input
                        value={bg.subtitle}
                        onChange={(e) =>
                          updateBackgroundScene(idx, "subtitle", e.target.value)
                        }
                        className={`${INPUT_CLASS} text-xs`}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                    <div className="sm:col-span-8">
                      <label className={LABEL_CLASS}>图片地址（或右侧直接换图）</label>
                      <div className="flex gap-1.5">
                        <input
                          value={bg.url}
                          onChange={(e) =>
                            updateBackgroundScene(idx, "url", e.target.value)
                          }
                          className={`${INPUT_CLASS} font-mono text-[11px]`}
                        />
                        <label
                          title="上传本地图片替换"
                          className="flex shrink-0 cursor-pointer items-center rounded-xl border border-sky-300/45 bg-white/70 px-2.5 text-xs font-semibold text-sky-700 transition hover:border-sky-400 dark:bg-slate-900/60 dark:text-sky-200"
                        >
                          <Upload className="h-3.5 w-3.5" />
                          <input
                            type="file"
                            accept="image/*"
                            disabled={uploading}
                            className="hidden"
                            onChange={(e) => {
                              if (e.target.files?.[0]) {
                                void uploadBatchFiles([e.target.files[0]], (urls) => {
                                  if (urls[0]) {
                                    updateBackgroundScene(idx, "url", urls[0]);
                                  }
                                });
                                e.target.value = "";
                              }
                            }}
                          />
                        </label>
                      </div>
                    </div>

                    <div className="sm:col-span-4">
                      <label className={LABEL_CLASS}>取景焦点</label>
                      <select
                        value={bg.focalPoint || "50% 28%"}
                        onChange={(e) =>
                          updateBackgroundScene(
                            idx,
                            "focalPoint",
                            e.target.value
                          )
                        }
                        className={`${INPUT_CLASS} text-xs`}
                      >
                        <option value="50% 15%">偏顶天空</option>
                        <option value="50% 28%">中上构图</option>
                        <option value="50% 50%">正中构图</option>
                        <option value="50% 72%">偏下场景</option>
                      </select>
                    </div>
                  </div>
                </div>
              ))}
            </div>
              </>
            )}
          </div>

          {/* Author Profile & Site Tagline */}
          <div className="ice-glass space-y-4 rounded-[2rem] p-6">
            <h2 className="flex items-center gap-2 text-base font-extrabold text-[var(--fg-primary)]">
              <Settings className="h-4 w-4 text-sky-500" />
              <span>博主资料与站点文案（保存后全站即时生效）</span>
            </h2>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div>
                <label className={LABEL_CLASS}>博主昵称</label>
                <input
                  value={settings.authorName}
                  onChange={(e) =>
                    setSettings({ ...settings, authorName: e.target.value })
                  }
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Handle 标识</label>
                <input
                  value={settings.authorHandle}
                  onChange={(e) =>
                    setSettings({ ...settings, authorHandle: e.target.value })
                  }
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>角色头衔</label>
                <input
                  value={settings.authorRole}
                  onChange={(e) =>
                    setSettings({ ...settings, authorRole: e.target.value })
                  }
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>所在地点</label>
                <input
                  value={settings.authorLocation}
                  onChange={(e) =>
                    setSettings({ ...settings, authorLocation: e.target.value })
                  }
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>首页状态徽章（今日心情）</label>
                <input
                  value={settings.authorMood}
                  onChange={(e) =>
                    setSettings({ ...settings, authorMood: e.target.value })
                  }
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>联系邮箱 (mailto:...)</label>
                <input
                  value={settings.authorEmail}
                  onChange={(e) =>
                    setSettings({ ...settings, authorEmail: e.target.value })
                  }
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div>
              <label className={LABEL_CLASS}>首页主标语（Tagline）</label>
              <input
                value={settings.tagline}
                onChange={(e) =>
                  setSettings({ ...settings, tagline: e.target.value })
                }
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label className={LABEL_CLASS}>个人简介（Bio）</label>
              <textarea
                rows={3}
                value={settings.authorBio}
                onChange={(e) =>
                  setSettings({ ...settings, authorBio: e.target.value })
                }
                className={INPUT_CLASS}
              />
            </div>
          </div>

          {/* 4 Game UID Cards */}
          <div className="ice-glass space-y-4 rounded-[2rem] p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="flex items-center gap-2 text-base font-extrabold text-[var(--fg-primary)]">
                  <Gamepad2 className="h-4 w-4 text-pink-500" />
                  <span>二次元游戏 UID 名片配置（展示在「关于」页面）</span>
                </h2>
                <p className="text-xs text-[var(--fg-muted)]">
                  由后端持久化下发给所有访客，访客仅可一键复制，无法篡改你的 UID。
                </p>
              </div>
              <button
                type="submit"
                disabled={saving}
                className="ice-btn-primary inline-flex items-center gap-2 rounded-2xl px-5 py-2.5 text-sm font-bold disabled:opacity-50"
              >
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                保存全部配置
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {settings.gameUids.map((card, idx) => (
                <div
                  key={card.id}
                  className="space-y-3 rounded-2xl border border-sky-300/35 bg-white/45 p-4 dark:bg-slate-900/40"
                >
                  <div className="flex items-center gap-3">
                    <img
                      src={getOptimizedImageUrl(card.cover, 320, 78)}
                      alt={card.game}
                      loading="lazy"
                      decoding="async"
                      className="h-12 w-16 shrink-0 rounded-xl object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-extrabold text-[var(--fg-primary)]">
                        {card.game}
                      </p>
                      <p className="text-[11px] text-[var(--fg-muted)]">
                        {card.englishName}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className={LABEL_CLASS}>游戏 UID</label>
                      <input
                        value={card.uid}
                        onChange={(e) =>
                          updateGameUid(idx, "uid", e.target.value)
                        }
                        className={`${INPUT_CLASS} font-mono`}
                      />
                    </div>
                    <div>
                      <label className={LABEL_CLASS}>区服</label>
                      <input
                        value={card.server}
                        onChange={(e) =>
                          updateGameUid(idx, "server", e.target.value)
                        }
                        className={INPUT_CLASS}
                      />
                    </div>
                  </div>

                  <div>
                    <label className={LABEL_CLASS}>个性签名 / 好友位说明</label>
                    <input
                      value={card.note}
                      onChange={(e) =>
                        updateGameUid(idx, "note", e.target.value)
                      }
                      className={INPUT_CLASS}
                    />
                  </div>

                  <div className="flex items-center gap-2">
                    <Link2 className="h-3.5 w-3.5 shrink-0 text-sky-500" />
                    <input
                      value={card.cover}
                      onChange={(e) =>
                        updateGameUid(idx, "cover", e.target.value)
                      }
                      className={`${INPUT_CLASS} text-xs`}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
