"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  CloudUpload,
  Database,
  Edit3,
  Eye,
  EyeOff,
  Feather,
  FileCode2,
  HeartHandshake,
  ImagePlus,
  KeyRound,
  Loader2,
  Music2,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Send,
  Sparkles,
  Trash2,
  Tv,
  X,
} from "lucide-react";
import { detectMediaKind, getOptimizedImageUrl } from "@/lib/media";
import { CoverCarousel } from "./CoverCarousel";
import type {
  AcgItem,
  BgmTrackItem,
  FriendLink,
  MomentItem,
  PostMeta,
} from "@/lib/content";

type StudioMode = "post" | "moment" | "acg" | "manage";
type ManageTab = "posts" | "moments" | "acg" | "friends" | "bgm";

interface ManagedPost extends PostMeta {
  body: string;
}

const BUILTIN_COVERS = [
  { label: "冬日书桌", value: "/images/cover-winter-desk.svg" },
  { label: "蓝调雪街", value: "/images/cover-snow-street.svg" },
  { label: "二次元冰晶", value: "/images/cover-acg-crystal.svg" },
  { label: "毛玻璃棱镜", value: "/images/cover-tech-frost.svg" },
];

const MOOD_PRESETS = [
  "❄️ 雪落时分",
  "☕ 暖冬咖啡",
  "💻 深夜敲码",
  "🎮 游戏时光",
  "🎧 单曲循环",
  "✨ 灵感闪现",
];

const DRAFT_STORAGE_KEY = "yukilog-studio-post-draft-v1";
const TOKEN_STORAGE_KEY = "yukilog-studio-token-v2";

function simpleMarkdownPreview(md: string): string {
  const escaped = md
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

  return escaped
    .replace(/^###\s+(.+)$/gm, '<h3 class="mt-5 mb-2 text-lg font-bold">$1</h3>')
    .replace(
      /^##\s+(.+)$/gm,
      '<h2 class="mt-6 mb-3 border-b border-sky-400/40 pb-1 text-xl font-bold">$1</h2>'
    )
    .replace(/^#\s+(.+)$/gm, '<h1 class="mt-4 mb-3 text-2xl font-extrabold">$1</h1>')
    .replace(
      /&lt;IceVideo\s+src="([^"]+)"(?:\s+title="([^"]*)")?[^&]*\/&gt;/g,
      '<div class="my-4 overflow-hidden rounded-2xl border border-sky-300/40 bg-slate-950/85"><div class="px-3 py-1.5 text-xs text-sky-200">🎬 $2</div><video src="$1" controls playsinline class="max-h-72 w-full"></video></div>'
    )
    .replace(
      /!\[([^\]]*)\]\(([^)]+)\)/g,
      (_m, alt: string, url: string) =>
        `<img src="${getOptimizedImageUrl(url, 960, 80)}" alt="${alt}" loading="lazy" decoding="async" class="my-4 max-h-72 rounded-2xl border border-sky-300/35 object-cover" />`
    )
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(
      /`([^`]+)`/g,
      '<code class="rounded bg-sky-500/15 px-1.5 py-0.5 font-mono text-xs">$1</code>'
    )
    .replace(
      /^&gt;\s+(.+)$/gm,
      '<blockquote class="my-3 border-l-2 border-sky-400 pl-3 italic opacity-85">$1</blockquote>'
    )
    .replace(/\n\n+/g, "</p><p class='my-3 leading-relaxed'>")
    .replace(/\n/g, "<br />");
}

export function StudioEditor({
  initialMode = "post",
}: {
  initialMode?: StudioMode;
}) {
  const [mode, setMode] = useState<StudioMode>(initialMode);
  const [token, setToken] = useState("");
  const [showToken, setShowToken] = useState(false);

  // Post state
  const [editingPostSlug, setEditingPostSlug] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [postDate, setPostDate] = useState("");
  const [category, setCategory] = useState("生活随笔");
  const [tagsText, setTagsText] = useState("冬日生活, 二次元");
  const [mood, setMood] = useState("❄️ 雪落时分");
  const [covers, setCovers] = useState<string[]>([BUILTIN_COVERS[0].value]);
  const [selectedBuiltinCover, setSelectedBuiltinCover] = useState(
    BUILTIN_COVERS[0].value
  );
  const [coverUrlInput, setCoverUrlInput] = useState("");
  const [summary, setSummary] = useState("");
  const [featured, setFeatured] = useState(false);
  const [body, setBody] = useState(
    "## 今日的雪景与灵感\n\n在这里记录你的生活故事，支持 **Markdown**、代码块、自定义 `<IceCallout>` 冰晶提示框，以及拖拽或粘贴图片直接上传至云图床。\n\n> 愿每一片雪花都落成闪光的记忆。\n"
  );
  const [draftSavedAt, setDraftSavedAt] = useState<string | null>(null);

  // Moment state
  const [editingMomentId, setEditingMomentId] = useState<string | null>(null);
  const [momentContent, setMomentContent] = useState("");
  const [momentLocation, setMomentLocation] = useState("雪境观测站");
  const [momentWeather, setMomentWeather] = useState("小雪 -1°C");
  const [momentTagsText, setMomentTagsText] = useState("日常碎片, 冬日");
  const [momentImages, setMomentImages] = useState<string[]>([]);
  const [momentMediaUrlInput, setMomentMediaUrlInput] = useState("");
  const [momentDragging, setMomentDragging] = useState(false);
  const [momentUploadHint, setMomentUploadHint] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // ACG state
  const [editingAcgId, setEditingAcgId] = useState<string | null>(null);
  const [acgTitle, setAcgTitle] = useState("");
  const [acgOriginalTitle, setAcgOriginalTitle] = useState("");
  const [acgKind, setAcgKind] = useState<AcgItem["kind"]>("anime");
  const [acgStatus, setAcgStatus] = useState<AcgItem["status"]>("watching");
  const [acgRating, setAcgRating] = useState(9.2);
  const [acgProgress, setAcgProgress] = useState("第 1 / 12 话");
  const [acgProgressPercent, setAcgProgressPercent] = useState(25);
  const [acgCover, setAcgCover] = useState(BUILTIN_COVERS[2].value);
  const [acgComment, setAcgComment] = useState("");
  const [acgTagsText, setAcgTagsText] = useState("治愈, 冬日推荐");

  // Manage Inventory state
  const [manageTab, setManageTab] = useState<ManageTab>("posts");
  const [loadingInventory, setLoadingInventory] = useState(false);
  const [inventoryLoaded, setInventoryLoaded] = useState(false);
  const [managedPosts, setManagedPosts] = useState<ManagedPost[]>([]);
  const [managedMoments, setManagedMoments] = useState<MomentItem[]>([]);
  const [managedAcg, setManagedAcg] = useState<AcgItem[]>([]);
  const [managedFriends, setManagedFriends] = useState<FriendLink[]>([]);
  const [managedBgm, setManagedBgm] = useState<BgmTrackItem[]>([]);

  // Inline Friend editor state inside Manage Hub
  const [editingFriendId, setEditingFriendId] = useState<string | null>(null);
  const [friendName, setFriendName] = useState("");
  const [friendUrl, setFriendUrl] = useState("");
  const [friendAvatar, setFriendAvatar] = useState("/images/avatar-maki.jpg");
  const [friendDesc, setFriendDesc] = useState("");
  const [friendTag, setFriendTag] = useState("二次元好友");

  // Inline BGM editor state inside Manage Hub
  const [editingBgmId, setEditingBgmId] = useState<string | null>(null);
  const [bgmTitle, setBgmTitle] = useState("");
  const [bgmArtist, setBgmArtist] = useState("");
  const [bgmAudioUrl, setBgmAudioUrl] = useState("");
  const [bgmCover, setBgmCover] = useState("/images/cover-acg-crystal.svg");
  const [bgmDuration, setBgmDuration] = useState("");

  const [confirmDeleteKey, setConfirmDeleteKey] = useState<string | null>(null);
  const [deletingKey, setDeletingKey] = useState<string | null>(null);

  // Status & Upload target
  const [uploading, setUploading] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
    url?: string;
    commitUrl?: string;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const audioInputRef = useRef<HTMLInputElement | null>(null);
  const uploadTargetRef = useRef<"body" | "cover" | "moment" | "acgCover" | "friendAvatar" | "bgmCover">("body");

  // Restore token & post draft on mount
  useEffect(() => {
    sessionStorage.removeItem("yukilog-studio-token");
    const savedToken =
      sessionStorage.getItem(TOKEN_STORAGE_KEY) ||
      localStorage.getItem(TOKEN_STORAGE_KEY);
    if (savedToken) setToken(savedToken);

    try {
      const rawDraft = localStorage.getItem(DRAFT_STORAGE_KEY);
      if (rawDraft) {
        const draft = JSON.parse(rawDraft) as Partial<{
          title: string;
          slug: string;
          category: string;
          tagsText: string;
          mood: string;
          cover: string;
          covers: string[];
          summary: string;
          featured: boolean;
          body: string;
          savedAt: string;
        }>;
        if (draft.title) setTitle(draft.title);
        if (draft.slug) setSlug(draft.slug);
        if (draft.category) setCategory(draft.category);
        if (draft.tagsText) setTagsText(draft.tagsText);
        if (draft.mood) setMood(draft.mood);
        if (Array.isArray(draft.covers) && draft.covers.length > 0) {
          setCovers(draft.covers);
        } else if (draft.cover) {
          setCovers([draft.cover]);
        }
        if (draft.summary) setSummary(draft.summary);
        if (typeof draft.featured === "boolean") setFeatured(draft.featured);
        if (draft.body) setBody(draft.body);
        if (draft.savedAt) setDraftSavedAt(draft.savedAt);
      }
    } catch {
      // ignore corrupted draft
    }
  }, []);

  // Auto-save post draft when authoring a new post
  useEffect(() => {
    if (editingPostSlug) return;
    if (!title.trim() && !summary.trim()) return;
    const timer = window.setTimeout(() => {
      const nowStr = new Date().toLocaleTimeString("zh-CN", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      });
      try {
        localStorage.setItem(
          DRAFT_STORAGE_KEY,
          JSON.stringify({
            title,
            slug,
            category,
            tagsText,
            mood,
            cover: covers[0] || BUILTIN_COVERS[0].value,
            covers,
            summary,
            featured,
            body,
            savedAt: nowStr,
          })
        );
        setDraftSavedAt(nowStr);
      } catch {
        // ignore quota errors
      }
    }, 650);
    return () => clearTimeout(timer);
  }, [editingPostSlug, title, slug, category, tagsText, mood, covers, summary, featured, body]);

  const tokenRef = useRef(token);
  tokenRef.current = token;

  const handleTokenChange = (val: string) => {
    setToken(val);
    sessionStorage.setItem(TOKEN_STORAGE_KEY, val);
    try {
      if (val.trim()) {
        localStorage.setItem(TOKEN_STORAGE_KEY, val);
      } else {
        localStorage.removeItem(TOKEN_STORAGE_KEY);
      }
    } catch {
      // ignore storage errors
    }
    setFeedback((prev) => (prev?.type === "error" ? null : prev));
    setMomentUploadHint((prev) => (prev?.type === "error" ? null : prev));
  };

  const fetchInventory = useCallback(
    async (overrideToken?: string) => {
      const authToken = (overrideToken ?? token).trim();
      if (!authToken) {
        setFeedback({
          type: "error",
          message: "请先在上方输入管理口令，再载入内容管理库",
        });
        return;
      }
      setLoadingInventory(true);
      setFeedback(null);
      try {
        const res = await fetch("/api/manage", {
          headers: { Authorization: `Bearer ${authToken}` },
          cache: "no-store",
        });
        const data = (await res.json()) as {
          ok?: boolean;
          posts?: ManagedPost[];
          moments?: MomentItem[];
          acg?: AcgItem[];
          friends?: FriendLink[];
          bgm?: BgmTrackItem[];
          error?: string;
        };
        if (!res.ok || !data.ok) {
          if (res.status === 401) {
            sessionStorage.removeItem(TOKEN_STORAGE_KEY);
            throw new Error(
              `未授权：口令不匹配（当前输入 ${authToken.length} 位，请点右侧小眼睛检查内容）`
            );
          }
          throw new Error(data.error || "载入内容库失败");
        }
        setManagedPosts(data.posts || []);
        setManagedMoments(data.moments || []);
        setManagedAcg(data.acg || []);
        setManagedFriends(data.friends || []);
        setManagedBgm(data.bgm || []);
        setInventoryLoaded(true);
      } catch (err) {
        setFeedback({
          type: "error",
          message: err instanceof Error ? err.message : "载入内容库失败",
        });
      } finally {
        setLoadingInventory(false);
      }
    },
    [token]
  );

  // Auto-load inventory ONLY when switching into manage tab with an already-filled token
  useEffect(() => {
    if (mode === "manage" && tokenRef.current.trim() && !inventoryLoaded) {
      void fetchInventory(tokenRef.current);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  const previewHtml = useMemo(() => simpleMarkdownPreview(body), [body]);

  const triggerUpload = (
    target: "body" | "cover" | "moment" | "acgCover" | "friendAvatar" | "bgmCover"
  ) => {
    uploadTargetRef.current = target;
    fileInputRef.current?.click();
  };

  const uploadAudioFile = async (file: File) => {
    setUploading(true);
    setFeedback(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/upload", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });
      const data = (await res.json()) as {
        url?: string;
        provider?: string;
        error?: string;
      };
      if (!res.ok || !data.url) {
        throw new Error(data.error || "音频上传失败");
      }
      setBgmAudioUrl(data.url);
      if (!bgmTitle.trim()) {
        setBgmTitle(file.name.replace(/\.[^.]+$/, ""));
      }
      setFeedback({
        type: "success",
        message: `音频已上传至${data.provider === "s3" ? "S3 / R2 云存储" : "本地 public/uploads"}，点击「保存曲目」即可加入歌单！`,
      });
    } catch (err) {
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : "音频上传失败",
      });
    } finally {
      setUploading(false);
    }
  };

  const uploadFile = async (
    file: File,
    target: "body" | "cover" | "moment" | "acgCover" | "friendAvatar" | "bgmCover"
  ) => {
    const authToken = tokenRef.current.trim();
    if (!authToken) {
      const msg = "请先在上方输入管理口令，再上传图片 / GIF / 视频哦";
      setFeedback({ type: "error", message: msg });
      if (target === "moment") setMomentUploadHint({ type: "error", text: msg });
      return;
    }

    setUploading(true);
    setFeedback(null);
    if (target === "moment") setMomentUploadHint(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/upload", {
        method: "POST",
        headers: { Authorization: `Bearer ${authToken}` },
        body: formData,
      });
      const rawText = await res.text();
      let data: {
        url?: string;
        provider?: string;
        mediaType?: "video" | "gif" | "audio" | "image";
        error?: string;
      } = {};
      try {
        data = JSON.parse(rawText) as typeof data;
      } catch {
        throw new Error(`上传服务返回异常 (${res.status})，请检查文件大小或格式`);
      }

      if (!res.ok || !data.url) {
        throw new Error(data.error || `媒体上传失败 (${res.status})`);
      }

      const isVid =
        data.mediaType === "video" || detectMediaKind(data.url) === "video";

      if (target === "cover") {
        setCovers((prev) =>
          prev.includes(data.url!) ? prev : [...prev, data.url!]
        );
      } else if (target === "acgCover") {
        setAcgCover(data.url);
      } else if (target === "friendAvatar") {
        setFriendAvatar(data.url);
      } else if (target === "bgmCover") {
        setBgmCover(data.url);
      } else if (target === "moment") {
        setMomentImages((prev) => [...prev, data.url!]);
      } else if (isVid) {
        const cleanTitle = file.name.replace(/\.[^.]+$/, "");
        setBody((prev) => `${prev}\n<IceVideo src="${data.url}" title="${cleanTitle}" />\n`);
      } else {
        setBody((prev) => `${prev}\n![${file.name}](${data.url})\n`);
      }

      const successMsg = `${
        isVid ? "视频" : data.mediaType === "gif" ? "GIF 动态图" : "图片"
      }已上传（存储引擎：${
        data.provider === "s3" ? "S3 / R2 云存储" : "本地 public/uploads"
      }）`;

      setFeedback({ type: "success", message: successMsg });
      if (target === "moment") {
        setMomentUploadHint({ type: "success", text: `✨ ${successMsg}` });
      }
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : "上传失败";
      setFeedback({ type: "error", message: errMsg });
      if (target === "moment") {
        setMomentUploadHint({ type: "error", text: errMsg });
      }
    } finally {
      setUploading(false);
    }
  };

  const uploadMomentFiles = async (files: FileList | File[]) => {
    const list = Array.from(files);
    for (const file of list) {
      await uploadFile(file, "moment");
    }
  };

  const handleAddMomentMediaUrl = () => {
    const url = momentMediaUrlInput.trim();
    if (!url) return;
    if (!url.startsWith("/") && !/^https?:\/\//i.test(url)) {
      setMomentUploadHint({
        type: "error",
        text: "请输入以 https:// 或 /uploads/ 开头的有效图片/GIF/视频链接",
      });
      return;
    }
    setMomentImages((prev) => [...prev, url]);
    setMomentMediaUrlInput("");
    setMomentUploadHint({ type: "success", text: "✨ 已添加外链媒体到配图预览" });
  };

  const uploadCoverFiles = async (files: FileList | File[]) => {
    const list = Array.from(files);
    for (const file of list) {
      await uploadFile(file, "cover");
    }
  };

  const handleAddCoverUrl = () => {
    const url = coverUrlInput.trim();
    if (!url) return;
    if (!url.startsWith("/") && !/^https?:\/\//i.test(url)) {
      setFeedback({
        type: "error",
        message: "请输入以 https:// 或 /images/、/uploads/ 开头的有效封面图链接",
      });
      return;
    }
    setCovers((prev) => (prev.includes(url) ? prev : [...prev, url]));
    setCoverUrlInput("");
  };

  const handleAddBuiltinCover = () => {
    setCovers((prev) =>
      prev.includes(selectedBuiltinCover)
        ? prev
        : [...prev, selectedBuiltinCover]
    );
  };

  const resetPostForm = () => {
    setEditingPostSlug(null);
    setTitle("");
    setSlug("");
    setPostDate("");
    setCategory("生活随笔");
    setTagsText("冬日生活, 二次元");
    setMood("❄️ 雪落时分");
    setCovers([BUILTIN_COVERS[0].value]);
    setCoverUrlInput("");
    setSummary("");
    setFeatured(false);
    setBody("## 新篇章\n\n在这里开始记录...\n");
    localStorage.removeItem(DRAFT_STORAGE_KEY);
    setDraftSavedAt(null);
  };

  const resetMomentForm = () => {
    setEditingMomentId(null);
    setMomentContent("");
    setMomentImages([]);
  };

  const resetAcgForm = () => {
    setEditingAcgId(null);
    setAcgTitle("");
    setAcgOriginalTitle("");
    setAcgKind("anime");
    setAcgStatus("watching");
    setAcgRating(9.2);
    setAcgProgress("第 1 / 12 话");
    setAcgProgressPercent(25);
    setAcgCover(BUILTIN_COVERS[2].value);
    setAcgComment("");
    setAcgTagsText("治愈, 冬日推荐");
  };

  const startEditPost = (post: ManagedPost) => {
    setEditingPostSlug(post.slug);
    setTitle(post.title);
    setSlug(post.slug);
    setPostDate(post.date);
    setCategory(post.category);
    setTagsText(post.tags.join(", "));
    setMood(post.mood || "❄️ 雪落时分");
    setCovers(
      post.covers && post.covers.length > 0
        ? post.covers
        : [post.cover || BUILTIN_COVERS[0].value]
    );
    setSummary(post.summary);
    setFeatured(Boolean(post.featured));
    setBody(post.body);
    setFeedback(null);
    setMode("post");
  };

  const startEditMoment = (m: MomentItem) => {
    setEditingMomentId(m.id);
    setMomentContent(m.content);
    setMood(m.mood || "❄️ 雪落时分");
    setMomentLocation(m.location || "");
    setMomentWeather(m.weather || "");
    setMomentTagsText(m.tags.join(", "));
    setMomentImages(m.images || []);
    setFeedback(null);
    setMode("moment");
  };

  const startEditAcg = (item: AcgItem) => {
    setEditingAcgId(item.id);
    setAcgTitle(item.title);
    setAcgOriginalTitle(item.originalTitle || "");
    setAcgKind(item.kind);
    setAcgStatus(item.status);
    setAcgRating(item.rating);
    setAcgProgress(item.progress);
    setAcgProgressPercent(item.progressPercent);
    setAcgCover(item.cover || BUILTIN_COVERS[2].value);
    setAcgComment(item.comment);
    setAcgTagsText(item.tags.join(", "));
    setFeedback(null);
    setMode("acg");
  };

  const handleSaveFriend = async () => {
    setPublishing(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/manage", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          action: "upsert_friend",
          item: {
            id: editingFriendId || undefined,
            name: friendName,
            url: friendUrl,
            avatar: friendAvatar,
            desc: friendDesc,
            tag: friendTag,
          },
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        message?: string;
        url?: string;
        error?: string;
      };
      if (!res.ok || !data.ok) throw new Error(data.error || "保存友链失败");

      setFeedback({
        type: "success",
        message: editingFriendId ? `已更新友链「${friendName}」` : `已添加友链「${friendName}」`,
        url: "/friends",
      });
      setEditingFriendId(null);
      setFriendName("");
      setFriendUrl("");
      setFriendDesc("");
      void fetchInventory(token);
    } catch (err) {
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : "保存友链失败",
      });
    } finally {
      setPublishing(false);
    }
  };

  const handleSaveBgm = async () => {
    setPublishing(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/manage", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          action: "upsert_bgm",
          item: {
            id: editingBgmId || undefined,
            title: bgmTitle,
            artist: bgmArtist,
            cover: bgmCover,
            audioUrl: bgmAudioUrl,
            duration: bgmDuration,
          },
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        message?: string;
        error?: string;
      };
      if (!res.ok || !data.ok) throw new Error(data.error || "保存歌单失败");

      setFeedback({
        type: "success",
        message: editingBgmId
          ? `已更新曲目《${bgmTitle}》，刷新页面即可在右下角播放器试听！`
          : `已添加曲目《${bgmTitle}》到歌单，刷新页面即可试听！`,
      });
      setEditingBgmId(null);
      setBgmTitle("");
      setBgmArtist("");
      setBgmAudioUrl("");
      setBgmDuration("");
      void fetchInventory(token);
    } catch (err) {
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : "保存歌单失败",
      });
    } finally {
      setPublishing(false);
    }
  };

  const handleDelete = async (
    kind: "post" | "moment" | "acg" | "friend" | "bgm",
    id: string
  ) => {
    const key = `${kind}:${id}`;
    setDeletingKey(key);
    setFeedback(null);
    try {
      const res = await fetch("/api/manage", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ kind, id }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        message?: string;
        commitUrl?: string;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "删除失败");
      }

      if (kind === "post") {
        setManagedPosts((prev) => prev.filter((p) => p.slug !== id));
      } else if (kind === "moment") {
        setManagedMoments((prev) => prev.filter((m) => m.id !== id));
      } else if (kind === "acg") {
        setManagedAcg((prev) => prev.filter((a) => a.id !== id));
      } else if (kind === "friend") {
        setManagedFriends((prev) => prev.filter((f) => f.id !== id));
      } else {
        setManagedBgm((prev) => prev.filter((b) => b.id !== id));
      }

      setConfirmDeleteKey(null);
      setFeedback({
        type: "success",
        message: data.message || "已删除！",
        commitUrl: data.commitUrl,
      });
    } catch (err) {
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : "删除失败",
      });
    } finally {
      setDeletingKey(null);
    }
  };

  const handlePublish = async () => {
    setPublishing(true);
    setFeedback(null);
    try {
      if (mode === "acg") {
        const res = await fetch("/api/manage", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            action: "upsert_acg",
            item: {
              id: editingAcgId || undefined,
              title: acgTitle,
              originalTitle: acgOriginalTitle,
              kind: acgKind,
              status: acgStatus,
              rating: acgRating,
              progress: acgProgress,
              progressPercent: acgProgressPercent,
              cover: acgCover,
              comment: acgComment,
              tags: acgTagsText
                .split(/[,，]/)
                .map((s) => s.trim())
                .filter(Boolean),
            },
          }),
        });
        const data = (await res.json()) as {
          ok?: boolean;
          message?: string;
          url?: string;
          commitUrl?: string;
          error?: string;
        };
        if (!res.ok || !data.ok) throw new Error(data.error || "保存 ACG 记录失败");

        setFeedback({
          type: "success",
          message: editingAcgId
            ? `已更新 ACG 档案《${acgTitle}》！`
            : `已新增 ACG 档案《${acgTitle}》！`,
          url: data.url || "/acg",
          commitUrl: data.commitUrl,
        });
        resetAcgForm();
        if (inventoryLoaded) void fetchInventory(token);
        return;
      }

      if (mode === "moment" && editingMomentId) {
        const res = await fetch("/api/manage", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            action: "update_moment",
            item: {
              id: editingMomentId,
              content: momentContent,
              mood,
              location: momentLocation,
              weather: momentWeather,
              tags: momentTagsText
                .split(/[,，]/)
                .map((s) => s.trim())
                .filter(Boolean),
              images: momentImages,
            },
          }),
        });
        const data = (await res.json()) as {
          ok?: boolean;
          message?: string;
          url?: string;
          commitUrl?: string;
          error?: string;
        };
        if (!res.ok || !data.ok) throw new Error(data.error || "更新碎碎念失败");

        setFeedback({
          type: "success",
          message: "碎碎念修改已保存！",
          url: "/moments",
          commitUrl: data.commitUrl,
        });
        resetMomentForm();
        if (inventoryLoaded) void fetchInventory(token);
        return;
      }

      const payload =
        mode === "post"
          ? {
              kind: "post",
              title,
              slug:
                editingPostSlug ||
                slug.trim() ||
                `yuki-post-${new Date().toISOString().slice(0, 10)}`,
              date: postDate || undefined,
              category,
              tags: tagsText
                .split(/[,，]/)
                .map((s) => s.trim())
                .filter(Boolean),
              mood,
              cover: covers[0] || BUILTIN_COVERS[0].value,
              covers: covers.length > 0 ? covers : [BUILTIN_COVERS[0].value],
              summary: summary.trim() || title.trim(),
              featured,
              body,
            }
          : {
              kind: "moment",
              content: momentContent,
              mood,
              location: momentLocation,
              weather: momentWeather,
              tags: momentTagsText
                .split(/[,，]/)
                .map((s) => s.trim())
                .filter(Boolean),
              images: momentImages,
            };

      const res = await fetch("/api/publish", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const data = (await res.json()) as {
        ok?: boolean;
        message?: string;
        url?: string;
        commitUrl?: string;
        error?: string;
      };

      if (!res.ok || !data.ok) {
        throw new Error(data.error || "发布失败");
      }

      setFeedback({
        type: "success",
        message: data.message || "发布成功！",
        url: data.url,
        commitUrl: data.commitUrl,
      });

      if (mode === "post") {
        localStorage.removeItem(DRAFT_STORAGE_KEY);
        setDraftSavedAt(null);
      } else if (mode === "moment") {
        resetMomentForm();
      }
      if (inventoryLoaded) void fetchInventory(token);
    } catch (err) {
      setFeedback({
        type: "error",
        message: err instanceof Error ? err.message : "操作过程中发生错误",
      });
    } finally {
      setPublishing(false);
    }
  };

  const insertSnippet = (snippet: string) => {
    setBody((prev) => `${prev}\n${snippet}\n`);
  };

  const primaryActionLabel =
    mode === "post"
      ? editingPostSlug
        ? "保存文章修改"
        : "发布 MDX 文章"
      : mode === "moment"
        ? editingMomentId
          ? "保存碎碎念修改"
          : "发布生活碎碎念"
        : editingAcgId
          ? "更新 ACG 进度"
          : "添加到二次元角落";

  return (
    <div className="space-y-6">
      {/* Studio Top Bar */}
      <div className="ice-glass flex flex-col gap-4 rounded-[2rem] p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-sky-600 dark:text-sky-300">
            <Feather className="h-4 w-4" />
            <span>MAKI CAT CLOUD STUDIO</span>
          </div>
          <h1 className="mt-1.5 text-2xl font-extrabold text-[var(--fg-primary)] sm:text-3xl">
            小破站写作与内容管理台
          </h1>
          <p className="mt-1 text-xs text-[var(--fg-secondary)] sm:text-sm">
            一站式撰写、编辑、删除文章 / 碎碎念 / ACG 追番进度，自动同步 GitHub 与云图床。
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: "post", label: "写文章", icon: FileCode2 },
            { id: "moment", label: "碎碎念", icon: Sparkles },
            { id: "acg", label: "ACG 录入", icon: Tv },
            { id: "manage", label: "内容管理库", icon: Database },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = mode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMode(tab.id as StudioMode)}
                className={`inline-flex items-center gap-1.5 rounded-2xl px-3.5 py-2 text-xs font-semibold transition ${
                  active
                    ? "ice-btn-primary"
                    : "border border-sky-300/40 bg-white/45 text-[var(--fg-secondary)] hover:border-sky-400 dark:bg-slate-900/45"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Token & Primary Action Bar */}
      <div className="ice-glass flex flex-col gap-3 rounded-3xl p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <KeyRound className="h-4 w-4 shrink-0 text-sky-500" />
          <label
            htmlFor="studio-token"
            className="shrink-0 text-xs font-semibold text-[var(--fg-primary)]"
          >
            管理口令：
          </label>
          <div className="relative w-full max-w-xs">
            <input
              id="studio-token"
              type={showToken ? "text" : "password"}
              autoComplete="new-password"
              value={token}
              onChange={(e) => handleTokenChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && mode === "manage") {
                  e.preventDefault();
                  void fetchInventory(token);
                }
              }}
              placeholder="请输入管理口令"
              className="w-full rounded-xl border border-sky-300/40 bg-white/55 py-1.5 pl-3 pr-9 font-mono text-xs text-[var(--fg-primary)] focus:border-sky-400 focus:outline-none dark:bg-slate-900/45"
            />
            <button
              type="button"
              onClick={() => setShowToken((v) => !v)}
              aria-label={showToken ? "隐藏口令" : "显示口令"}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--fg-muted)] hover:text-sky-500"
            >
              {showToken ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            </button>
          </div>
          {mode === "post" && !editingPostSlug && draftSavedAt && (
            <span className="inline-flex items-center gap-1 text-[11px] text-sky-600 dark:text-sky-300">
              <Save className="h-3 w-3" />
              草稿已自动保存 ({draftSavedAt})
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {mode === "manage" ? (
            <button
              type="button"
              disabled={loadingInventory}
              onClick={() => void fetchInventory(token)}
              className="ice-btn-primary inline-flex items-center justify-center gap-2 rounded-2xl px-5 py-2.5 text-xs font-bold disabled:opacity-60"
            >
              {loadingInventory ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <RefreshCw className="h-4 w-4" />
              )}
              <span>{inventoryLoaded ? "刷新内容库" : "解锁并载入内容库"}</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={publishing}
              onClick={handlePublish}
              className="ice-btn-primary inline-flex items-center justify-center gap-2 rounded-2xl px-5 py-2.5 text-xs font-bold disabled:opacity-60"
            >
              {publishing ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              <span>{primaryActionLabel}</span>
            </button>
          )}
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4 text-sm backdrop-blur-md ${
            feedback.type === "success"
              ? "border-cyan-400/60 bg-cyan-500/15 text-cyan-950 dark:text-cyan-100"
              : "border-rose-400/60 bg-rose-500/15 text-rose-900 dark:text-rose-100"
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === "success" ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-cyan-500" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-500" />
            )}
            <span>{feedback.message}</span>
          </div>
          <div className="flex items-center gap-3 text-xs font-semibold">
            {feedback.url && (
              <Link
                href={feedback.url}
                className="rounded-full bg-sky-500 px-3 py-1 text-white hover:bg-sky-600"
              >
                立即查看页面 →
              </Link>
            )}
            {feedback.commitUrl && (
              <a
                href={feedback.commitUrl}
                target="_blank"
                rel="noreferrer"
                className="underline"
              >
                查看 GitHub Commit
              </a>
            )}
          </div>
        </div>
      )}

      {/* Hidden file inputs */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*,video/mp4,video/webm,video/quicktime"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) {
            void uploadFile(f, uploadTargetRef.current);
          }
          e.target.value = "";
        }}
      />
      <input
        ref={audioInputRef}
        type="file"
        accept="audio/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) {
            void uploadAudioFile(f);
          }
          e.target.value = "";
        }}
      />

      {/* ================= MODE 1: POST EDITOR ================= */}
      {mode === "post" && (
        <div className="space-y-6">
          {editingPostSlug && (
            <div className="ice-glass flex flex-wrap items-center justify-between gap-2 rounded-2xl border-sky-400/60 px-5 py-3 text-xs">
              <span className="font-semibold text-sky-700 dark:text-sky-200">
                ✏️ 正在编辑已有文章：<code className="font-mono">{editingPostSlug}</code>
              </span>
              <button
                type="button"
                onClick={resetPostForm}
                className="inline-flex items-center gap-1 rounded-full border border-sky-300/50 px-3 py-1 text-xs font-medium hover:bg-sky-500/15"
              >
                <RotateCcw className="h-3 w-3" />
                退出编辑 · 新建空白文章
              </button>
            </div>
          )}

          {/* Frontmatter Panel */}
          <div className="ice-glass grid grid-cols-1 gap-4 rounded-3xl p-5 sm:grid-cols-2 lg:grid-cols-4">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-[var(--fg-secondary)]">
                文章标题 *
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="例如：初雪夜的京都动画巡礼笔记"
                className="w-full rounded-2xl border border-sky-300/40 bg-white/55 px-3.5 py-2 text-sm text-[var(--fg-primary)] focus:border-sky-400 focus:outline-none dark:bg-slate-900/45"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--fg-secondary)]">
                URL Slug（英文短横线）*
              </label>
              <input
                type="text"
                value={slug}
                disabled={Boolean(editingPostSlug)}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="snow-night-kyoto-trip"
                className="w-full rounded-2xl border border-sky-300/40 bg-white/55 px-3.5 py-2 font-mono text-xs text-[var(--fg-primary)] focus:border-sky-400 focus:outline-none disabled:opacity-60 dark:bg-slate-900/45"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--fg-secondary)]">
                分类
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-2xl border border-sky-300/40 bg-white/75 px-3.5 py-2 text-sm text-[var(--fg-primary)] focus:border-sky-400 focus:outline-none dark:bg-slate-900/80"
              >
                <option value="生活随笔">生活随笔</option>
                <option value="架构与设计">架构与设计</option>
                <option value="二次元">二次元</option>
                <option value="数字生活">数字生活</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-[var(--fg-secondary)]">
                文章摘要
              </label>
              <input
                type="text"
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="用一两句话概括这篇博客文章..."
                className="w-full rounded-2xl border border-sky-300/40 bg-white/55 px-3.5 py-2 text-sm text-[var(--fg-primary)] focus:border-sky-400 focus:outline-none dark:bg-slate-900/45"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--fg-secondary)]">
                标签（逗号分隔）
              </label>
              <input
                type="text"
                value={tagsText}
                onChange={(e) => setTagsText(e.target.value)}
                className="w-full rounded-2xl border border-sky-300/40 bg-white/55 px-3.5 py-2 text-xs text-[var(--fg-primary)] focus:border-sky-400 focus:outline-none dark:bg-slate-900/45"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-4 rounded-2xl border border-sky-300/35 bg-white/35 p-3.5 dark:bg-slate-900/35">
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-bold text-[var(--fg-primary)]">
                  🖼️ 封面插画（支持 3 张以上，1 张静态展示 · 2 张起每 5 秒自动轮播）
                </label>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    covers.length >= 2
                      ? "bg-gradient-to-r from-sky-500/20 to-pink-400/20 text-sky-700 dark:text-sky-200"
                      : "ice-pill text-sky-700 dark:text-sky-200"
                  }`}
                >
                  {covers.length >= 2
                    ? `✨ 当前 ${covers.length} 张 · 每 5 秒自动切换`
                    : `当前 ${covers.length} 张 · 默认静态`}
                </span>
              </div>

              {/* Multi-Cover Add Controls */}
              <div className="flex flex-wrap items-center gap-2">
                <label
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-sky-400/60 bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-700 transition hover:bg-sky-500/25 dark:text-sky-200 ${
                    uploading ? "pointer-events-none opacity-60" : ""
                  }`}
                >
                  <input
                    type="file"
                    multiple
                    accept="image/*,.gif,.webp,.png,.jpg,.jpeg,.jfif,.avif"
                    disabled={uploading}
                    className="sr-only"
                    onChange={(e) => {
                      if (e.target.files?.length) {
                        void uploadCoverFiles(e.target.files);
                      }
                      e.target.value = "";
                    }}
                  />
                  {uploading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <ImagePlus className="h-3.5 w-3.5" />
                  )}
                  <span>上传封面（支持多选）</span>
                </label>

                <div className="flex items-center gap-1.5">
                  <select
                    value={selectedBuiltinCover}
                    onChange={(e) => setSelectedBuiltinCover(e.target.value)}
                    aria-label="选择内置封面插画"
                    className="rounded-xl border border-sky-300/40 bg-white/75 px-2.5 py-1.5 text-xs text-[var(--fg-primary)] focus:border-sky-400 focus:outline-none dark:bg-slate-900/80"
                  >
                    {BUILTIN_COVERS.map((c) => (
                      <option key={c.value} value={c.value}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={handleAddBuiltinCover}
                    className="inline-flex items-center gap-1 rounded-xl border border-sky-300/45 bg-white/60 px-2.5 py-1.5 text-xs font-semibold text-sky-700 hover:bg-sky-500/15 dark:bg-slate-900/55 dark:text-sky-200"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    添加内置
                  </button>
                </div>

                <div className="flex min-w-[200px] flex-1 items-center gap-1.5">
                  <input
                    type="text"
                    value={coverUrlInput}
                    onChange={(e) => setCoverUrlInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddCoverUrl();
                      }
                    }}
                    placeholder="或粘贴封面图链接后回车添加..."
                    className="w-full rounded-xl border border-sky-300/40 bg-white/65 px-3 py-1.5 text-xs text-[var(--fg-primary)] placeholder:text-[var(--fg-muted)] focus:border-sky-400 focus:outline-none dark:bg-slate-900/55"
                  />
                  <button
                    type="button"
                    onClick={handleAddCoverUrl}
                    className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-sky-300/45 bg-white/60 px-2.5 py-1.5 text-xs font-semibold text-sky-700 hover:bg-sky-500/15 dark:bg-slate-900/55 dark:text-sky-200"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    添加
                  </button>
                </div>
              </div>

              {/* Cover Thumbnails Strip */}
              <div className="mt-3 flex flex-wrap gap-2.5">
                {covers.map((src, idx) => (
                  <div
                    key={`${src}-${idx}`}
                    className="group/cover relative overflow-hidden rounded-xl border border-sky-300/50 bg-slate-950/15 shadow-sm"
                  >
                    <img
                      src={getOptimizedImageUrl(src, 320, 78)}
                      alt={`封面 ${idx + 1}`}
                      loading="lazy"
                      decoding="async"
                      className="h-16 w-28 object-cover"
                    />
                    <span className="pointer-events-none absolute left-1 top-1 rounded-md bg-slate-950/65 px-1.5 py-0.5 font-mono text-[9px] font-bold text-white backdrop-blur-sm">
                      {idx === 0 ? "01 主封面" : String(idx + 1).padStart(2, "0")}
                    </span>

                    {idx > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          setCovers((prev) => [
                            prev[idx],
                            ...prev.filter((_, i) => i !== idx),
                          ])
                        }
                        title="设为第 1 张主封面"
                        className="absolute bottom-1 left-1 rounded-md bg-sky-500/85 px-1.5 py-0.5 text-[9px] font-semibold text-white opacity-0 transition group-hover/cover:opacity-100"
                      >
                        设为主图
                      </button>
                    )}

                    {covers.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setCovers((prev) => prev.filter((_, i) => i !== idx))
                        }
                        aria-label={`移除第 ${idx + 1} 张封面`}
                        className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-rose-500/90 text-white shadow transition hover:scale-110"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 sm:col-span-2 lg:col-span-4">
              <span className="text-xs font-semibold text-[var(--fg-secondary)]">
                心情标签：
              </span>
              {MOOD_PRESETS.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMood(m)}
                  className={`rounded-full px-3 py-1 text-xs transition ${
                    mood === m
                      ? "bg-sky-500 text-white"
                      : "ice-pill text-sky-700 dark:text-sky-200"
                  }`}
                >
                  {m}
                </button>
              ))}
              <label className="ml-auto inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[var(--fg-secondary)]">
                <input
                  type="checkbox"
                  checked={featured}
                  onChange={(e) => setFeatured(e.target.checked)}
                  className="accent-sky-500"
                />
                设为首页置顶精选
              </label>
            </div>
          </div>

          {/* Split-Pane Editor & Preview */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="ice-glass flex flex-col overflow-hidden rounded-3xl">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sky-300/25 px-4 py-3">
                <span className="text-xs font-bold text-sky-600 dark:text-sky-300">
                  MDX 源码编辑器
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      insertSnippet(
                        '<IceCallout title="冰晶笔记" type="tip">\n  在这里写一条重点提示。\n</IceCallout>'
                      )
                    }
                    className="rounded-lg border border-sky-300/35 px-2 py-1 text-[11px] hover:bg-sky-500/15"
                  >
                    + 冰晶卡片
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      insertSnippet(
                        '<AnimeQuote author="芙莉莲" work="葬送的芙莉莲">\n  雪花落下的时候，世界变得很安静。\n</AnimeQuote>'
                      )
                    }
                    className="rounded-lg border border-sky-300/35 px-2 py-1 text-[11px] hover:bg-sky-500/15"
                  >
                    + 动漫语录
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      insertSnippet(
                        '<IceVideo src="/media/snow-aurora-clip.mp4" title="冬日极光雪景片段" />'
                      )
                    }
                    className="rounded-lg border border-sky-300/35 px-2 py-1 text-[11px] hover:bg-sky-500/15"
                  >
                    + 插入视频
                  </button>
                  <button
                    type="button"
                    disabled={uploading}
                    onClick={() => triggerUpload("body")}
                    className="inline-flex items-center gap-1 rounded-lg bg-sky-500/20 px-2.5 py-1 text-[11px] font-semibold text-sky-700 hover:bg-sky-500/30 dark:text-sky-200"
                  >
                    {uploading ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <CloudUpload className="h-3 w-3" />
                    )}
                    上传图/GIF/视频
                  </button>
                </div>
              </div>

              <textarea
                value={body}
                onChange={(e) => setBody(e.target.value)}
                onPaste={(e) => {
                  const file = e.clipboardData.files?.[0];
                  if (file && file.type.startsWith("image/")) {
                    e.preventDefault();
                    void uploadFile(file, "body");
                  }
                }}
                rows={18}
                placeholder="支持直接 Ctrl+V 粘贴截图自动上传至图床..."
                className="w-full flex-1 resize-y bg-transparent p-5 font-mono text-xs leading-relaxed text-[var(--fg-primary)] focus:outline-none sm:text-sm"
              />
            </div>

            <div className="ice-glass flex flex-col overflow-hidden rounded-3xl">
              <div className="flex items-center gap-2 border-b border-sky-300/25 px-4 py-3 text-xs font-bold text-cyan-600 dark:text-cyan-300">
                <Eye className="h-4 w-4" />
                <span>实时毛玻璃排版预览</span>
              </div>
              <div className="flex-1 overflow-y-auto p-6">
                <div className="relative mb-4 aspect-[16/8] w-full overflow-hidden rounded-2xl border border-sky-300/35">
                  <CoverCarousel
                    covers={covers}
                    alt={title || "文章封面预览"}
                    intervalMs={5000}
                  />
                </div>
                <h2 className="text-2xl font-extrabold text-[var(--fg-primary)]">
                  {title || "未命名博客文章"}
                </h2>
                <p className="mt-1 text-xs text-[var(--fg-muted)]">
                  {category} · {mood}
                </p>
                <div
                  className="mt-4 text-sm text-[var(--fg-secondary)]"
                  dangerouslySetInnerHTML={{ __html: previewHtml }}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODE 2: MOMENT COMPOSER ================= */}
      {mode === "moment" && (
        <div className="ice-glass mx-auto max-w-3xl space-y-5 rounded-3xl p-6 sm:p-8">
          {editingMomentId && (
            <div className="flex items-center justify-between rounded-2xl border border-sky-400/50 bg-sky-500/10 px-4 py-2.5 text-xs">
              <span className="font-semibold text-sky-700 dark:text-sky-200">
                ✏️ 正在编辑已有碎碎念（ID: {editingMomentId}）
              </span>
              <button
                type="button"
                onClick={resetMomentForm}
                className="inline-flex items-center gap-1 text-sky-600 hover:underline dark:text-sky-300"
              >
                <RotateCcw className="h-3 w-3" /> 取消编辑
              </button>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            {MOOD_PRESETS.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMood(m)}
                className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                  mood === m
                    ? "ice-btn-primary"
                    : "ice-pill text-sky-700 dark:text-sky-200"
                }`}
              >
                {m}
              </button>
            ))}
          </div>

          <textarea
            value={momentContent}
            onChange={(e) => setMomentContent(e.target.value)}
            onPaste={(e) => {
              const files = Array.from(e.clipboardData.files || []);
              if (files.length > 0) {
                e.preventDefault();
                void uploadMomentFiles(files);
              }
            }}
            rows={5}
            placeholder="此刻窗外在下雪吗？写下这一刻的心情、看到的风景或刚听完的歌...（支持直接 Ctrl+V 粘贴图片 / GIF 上传）"
            className="w-full rounded-2xl border border-sky-300/40 bg-white/55 p-4 text-sm leading-relaxed text-[var(--fg-primary)] placeholder:text-[var(--fg-muted)] focus:border-sky-400 focus:outline-none dark:bg-slate-900/45"
          />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <input
              type="text"
              value={momentLocation}
              onChange={(e) => setMomentLocation(e.target.value)}
              placeholder="地点（例如：书房窗边）"
              className="rounded-2xl border border-sky-300/40 bg-white/55 px-3.5 py-2 text-xs text-[var(--fg-primary)] focus:border-sky-400 focus:outline-none dark:bg-slate-900/45"
            />
            <input
              type="text"
              value={momentWeather}
              onChange={(e) => setMomentWeather(e.target.value)}
              placeholder="天气（例如：初雪 -1°C）"
              className="rounded-2xl border border-sky-300/40 bg-white/55 px-3.5 py-2 text-xs text-[var(--fg-primary)] focus:border-sky-400 focus:outline-none dark:bg-slate-900/45"
            />
            <input
              type="text"
              value={momentTagsText}
              onChange={(e) => setMomentTagsText(e.target.value)}
              placeholder="标签（逗号分隔）"
              className="rounded-2xl border border-sky-300/40 bg-white/55 px-3.5 py-2 text-xs text-[var(--fg-primary)] focus:border-sky-400 focus:outline-none dark:bg-slate-900/45"
            />
          </div>

          {/* Moment Media Uploader: Native Label Multi-File + Drag & Drop + Direct URL */}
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
                void uploadMomentFiles(e.dataTransfer.files);
              }
            }}
            className={`space-y-3 rounded-2xl border border-dashed p-4 transition ${
              momentDragging
                ? "border-pink-400 bg-pink-400/12"
                : "border-sky-400/50 bg-sky-500/[0.06]"
            }`}
          >
            <div className="flex flex-wrap items-center gap-3">
              <label
                className={`inline-flex cursor-pointer items-center gap-2 rounded-2xl border border-sky-400/60 bg-white/70 px-4 py-2 text-xs font-semibold text-sky-700 shadow-sm transition hover:bg-sky-500/15 dark:bg-slate-900/60 dark:text-sky-200 ${
                  uploading ? "pointer-events-none opacity-60" : ""
                }`}
              >
                <input
                  type="file"
                  multiple
                  accept="image/*,.gif,.webp,.png,.jpg,.jpeg,.jfif,.avif,video/*,.mp4,.webm,.mov,.mkv"
                  disabled={uploading}
                  className="sr-only"
                  onChange={(e) => {
                    if (e.target.files?.length) {
                      void uploadMomentFiles(e.target.files);
                    }
                    e.target.value = "";
                  }}
                />
                {uploading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <ImagePlus className="h-4 w-4" />
                )}
                <span>
                  {uploading
                    ? "正在上传媒体..."
                    : "选择图片 / GIF / 视频（支持多选 & 拖拽）"}
                </span>
              </label>

              <div className="flex min-w-[220px] flex-1 items-center gap-1.5">
                <input
                  type="text"
                  value={momentMediaUrlInput}
                  onChange={(e) => setMomentMediaUrlInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddMomentMediaUrl();
                    }
                  }}
                  placeholder="或粘贴图片 / GIF / 视频链接后回车..."
                  className="w-full rounded-xl border border-sky-300/40 bg-white/65 px-3 py-1.5 text-xs text-[var(--fg-primary)] placeholder:text-[var(--fg-muted)] focus:border-sky-400 focus:outline-none dark:bg-slate-900/55"
                />
                <button
                  type="button"
                  onClick={handleAddMomentMediaUrl}
                  className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-sky-300/50 bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-700 hover:bg-sky-500/25 dark:text-sky-200"
                >
                  <Plus className="h-3.5 w-3.5" />
                  添加
                </button>
              </div>
            </div>

            {momentUploadHint && (
              <p
                className={`text-xs font-medium ${
                  momentUploadHint.type === "error"
                    ? "text-rose-500 dark:text-rose-300"
                    : "text-cyan-700 dark:text-cyan-300"
                }`}
              >
                {momentUploadHint.text}
              </p>
            )}

            {momentImages.length > 0 && (
              <div className="flex flex-wrap gap-2.5 pt-1">
                {momentImages.map((src, i) => {
                  const kind = detectMediaKind(src);
                  return (
                    <div key={`${src}-${i}`} className="relative">
                      {kind === "video" ? (
                        <video
                          src={src}
                          muted
                          loop
                          autoPlay
                          playsInline
                          className="h-16 w-28 rounded-xl border border-sky-300/50 bg-slate-950 object-cover"
                        />
                      ) : (
                        <img
                          src={getOptimizedImageUrl(src, 320, 78)}
                          alt="配图预览"
                          loading="lazy"
                          decoding="async"
                          className="h-16 w-24 rounded-xl border border-sky-300/50 object-cover"
                        />
                      )}
                      {kind !== "image" && (
                        <span className="pointer-events-none absolute bottom-1 left-1 rounded bg-sky-500/85 px-1 text-[9px] font-bold uppercase text-white">
                          {kind}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          setMomentImages((prev) => prev.filter((_, idx) => idx !== i))
                        }
                        aria-label="移除媒体"
                        className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-rose-500 text-white shadow"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================= MODE 3: ACG EDITOR ================= */}
      {mode === "acg" && (
        <div className="ice-glass mx-auto max-w-3xl space-y-5 rounded-3xl p-6 sm:p-8">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-bold text-[var(--fg-primary)]">
              <Tv className="h-5 w-5 text-indigo-500" />
              <span>{editingAcgId ? `编辑 ACG 档案：${acgTitle}` : "新增追番 / 游戏 / 歌单记录"}</span>
            </h2>
            {editingAcgId && (
              <button
                type="button"
                onClick={resetAcgForm}
                className="inline-flex items-center gap-1 text-xs font-medium text-sky-600 hover:underline dark:text-sky-300"
              >
                <RotateCcw className="h-3.5 w-3.5" /> 改为新增
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--fg-secondary)]">
                作品名称 *
              </label>
              <input
                type="text"
                value={acgTitle}
                onChange={(e) => setAcgTitle(e.target.value)}
                placeholder="例如：冰菓 / 蔚蓝档案 / 轻音少女"
                className="w-full rounded-2xl border border-sky-300/40 bg-white/55 px-3.5 py-2 text-sm text-[var(--fg-primary)] focus:border-sky-400 focus:outline-none dark:bg-slate-900/45"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--fg-secondary)]">
                原名 / 日文名（选填）
              </label>
              <input
                type="text"
                value={acgOriginalTitle}
                onChange={(e) => setAcgOriginalTitle(e.target.value)}
                placeholder="例如：氷菓"
                className="w-full rounded-2xl border border-sky-300/40 bg-white/55 px-3.5 py-2 text-sm text-[var(--fg-primary)] focus:border-sky-400 focus:outline-none dark:bg-slate-900/45"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--fg-secondary)]">
                分区类型
              </label>
              <select
                value={acgKind}
                onChange={(e) => setAcgKind(e.target.value as AcgItem["kind"])}
                className="w-full rounded-2xl border border-sky-300/40 bg-white/75 px-3.5 py-2 text-sm text-[var(--fg-primary)] focus:border-sky-400 focus:outline-none dark:bg-slate-900/80"
              >
                <option value="anime">追番动画</option>
                <option value="game">游戏手账</option>
                <option value="music">私藏歌单</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--fg-secondary)]">
                当前状态
              </label>
              <select
                value={acgStatus}
                onChange={(e) => setAcgStatus(e.target.value as AcgItem["status"])}
                className="w-full rounded-2xl border border-sky-300/40 bg-white/75 px-3.5 py-2 text-sm text-[var(--fg-primary)] focus:border-sky-400 focus:outline-none dark:bg-slate-900/80"
              >
                <option value="watching">进行中</option>
                <option value="completed">已完结 / 通关</option>
                <option value="wishlist">心愿单</option>
              </select>
            </div>

            <div>
              <label className="mb-1 flex justify-between text-xs font-semibold text-[var(--fg-secondary)]">
                <span>个人评分</span>
                <span className="font-mono text-sky-600 dark:text-sky-300">
                  ★ {acgRating.toFixed(1)}
                </span>
              </label>
              <input
                type="range"
                min={1}
                max={10}
                step={0.1}
                value={acgRating}
                onChange={(e) => setAcgRating(Number(e.target.value))}
                className="mt-1.5 w-full accent-sky-500"
              />
            </div>

            <div>
              <label className="mb-1 flex justify-between text-xs font-semibold text-[var(--fg-secondary)]">
                <span>完成度进度条</span>
                <span className="font-mono text-sky-600 dark:text-sky-300">
                  {acgProgressPercent}%
                </span>
              </label>
              <input
                type="range"
                min={0}
                max={100}
                step={1}
                value={acgProgressPercent}
                onChange={(e) => setAcgProgressPercent(Number(e.target.value))}
                className="mt-1.5 w-full accent-sky-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--fg-secondary)]">
                进度文字描述
              </label>
              <input
                type="text"
                value={acgProgress}
                onChange={(e) => setAcgProgress(e.target.value)}
                placeholder="例如：12 / 12 话 · 全收集达成"
                className="w-full rounded-2xl border border-sky-300/40 bg-white/55 px-3.5 py-2 text-xs text-[var(--fg-primary)] focus:border-sky-400 focus:outline-none dark:bg-slate-900/45"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--fg-secondary)]">
                封面插画（可选内置或上传）
              </label>
              <div className="flex gap-1.5">
                <select
                  value={
                    BUILTIN_COVERS.some((c) => c.value === acgCover)
                      ? acgCover
                      : ""
                  }
                  onChange={(e) => {
                    if (e.target.value) setAcgCover(e.target.value);
                  }}
                  className="w-full rounded-2xl border border-sky-300/40 bg-white/75 px-3 py-2 text-xs text-[var(--fg-primary)] focus:border-sky-400 focus:outline-none dark:bg-slate-900/80"
                >
                  {BUILTIN_COVERS.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                  {!BUILTIN_COVERS.some((c) => c.value === acgCover) && (
                    <option value="">自定义封面图</option>
                  )}
                </select>
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => triggerUpload("acgCover")}
                  title="上传作品封面"
                  className="flex shrink-0 items-center justify-center rounded-2xl border border-sky-300/45 bg-sky-500/15 px-3 text-sky-700 hover:bg-sky-500/25 dark:text-sky-200"
                >
                  <ImagePlus className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-[var(--fg-secondary)]">
                标签（逗号分隔）
              </label>
              <input
                type="text"
                value={acgTagsText}
                onChange={(e) => setAcgTagsText(e.target.value)}
                className="w-full rounded-2xl border border-sky-300/40 bg-white/55 px-3.5 py-2 text-xs text-[var(--fg-primary)] focus:border-sky-400 focus:outline-none dark:bg-slate-900/45"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-[var(--fg-secondary)]">
                短评与安利理由
              </label>
              <textarea
                value={acgComment}
                onChange={(e) => setAcgComment(e.target.value)}
                rows={4}
                placeholder="写下你的观看感受、神回瞬间或通关吐槽..."
                className="w-full rounded-2xl border border-sky-300/40 bg-white/55 p-3.5 text-sm leading-relaxed text-[var(--fg-primary)] focus:border-sky-400 focus:outline-none dark:bg-slate-900/45"
              />
            </div>
          </div>
        </div>
      )}

      {/* ================= MODE 4: CONTENT MANAGEMENT HUB ================= */}
      {mode === "manage" && (
        <div className="ice-glass space-y-5 rounded-3xl p-5 sm:p-7">
          {!inventoryLoaded ? (
            <div className="mx-auto max-w-md py-10 text-center">
              <Database className="mx-auto h-10 w-10 text-sky-400" />
              <p className="mt-3 text-sm font-semibold text-[var(--fg-primary)]">
                解锁小破站内容管理库
              </p>
              <p className="mt-1 text-xs text-[var(--fg-muted)]">
                输入管理口令后按回车或点击解锁，即可管理全部文章、碎碎念与 ACG 进度。
              </p>
              <div className="mt-5 flex items-center justify-center gap-2">
                <div className="relative">
                  <input
                    type={showToken ? "text" : "password"}
                    autoComplete="new-password"
                    value={token}
                    onChange={(e) => handleTokenChange(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        void fetchInventory(token);
                      }
                    }}
                    placeholder="请输入管理口令"
                    className="w-56 rounded-xl border border-sky-300/50 bg-white/65 py-2 pl-3.5 pr-9 font-mono text-xs text-[var(--fg-primary)] focus:border-sky-400 focus:outline-none dark:bg-slate-900/55"
                  />
                  <button
                    type="button"
                    onClick={() => setShowToken((v) => !v)}
                    aria-label={showToken ? "隐藏口令" : "显示口令"}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--fg-muted)] hover:text-sky-500"
                  >
                    {showToken ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  </button>
                </div>
                <button
                  type="button"
                  disabled={loadingInventory}
                  onClick={() => void fetchInventory(token)}
                  className="ice-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold disabled:opacity-60"
                >
                  {loadingInventory ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <KeyRound className="h-3.5 w-3.5" />
                  )}
                  解锁载入
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Sub-tabs */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sky-300/25 pb-4">
                <div className="flex flex-wrap gap-2">
                  {[
                    {
                      id: "posts",
                      label: `文章 (${managedPosts.length})`,
                      icon: BookOpen,
                    },
                    {
                      id: "moments",
                      label: `碎碎念 (${managedMoments.length})`,
                      icon: Sparkles,
                    },
                    {
                      id: "acg",
                      label: `二次元 ACG (${managedAcg.length})`,
                      icon: Tv,
                    },
                    {
                      id: "friends",
                      label: `友链墙 (${managedFriends.length})`,
                      icon: HeartHandshake,
                    },
                    {
                      id: "bgm",
                      label: `BGM 歌单 (${managedBgm.length})`,
                      icon: Music2,
                    },
                  ].map((st) => {
                    const Icon = st.icon;
                    const active = manageTab === st.id;
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => {
                          setManageTab(st.id as ManageTab);
                          setConfirmDeleteKey(null);
                        }}
                        className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                          active
                            ? "ice-btn-primary"
                            : "border border-sky-300/35 bg-white/45 text-[var(--fg-secondary)] hover:border-sky-400 dark:bg-slate-900/40"
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        {st.label}
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    if (manageTab === "posts") {
                      resetPostForm();
                      setMode("post");
                    } else if (manageTab === "moments") {
                      resetMomentForm();
                      setMode("moment");
                    } else {
                      resetAcgForm();
                      setMode("acg");
                    }
                  }}
                  className="inline-flex items-center gap-1 rounded-full border border-sky-400/50 bg-sky-500/15 px-3.5 py-1.5 text-xs font-semibold text-sky-700 hover:bg-sky-500/25 dark:text-sky-200"
                >
                  <Plus className="h-3.5 w-3.5" />
                  新增条目
                </button>
              </div>

              {/* Posts Management List */}
              {manageTab === "posts" && (
                <div className="space-y-3">
                  {managedPosts.map((post) => {
                    const delKey = `post:${post.slug}`;
                    const confirming = confirmDeleteKey === delKey;
                    const busy = deletingKey === delKey;
                    return (
                      <div
                        key={post.slug}
                        className="flex flex-col justify-between gap-3 rounded-2xl border border-sky-300/30 bg-white/45 p-4 sm:flex-row sm:items-center dark:bg-slate-900/40"
                      >
                        <div className="flex items-center gap-3.5 min-w-0">
                          <img
                            src={getOptimizedImageUrl(post.cover, 320, 78)}
                            alt={post.title}
                            loading="lazy"
                            decoding="async"
                            className="h-14 w-22 shrink-0 rounded-xl object-cover border border-white/60"
                          />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-[var(--fg-primary)]">
                              {post.title}
                            </p>
                            <p className="mt-0.5 text-xs text-[var(--fg-muted)]">
                              {post.category} · {post.date} · {post.wordCount} 字 ·{" "}
                              <span className="font-mono">{post.slug}</span>
                            </p>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          <button
                            type="button"
                            onClick={() => startEditPost(post)}
                            className="inline-flex items-center gap-1 rounded-xl border border-sky-300/50 bg-sky-500/12 px-3 py-1.5 text-xs font-semibold text-sky-700 hover:bg-sky-500/25 dark:text-sky-200"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                            编辑
                          </button>

                          {confirming ? (
                            <>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => void handleDelete("post", post.slug)}
                                className="inline-flex items-center gap-1 rounded-xl bg-rose-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-600 disabled:opacity-60"
                              >
                                {busy ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  <Trash2 className="h-3.5 w-3.5" />
                                )}
                                确认删除
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteKey(null)}
                                className="rounded-xl border border-slate-300/50 px-2.5 py-1.5 text-xs text-[var(--fg-muted)]"
                              >
                                取消
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteKey(delKey)}
                              className="inline-flex items-center gap-1 rounded-xl border border-rose-300/50 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-500/20 dark:text-rose-300"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              删除
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Moments Management List */}
              {manageTab === "moments" && (
                <div className="space-y-3">
                  {managedMoments.map((m) => {
                    const delKey = `moment:${m.id}`;
                    const confirming = confirmDeleteKey === delKey;
                    const busy = deletingKey === delKey;
                    return (
                      <div
                        key={m.id}
                        className="flex flex-col justify-between gap-3 rounded-2xl border border-sky-300/30 bg-white/45 p-4 sm:flex-row sm:items-center dark:bg-slate-900/40"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--fg-muted)]">
                            <span className="font-semibold text-sky-600 dark:text-sky-300">
                              {m.mood}
                            </span>
                            <span>·</span>
                            <span className="font-mono">{m.date}</span>
                            {m.images && m.images.length > 0 && (
                              <span>· 📷 {m.images.length} 张配图</span>
                            )}
                          </div>
                          <p className="mt-1 line-clamp-2 text-sm text-[var(--fg-primary)]">
                            {m.content}
                          </p>
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          <button
                            type="button"
                            onClick={() => startEditMoment(m)}
                            className="inline-flex items-center gap-1 rounded-xl border border-sky-300/50 bg-sky-500/12 px-3 py-1.5 text-xs font-semibold text-sky-700 hover:bg-sky-500/25 dark:text-sky-200"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                            编辑
                          </button>

                          {confirming ? (
                            <>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => void handleDelete("moment", m.id)}
                                className="inline-flex items-center gap-1 rounded-xl bg-rose-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-600 disabled:opacity-60"
                              >
                                {busy ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  <Trash2 className="h-3.5 w-3.5" />
                                )}
                                确认删除
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteKey(null)}
                                className="rounded-xl border border-slate-300/50 px-2.5 py-1.5 text-xs text-[var(--fg-muted)]"
                              >
                                取消
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteKey(delKey)}
                              className="inline-flex items-center gap-1 rounded-xl border border-rose-300/50 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-500/20 dark:text-rose-300"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              删除
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* ACG Management List */}
              {manageTab === "acg" && (
                <div className="space-y-3">
                  {managedAcg.map((item) => {
                    const delKey = `acg:${item.id}`;
                    const confirming = confirmDeleteKey === delKey;
                    const busy = deletingKey === delKey;
                    return (
                      <div
                        key={item.id}
                        className="flex flex-col justify-between gap-3 rounded-2xl border border-sky-300/30 bg-white/45 p-4 sm:flex-row sm:items-center dark:bg-slate-900/40"
                      >
                        <div className="flex items-center gap-3.5 min-w-0">
                          <img
                            src={getOptimizedImageUrl(item.cover, 320, 78)}
                            alt={item.title}
                            loading="lazy"
                            decoding="async"
                            className="h-14 w-22 shrink-0 rounded-xl object-cover border border-white/60"
                          />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-[var(--fg-primary)]">
                              {item.title}{" "}
                              <span className="font-mono text-xs text-sky-600 dark:text-sky-300">
                                ★{item.rating.toFixed(1)}
                              </span>
                            </p>
                            <p className="mt-0.5 text-xs text-[var(--fg-muted)]">
                              {item.kind === "anime"
                                ? "追番"
                                : item.kind === "game"
                                  ? "游戏"
                                  : "歌单"}{" "}
                              · {item.progress} ({item.progressPercent}%)
                            </p>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          <button
                            type="button"
                            onClick={() => startEditAcg(item)}
                            className="inline-flex items-center gap-1 rounded-xl border border-sky-300/50 bg-sky-500/12 px-3 py-1.5 text-xs font-semibold text-sky-700 hover:bg-sky-500/25 dark:text-sky-200"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                            编辑进度
                          </button>

                          {confirming ? (
                            <>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => void handleDelete("acg", item.id)}
                                className="inline-flex items-center gap-1 rounded-xl bg-rose-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-600 disabled:opacity-60"
                              >
                                {busy ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  <Trash2 className="h-3.5 w-3.5" />
                                )}
                                确认删除
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteKey(null)}
                                className="rounded-xl border border-slate-300/50 px-2.5 py-1.5 text-xs text-[var(--fg-muted)]"
                              >
                                取消
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteKey(delKey)}
                              className="inline-flex items-center gap-1 rounded-xl border border-rose-300/50 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-500/20 dark:text-rose-300"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              删除
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Friends Management Tab */}
              {manageTab === "friends" && (
                <div className="space-y-5">
                  <div className="rounded-2xl border border-sky-300/40 bg-sky-500/8 p-4 sm:p-5">
                    <div className="mb-3 flex items-center justify-between">
                      <span className="text-xs font-bold text-sky-700 dark:text-sky-200">
                        {editingFriendId ? `✏️ 编辑友链：${friendName}` : "✨ 新增友链卡片"}
                      </span>
                      {editingFriendId && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingFriendId(null);
                            setFriendName("");
                            setFriendUrl("");
                            setFriendDesc("");
                          }}
                          className="text-xs text-sky-600 hover:underline dark:text-sky-300"
                        >
                          取消编辑
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <input
                        type="text"
                        value={friendName}
                        onChange={(e) => setFriendName(e.target.value)}
                        placeholder="好友站点名称 *"
                        className="rounded-xl border border-sky-300/40 bg-white/60 px-3 py-2 text-xs text-[var(--fg-primary)] focus:border-sky-400 focus:outline-none dark:bg-slate-900/50"
                      />
                      <input
                        type="url"
                        value={friendUrl}
                        onChange={(e) => setFriendUrl(e.target.value)}
                        placeholder="站点链接 https://... *"
                        className="rounded-xl border border-sky-300/40 bg-white/60 px-3 py-2 font-mono text-xs text-[var(--fg-primary)] focus:border-sky-400 focus:outline-none dark:bg-slate-900/50"
                      />
                      <div className="flex gap-1.5">
                        <input
                          type="text"
                          value={friendAvatar}
                          onChange={(e) => setFriendAvatar(e.target.value)}
                          placeholder="头像图片 URL"
                          className="w-full rounded-xl border border-sky-300/40 bg-white/60 px-3 py-2 font-mono text-xs text-[var(--fg-primary)] focus:border-sky-400 focus:outline-none dark:bg-slate-900/50"
                        />
                        <button
                          type="button"
                          disabled={uploading}
                          onClick={() => triggerUpload("friendAvatar")}
                          title="上传好友头像"
                          className="rounded-xl border border-sky-300/45 bg-sky-500/15 px-3 text-sky-700 hover:bg-sky-500/25 dark:text-sky-200"
                        >
                          <ImagePlus className="h-4 w-4" />
                        </button>
                      </div>
                      <input
                        type="text"
                        value={friendTag}
                        onChange={(e) => setFriendTag(e.target.value)}
                        placeholder="标签（例如：二次元 / 前端大佬）"
                        className="rounded-xl border border-sky-300/40 bg-white/60 px-3 py-2 text-xs text-[var(--fg-primary)] focus:border-sky-400 focus:outline-none dark:bg-slate-900/50"
                      />
                      <input
                        type="text"
                        value={friendDesc}
                        onChange={(e) => setFriendDesc(e.target.value)}
                        placeholder="一句话简介..."
                        className="rounded-xl border border-sky-300/40 bg-white/60 px-3 py-2 text-xs text-[var(--fg-primary)] focus:border-sky-400 focus:outline-none sm:col-span-2 dark:bg-slate-900/50"
                      />
                    </div>
                    <div className="mt-3 flex justify-end">
                      <button
                        type="button"
                        disabled={publishing}
                        onClick={() => void handleSaveFriend()}
                        className="ice-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold disabled:opacity-60"
                      >
                        <Send className="h-3.5 w-3.5" />
                        {editingFriendId ? "保存友链修改" : "添加到友链墙"}
                      </button>
                    </div>
                  </div>

                  <div className="space-y-3">
                    {managedFriends.map((f) => {
                      const delKey = `friend:${f.id}`;
                      const confirming = confirmDeleteKey === delKey;
                      const busy = deletingKey === delKey;
                      return (
                        <div
                          key={f.id}
                          className="flex flex-col justify-between gap-3 rounded-2xl border border-sky-300/30 bg-white/45 p-4 sm:flex-row sm:items-center dark:bg-slate-900/40"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <img
                              src={getOptimizedImageUrl(f.avatar, 320, 78)}
                              alt={f.name}
                              loading="lazy"
                              decoding="async"
                              className="h-12 w-12 shrink-0 rounded-xl object-cover border border-white/60"
                            />
                            <div className="min-w-0">
                              <p className="truncate text-sm font-bold text-[var(--fg-primary)]">
                                {f.name}{" "}
                                <span className="font-normal text-xs text-sky-600 dark:text-sky-300">
                                  · {f.tag}
                                </span>
                              </p>
                              <p className="truncate font-mono text-[11px] text-[var(--fg-muted)]">
                                {f.url}
                              </p>
                            </div>
                          </div>

                          <div className="flex shrink-0 items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingFriendId(f.id);
                                setFriendName(f.name);
                                setFriendUrl(f.url);
                                setFriendAvatar(f.avatar);
                                setFriendDesc(f.desc);
                                setFriendTag(f.tag);
                              }}
                              className="inline-flex items-center gap-1 rounded-xl border border-sky-300/50 bg-sky-500/12 px-3 py-1.5 text-xs font-semibold text-sky-700 hover:bg-sky-500/25 dark:text-sky-200"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                              编辑
                            </button>
                            {confirming ? (
                              <>
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => void handleDelete("friend", f.id)}
                                  className="inline-flex items-center gap-1 rounded-xl bg-rose-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-600"
                                >
                                  确认删除
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteKey(null)}
                                  className="rounded-xl border border-slate-300/50 px-2.5 py-1.5 text-xs text-[var(--fg-muted)]"
                                >
                                  取消
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteKey(delKey)}
                                className="inline-flex items-center gap-1 rounded-xl border border-rose-300/50 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-500/20 dark:text-rose-300"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                删除
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* BGM Playlist Management Tab */}
              {manageTab === "bgm" && (
                <div className="space-y-5">
                  <div className="rounded-2xl border border-sky-300/40 bg-sky-500/8 p-4 sm:p-5">
                    <div className="mb-3 flex items-center justify-between">
                      <span className="text-xs font-bold text-sky-700 dark:text-sky-200">
                        {editingBgmId ? `🎵 编辑曲目：${bgmTitle}` : "🎵 添加云端真歌单曲目（MP3 / FLAC / OGG）"}
                      </span>
                      {editingBgmId && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingBgmId(null);
                            setBgmTitle("");
                            setBgmArtist("");
                            setBgmAudioUrl("");
                            setBgmDuration("");
                          }}
                          className="text-xs text-sky-600 hover:underline dark:text-sky-300"
                        >
                          取消编辑
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <input
                        type="text"
                        value={bgmTitle}
                        onChange={(e) => setBgmTitle(e.target.value)}
                        placeholder="歌曲名称 *"
                        className="rounded-xl border border-sky-300/40 bg-white/60 px-3 py-2 text-xs text-[var(--fg-primary)] focus:border-sky-400 focus:outline-none dark:bg-slate-900/50"
                      />
                      <input
                        type="text"
                        value={bgmArtist}
                        onChange={(e) => setBgmArtist(e.target.value)}
                        placeholder="歌手 / 动漫 OST 来源"
                        className="rounded-xl border border-sky-300/40 bg-white/60 px-3 py-2 text-xs text-[var(--fg-primary)] focus:border-sky-400 focus:outline-none dark:bg-slate-900/50"
                      />
                      <div className="flex gap-1.5 sm:col-span-2">
                        <input
                          type="text"
                          value={bgmAudioUrl}
                          onChange={(e) => setBgmAudioUrl(e.target.value)}
                          placeholder="音频直链（支持粘贴 R2/CDN URL，或点击右侧直接上传 MP3/FLAC；留空则为内置八音盒）"
                          className="w-full rounded-xl border border-sky-300/40 bg-white/60 px-3 py-2 font-mono text-xs text-[var(--fg-primary)] focus:border-sky-400 focus:outline-none dark:bg-slate-900/50"
                        />
                        <button
                          type="button"
                          disabled={uploading}
                          onClick={() => audioInputRef.current?.click()}
                          className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-sky-300/45 bg-sky-500/15 px-3 text-xs font-semibold text-sky-700 hover:bg-sky-500/25 dark:text-sky-200"
                        >
                          {uploading ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <CloudUpload className="h-3.5 w-3.5" />
                          )}
                          上传音频
                        </button>
                      </div>
                      <div className="flex gap-1.5">
                        <input
                          type="text"
                          value={bgmCover}
                          onChange={(e) => setBgmCover(e.target.value)}
                          placeholder="封面图路径"
                          className="w-full rounded-xl border border-sky-300/40 bg-white/60 px-3 py-2 font-mono text-xs text-[var(--fg-primary)] focus:border-sky-400 focus:outline-none dark:bg-slate-900/50"
                        />
                        <button
                          type="button"
                          disabled={uploading}
                          onClick={() => triggerUpload("bgmCover")}
                          title="上传歌曲封面"
                          className="rounded-xl border border-sky-300/45 bg-sky-500/15 px-3 text-sky-700 hover:bg-sky-500/25 dark:text-sky-200"
                        >
                          <ImagePlus className="h-4 w-4" />
                        </button>
                      </div>
                      <input
                        type="text"
                        value={bgmDuration}
                        onChange={(e) => setBgmDuration(e.target.value)}
                        placeholder="时长标注（选填，例如 03:45）"
                        className="rounded-xl border border-sky-300/40 bg-white/60 px-3 py-2 font-mono text-xs text-[var(--fg-primary)] focus:border-sky-400 focus:outline-none dark:bg-slate-900/50"
                      />
                    </div>
                    <div className="mt-3 flex justify-end">
                      <button
                        type="button"
                        disabled={publishing}
                        onClick={() => void handleSaveBgm()}
                        className="ice-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold disabled:opacity-60"
                      >
                        <Send className="h-3.5 w-3.5" />
                        {editingBgmId ? "保存曲目修改" : "添加到 BGM 歌单"}
                      </button>
                    </div>
                  </div>

                  <div className="space-y-3">
                    {managedBgm.map((b) => {
                      const delKey = `bgm:${b.id}`;
                      const confirming = confirmDeleteKey === delKey;
                      const busy = deletingKey === delKey;
                      return (
                        <div
                          key={b.id}
                          className="flex flex-col justify-between gap-3 rounded-2xl border border-sky-300/30 bg-white/45 p-4 sm:flex-row sm:items-center dark:bg-slate-900/40"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <img
                              src={getOptimizedImageUrl(b.cover, 320, 78)}
                              alt={b.title}
                              loading="lazy"
                              decoding="async"
                              className="h-12 w-12 shrink-0 rounded-xl object-cover border border-white/60"
                            />
                            <div className="min-w-0">
                              <p className="truncate text-sm font-bold text-[var(--fg-primary)]">
                                {b.audioUrl ? "🎵 " : "❄️ "}
                                {b.title}
                              </p>
                              <p className="truncate text-xs text-[var(--fg-muted)]">
                                {b.artist} · {b.audioUrl ? "云端真音频" : "内置冰晶八音盒"}
                              </p>
                            </div>
                          </div>

                          <div className="flex shrink-0 items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingBgmId(b.id);
                                setBgmTitle(b.title);
                                setBgmArtist(b.artist);
                                setBgmAudioUrl(b.audioUrl || "");
                                setBgmCover(b.cover);
                                setBgmDuration(b.duration || "");
                              }}
                              className="inline-flex items-center gap-1 rounded-xl border border-sky-300/50 bg-sky-500/12 px-3 py-1.5 text-xs font-semibold text-sky-700 hover:bg-sky-500/25 dark:text-sky-200"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                              编辑
                            </button>
                            {confirming ? (
                              <>
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => void handleDelete("bgm", b.id)}
                                  className="inline-flex items-center gap-1 rounded-xl bg-rose-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-600"
                                >
                                  确认删除
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteKey(null)}
                                  className="rounded-xl border border-slate-300/50 px-2.5 py-1.5 text-xs text-[var(--fg-muted)]"
                                >
                                  取消
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteKey(delKey)}
                                className="inline-flex items-center gap-1 rounded-xl border border-rose-300/50 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-500/20 dark:text-rose-300"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                删除
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
