import type { Metadata } from "next";
import { EditorialPageHeader } from "@/components/EditorialPageHeader";
import { FocusStudio } from "@/components/FocusStudio";

export const metadata: Metadata = {
  title: "雪境自习室 & 工具台",
  description:
    "Maki Cat の小破站专注番茄钟、全屏雪境时钟屏保、每日待办清单与 LRC 歌词时间轴校准工具台。",
};

export default function FocusPage() {
  return (
    <div className="space-y-8">
      <EditorialPageHeader
        chapter="10"
        enTag="FOCUS STUDIO // POMODORO & TOOLS"
        ghostWord="FOCUS"
        title="雪境自习室"
        accentSuffix="· 专注与工具台"
        description="配着冬日黑胶旋律安静学习与写代码：内置番茄钟、一键全屏雪境时钟屏保、每日待办、LRC 歌词时间轴校准器与二次元颜文字快捷箱。"
        jpVertical="静心专注，听雪自习。"
        metrics={[
          { value: "25M", label: "POMODORO" },
          { value: "LRC", label: "SHIFTER" },
        ]}
      />

      <FocusStudio />
    </div>
  );
}
