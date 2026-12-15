import type { BgmTrackItem } from "@/lib/content";

export interface LyricLine {
  time: number;
  text: string;
  sub?: string;
}

export const BUILTIN_LYRICS: Record<string, LyricLine[]> = {
  "crystal-snowfall": [
    { time: 0, text: "雪之华 · Crystal Music Box", sub: "Maki Ambient Synth · 冬日八音盒" },
    { time: 6, text: "细碎的六角雪花落在窗沿上", sub: "Snowflakes resting softly on the winter sill" },
    { time: 13, text: "零下两度的清冽空气里，八音盒轻轻转动" },
    { time: 20, text: "把代码与未写完的故事折进蓝色星光" },
    { time: 28, text: "远处的街灯折射出一层温柔的毛玻璃光晕" },
    { time: 36, text: "这一刻不需要赶路，只需静静听雪落下 ❄️" },
    { time: 45, text: "每一片结晶都在黑胶唱片里慢慢旋转" },
    { time: 54, text: "愿冬夜的星河与温暖可可，始终陪在你身旁 ✨" },
  ],
  "northern-frieren": [
    { time: 0, text: "北境苍月草 · Frieren Lullaby", sub: "Maki Fantasy Piano · 芙莉莲旅途" },
    { time: 6, text: "去往灵魂长眠之地的漫长北境旅途" },
    { time: 14, text: "漫天蓝色苍月草花瓣在雪原上轻轻起舞" },
    { time: 22, text: "哪怕只是短暂的十年，也足以照亮往后千年" },
    { time: 31, text: "钢琴声如北风拂过古老石碑，温柔而悠长" },
    { time: 40, text: "“要是能早一点去了解人类就好了呢” 💙" },
    { time: 50, text: "愿你在重温的每个冬天，都被温柔以待 ❄️" },
  ],
  "aurora-lullaby": [
    { time: 0, text: "极光夜曲 · Glacier Nocturne", sub: "Snowfield Lo-Fi · 深夜冰川" },
    { time: 6, text: "当整座城市沉入深蓝的极光雪夜" },
    { time: 14, text: "键盘的微光像一颗孤独却温柔的北极星" },
    { time: 22, text: "低沉和弦漫过冰川，把白天的喧嚣轻轻抚平" },
    { time: 31, text: "窗外风声很轻，耳机里的世界很安静" },
    { time: 40, text: "慢慢呼吸，把烦恼交给缓缓流淌的蓝调夜曲 🌙" },
    { time: 50, text: "明天醒来，又会是晴朗透亮的初雪清晨 ✨" },
  ],
  "astral-snow-express": [
    { time: 0, text: "星穹初雪列车 · Starlight Bell", sub: "Astral Crystal Box · 雅利洛-VI" },
    { time: 6, text: "汽笛鸣响，列车穿过雅利洛-VI 的漫天白雪" },
    { time: 14, text: "车厢窗外是流动的银河、碎星与冰晶极光" },
    { time: 22, text: "清脆的星光铃音敲响新一轮的开拓旅程" },
    { time: 31, text: "愿此行，终抵群星 ✨" },
    { time: 40, text: "无论下一站去往哪片星海，旋律始终同行 🚂" },
  ],
  "winter-window": [
    { time: 0, text: "窗边的热可可 · Blue Hour", sub: "KyoAni Café Mood · 午后蓝调" },
    { time: 6, text: "午后四点的光线把云层染成温柔的蔚蓝与樱粉" },
    { time: 14, text: "杯沿升起一缕热可可的甜香，氤氲了玻璃窗" },
    { time: 22, text: "像京都动画镜头里缓慢摇过的那个冬天" },
    { time: 30, text: "轻快的音符跳跃在琴键与暖气片之间" },
    { time: 39, text: "和 Maki Cat 一起摸鱼听歌，就是最好的时光 🐾" },
  ],
};

const LRC_TIMESTAMP_RE = /\[(\d{1,3}):(\d{2})(?:[.:](\d{1,3}))?\]/g;
const LRC_META_LINE_RE =
  /^\s*\[(?:ti|ar|al|au|by|re|ve|length|tool):[^\]]*\]\s*$/i;

export function parseLyricsText(raw: string, totalSec: number): LyricLine[] {
  const lines = raw.replace(/\r\n/g, "\n").split("\n");

  let offsetSec = 0;
  for (const line of lines) {
    const offMatch = line.match(/^\s*\[offset:\s*([+-]?\d+)\s*\]\s*$/i);
    if (offMatch) {
      offsetSec = parseInt(offMatch[1], 10) / 1000;
      break;
    }
  }

  const timedEntries: Array<{ time: number; text: string; order: number }> = [];
  let order = 0;

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed || LRC_META_LINE_RE.test(trimmed)) continue;
    if (/^\s*\[offset:\s*[+-]?\d+\s*\]\s*$/i.test(trimmed)) continue;

    LRC_TIMESTAMP_RE.lastIndex = 0;
    const times: number[] = [];
    let m: RegExpExecArray | null;
    while ((m = LRC_TIMESTAMP_RE.exec(trimmed)) !== null) {
      const min = parseInt(m[1], 10);
      const sec = parseInt(m[2], 10);
      const fracRaw = m[3] || "0";
      const frac =
        fracRaw.length === 1
          ? parseInt(fracRaw, 10) / 10
          : fracRaw.length === 2
            ? parseInt(fracRaw, 10) / 100
            : parseInt(fracRaw.slice(0, 3), 10) / 1000;
      times.push(Math.max(0, min * 60 + sec + frac + offsetSec));
    }

    if (times.length > 0) {
      const text = trimmed.replace(LRC_TIMESTAMP_RE, "").trim();
      if (!text) continue;
      for (const t of times) {
        timedEntries.push({ time: t, text, order: order++ });
      }
    }
  }

  if (timedEntries.length > 0) {
    timedEntries.sort((a, b) => a.time - b.time || a.order - b.order);
    const merged: LyricLine[] = [];
    for (const entry of timedEntries) {
      const prev = merged[merged.length - 1];
      if (prev && Math.abs(prev.time - entry.time) < 0.06) {
        if (!prev.sub) {
          prev.sub = entry.text;
        } else {
          prev.sub = `${prev.sub} · ${entry.text}`;
        }
      } else {
        merged.push({ time: entry.time, text: entry.text });
      }
    }
    return merged;
  }

  const plainLines = lines
    .map((l) => l.trim())
    .filter((l) => l && !LRC_META_LINE_RE.test(l));
  if (plainLines.length === 0) return [];

  const safeDur = Math.max(30, totalSec || 180);
  const startPad = Math.min(4, safeDur * 0.04);
  const usable = Math.max(10, safeDur - startPad - 4);
  const step = usable / Math.max(plainLines.length, 1);

  return plainLines.map((text, idx) => ({
    time: Number((startPad + idx * step).toFixed(2)),
    text,
  }));
}

export function getLyricsForTrack(
  track: BgmTrackItem,
  totalSec: number
): LyricLine[] {
  if (track.lyrics?.trim()) {
    const parsed = parseLyricsText(track.lyrics, totalSec);
    if (parsed.length > 0) return parsed;
  }
  if (BUILTIN_LYRICS[track.id]) return BUILTIN_LYRICS[track.id];
  return [
    { time: 0, text: track.title, sub: `${track.artist} · 云端臻选音频` },
    { time: 8, text: "纯享旋律流淌中，戴上耳机沉浸这一刻 🎧" },
    { time: 18, text: "窗外雪落无声，冰晶唱片正在流淌冬日旋律 ❄️" },
    { time: 30, text: "支持全站切页不断音与 1% 精准音量微调 ✨" },
    { time: 44, text: "可在后台歌单管理上传 .lrc 歌词或粘贴纯文本歌词 💬" },
  ];
}

/**
 * Shift all [mm:ss.xx] timestamps in an LRC document by `deltaSeconds` (positive = later, negative = earlier)
 */
export function shiftLrcTimestamps(raw: string, deltaSeconds: number): string {
  if (!Number.isFinite(deltaSeconds) || deltaSeconds === 0) return raw;
  return raw.replace(
    /\[(\d{1,3}):(\d{2})(?:[.:](\d{1,3}))?\]/g,
    (_full, mStr: string, sStr: string, fStr?: string) => {
      const min = parseInt(mStr, 10);
      const sec = parseInt(sStr, 10);
      const frac = fStr
        ? fStr.length === 1
          ? parseInt(fStr, 10) / 10
          : fStr.length === 2
            ? parseInt(fStr, 10) / 100
            : parseInt(fStr.slice(0, 3), 10) / 1000
        : 0;
      const next = Math.max(0, min * 60 + sec + frac + deltaSeconds);
      const outMin = Math.floor(next / 60);
      const outSec = Math.floor(next % 60);
      const outCs = Math.round((next - Math.floor(next)) * 100);
      const adjSec = outCs >= 100 ? outSec + 1 : outSec;
      const adjCs = outCs >= 100 ? 0 : outCs;
      const finalMin = adjSec >= 60 ? outMin + 1 : outMin;
      const finalSec = adjSec >= 60 ? adjSec - 60 : adjSec;
      return `[${String(finalMin).padStart(2, "0")}:${String(finalSec).padStart(2, "0")}.${String(adjCs).padStart(2, "0")}]`;
    }
  );
}
