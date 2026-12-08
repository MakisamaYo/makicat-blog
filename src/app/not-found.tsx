import Link from "next/link";
import { Home, Snowflake } from "lucide-react";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-lg items-center justify-center">
      <div className="ice-glass w-full rounded-[2rem] p-10 text-center">
        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-gradient-to-br from-sky-400 to-indigo-500 text-white shadow-lg shadow-sky-400/35">
          <Snowflake className="h-8 w-8 animate-spin-slow" />
        </span>
        <p className="mt-5 font-mono text-5xl font-extrabold ice-text-gradient">
          404
        </p>
        <h1 className="mt-2 text-xl font-bold text-[var(--fg-primary)]">
          这片雪地还没有留下足迹
        </h1>
        <p className="mt-2 text-sm text-[var(--fg-secondary)]">
          你寻找的页面可能已经融化在冬日晨光里，不如先回到雪境首页看看吧。
        </p>
        <Link
          href="/"
          className="ice-btn-primary mt-6 inline-flex items-center gap-2 rounded-2xl px-5 py-2.5 text-sm font-semibold"
        >
          <Home className="h-4 w-4" />
          返回雪境首页
        </Link>
      </div>
    </div>
  );
}
