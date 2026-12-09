"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  ShieldCheck,
  Snowflake,
  Sparkles,
} from "lucide-react";

export function AdminLoginForm() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password.trim() || submitting) return;

    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: password.trim() }),
      });

      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setError(data.error || "管理口令不正确");
        return;
      }

      router.refresh();
    } catch {
      setError("网络请求失败，请稍后再试");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[68vh] max-w-md flex-col justify-center py-8">
      <div className="ice-glass-strong relative overflow-hidden rounded-[2rem] border border-white/65 p-7 shadow-[0_24px_70px_-18px_rgba(14,165,233,0.38)] sm:p-9 dark:border-sky-300/30">
        {/* Pastel Ribbon */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-sky-400 via-cyan-300 to-pink-300"
        />

        <div className="flex flex-col items-center text-center">
          <div className="relative mb-4 flex h-16 w-16 items-center justify-center rounded-[1.4rem] bg-gradient-to-br from-sky-400 via-cyan-400 to-indigo-500 text-white shadow-lg shadow-sky-400/40">
            <Lock className="h-7 w-7" />
            <span className="absolute -right-1.5 -top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-white text-xs shadow-sm dark:bg-slate-900">
              🐾
            </span>
          </div>

          <div className="ice-pill inline-flex items-center gap-1.5 rounded-full px-3 py-0.5 text-[11px] font-bold text-sky-700 dark:text-sky-200">
            <ShieldCheck className="h-3.5 w-3.5 text-sky-500" />
            <span>SERVER-GATED BACKEND</span>
          </div>

          <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-[var(--fg-primary)]">
            Maki Cat 后台管理中心
          </h1>
          <p className="mt-1.5 text-xs leading-relaxed text-[var(--fg-secondary)]">
            受服务端签名 HttpOnly Cookie 保护的独立后台，登录后可管理文章、碎碎念、评论审核、二次元清单、友链、歌单与 UID 名片。
          </p>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="admin-password"
              className="mb-1.5 block text-xs font-bold text-[var(--fg-secondary)]"
            >
              站长管理口令
            </label>
            <div className="relative">
              <input
                id="admin-password"
                type={showPwd ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoFocus
                autoComplete="current-password"
                placeholder="请输入站长口令解锁后台..."
                className="w-full rounded-2xl border border-sky-300/50 bg-white/75 px-4 py-3 pr-11 text-sm text-[var(--fg-primary)] placeholder:text-[var(--fg-muted)] focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/25 dark:bg-slate-900/60"
              />
              <button
                type="button"
                onClick={() => setShowPwd((v) => !v)}
                aria-label={showPwd ? "隐藏口令" : "显示口令"}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-[var(--fg-muted)] transition hover:text-sky-500"
              >
                {showPwd ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-300/50 bg-rose-500/12 px-3.5 py-2 text-xs font-medium text-rose-600 dark:text-rose-300">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || !password.trim()}
            className="ice-btn-primary flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-55"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>正在校验服务端会话...</span>
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                <span>验证身份并进入后台</span>
              </>
            )}
          </button>
        </form>

        <div className="mt-6 flex items-center justify-between border-t border-sky-300/25 pt-4 text-xs text-[var(--fg-muted)]">
          <Link
            href="/"
            className="inline-flex items-center gap-1 font-medium text-sky-600 transition hover:underline dark:text-sky-300"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            返回小破站首页
          </Link>
          <span className="inline-flex items-center gap-1">
            <Snowflake className="h-3 w-3 text-sky-400" />
            7 天安全免登
          </span>
        </div>
      </div>
    </div>
  );
}
