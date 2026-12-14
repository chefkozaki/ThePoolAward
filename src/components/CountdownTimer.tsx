"use client";

import { useEffect, useState } from "react";
import { Clock } from "lucide-react";

interface CountdownTimerProps {
  targetMs: number | null;
  status: "UPCOMING" | "OPEN" | "CLOSED";
}

interface TimeParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

function getRemaining(targetMs: number | null): TimeParts | null {
  if (!targetMs) return null;
  const diff = Math.max(0, targetMs - Date.now());
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);
  return { days, hours, minutes, seconds };
}

export function CountdownTimer({ targetMs, status }: CountdownTimerProps) {
  const [remaining, setRemaining] = useState<TimeParts | null>(() =>
    getRemaining(targetMs)
  );

  useEffect(() => {
    if (!targetMs) return;
    setRemaining(getRemaining(targetMs));
    const timer = setInterval(() => {
      setRemaining(getRemaining(targetMs));
    }, 1000);
    return () => clearInterval(timer);
  }, [targetMs]);

  if (status === "CLOSED") {
    return (
      <div className="inline-flex items-center gap-2 rounded-[4px] border border-white/[0.1] bg-[#0b0e11]/80 px-3.5 py-2 text-xs font-medium text-[#a1adb8]">
        <Clock className="h-3.5 w-3.5 text-[#6e7b88]" strokeWidth={1.75} />
        Cổng bình chọn đã đóng
      </div>
    );
  }

  if (!targetMs || !remaining) {
    return null;
  }

  const label =
    status === "UPCOMING"
      ? "Mở cổng bình chọn sau"
      : "Thời gian bình chọn còn lại";

  const items = [
    { value: remaining.days, unit: "Ngày" },
    { value: remaining.hours, unit: "Giờ" },
    { value: remaining.minutes, unit: "Phút" },
    { value: remaining.seconds, unit: "Giây" },
  ];

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="inline-flex items-center gap-2 text-xs font-medium text-[#a1adb8]">
        <Clock className="h-3.5 w-3.5 text-[#38bdf8]" strokeWidth={1.75} />
        {label}
      </div>
      <div className="grid w-full max-w-[340px] grid-cols-4 gap-2 sm:flex sm:w-auto sm:max-w-none sm:items-center sm:gap-3">
        {items.map((item) => (
          <div
            key={item.unit}
            className="flex min-w-0 flex-col items-center rounded-[6px] border border-white/[0.1] bg-[#0b0e11]/90 px-2 py-2 sm:min-w-[78px] sm:px-3 sm:py-2.5"
          >
            <span className="font-display text-2xl font-bold tabular-nums text-[#f8fafc] sm:text-3xl">
              {String(item.value).padStart(2, "0")}
            </span>
            <span className="mt-0.5 text-[11px] font-medium text-[#6e7b88]">
              {item.unit}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
