"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  BarChart3,
  FolderKanban,
  Loader2,
  TrendingUp,
  Users,
  Vote,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { CategoryStatistic } from "@/lib/awards";

interface OverviewResponse {
  kpis: {
    totalVotes: number;
    uniqueVoters: number;
    totalCategories: number;
    publishedCategories: number;
    totalNominees: number;
    completionRate: number;
    votingStatus: "UPCOMING" | "OPEN" | "CLOSED";
  };
  dailyTrend: Array<{ date: string; label: string; votes: number }>;
  categories: CategoryStatistic[];
}

export function AdminOverviewClient() {
  const [data, setData] = useState<OverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/overview")
      .then((res) => res.json())
      .then((json) => {
        if (!active) return;
        if (json.error) {
          setError(json.error);
        } else {
          setData(json);
        }
      })
      .catch(() => {
        if (active) setError("Không thể tải dữ liệu tổng quan.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-[#38bdf8]" strokeWidth={1.75} />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-[6px] border border-rose-500/35 bg-rose-500/10 p-6 text-sm text-rose-200">
        {error || "Lỗi tải dữ liệu"}
      </div>
    );
  }

  const statusText =
    data.kpis.votingStatus === "OPEN"
      ? "Đang mở bình chọn"
      : data.kpis.votingStatus === "UPCOMING"
        ? "Sắp mở"
        : "Đã đóng";

  const kpiCards = [
    {
      label: "Tổng phiếu bầu",
      value: data.kpis.totalVotes,
      icon: Vote,
      sub: "Phiếu hợp lệ đã ghi nhận",
    },
    {
      label: "Thành viên tham gia",
      value: data.kpis.uniqueVoters,
      icon: Users,
      sub: "Tài khoản Discord duy nhất",
    },
    {
      label: "Hạng mục & đề cử",
      value: `${data.kpis.publishedCategories} / ${data.kpis.totalCategories}`,
      icon: FolderKanban,
      sub: `${data.kpis.totalNominees} đề cử chính thức`,
    },
    {
      label: "Tỷ lệ hoàn thành",
      value: `${data.kpis.completionRate}%`,
      icon: TrendingUp,
      sub: statusText,
    },
  ];

  const categoryStatusLabel: Record<string, string> = {
    PUBLISHED: "Công khai",
    DRAFT: "Nháp",
    CLOSED: "Đã đóng",
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2.5">
            <p className="text-xs font-medium text-[#38bdf8]">
              Dashboard quản trị
            </p>
            <span className="rounded-[4px] border border-white/[0.09] bg-[#11161b] px-2 py-0.5 text-[11px] font-medium text-[#a1adb8]">
              {statusText}
            </span>
          </div>
          <h1 className="font-display mt-1 text-2xl font-bold tracking-tight text-[#f8fafc] sm:text-3xl">
            Tổng quan The Pool Award
          </h1>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link href="/admin/categories" className="btn-secondary min-h-[40px] text-xs">
            Tạo hạng mục
          </Link>
          <Link href="/admin/statistics" className="btn-primary min-h-[40px] text-xs">
            <BarChart3 className="h-4 w-4" strokeWidth={1.75} />
            Xem thống kê chi tiết
          </Link>
        </div>
      </div>

      {/* KPI Grid — 4 columns single row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="surface-card p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#a1adb8]">
                  {card.label}
                </span>
                <Icon className="h-4 w-4 text-[#6e7b88]" strokeWidth={1.75} />
              </div>
              <p className="font-display mt-2 text-2xl font-bold tabular-nums text-[#f8fafc]">
                {card.value}
              </p>
              <p className="mt-1 text-xs text-[#6e7b88]">{card.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Daily Trend Chart */}
      <div className="surface-panel p-5 sm:p-6">
        <h2 className="text-base font-semibold text-[#f8fafc]">
          Xu hướng lượt bình chọn (14 ngày gần nhất)
        </h2>
        <p className="mt-1 text-xs text-[#a1adb8]">
          Số phiếu được gửi theo từng ngày.
        </p>

        <div className="mt-6 h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.dailyTrend}>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="rgba(255, 255, 255, 0.06)"
              />
              <XAxis
                dataKey="label"
                stroke="#475569"
                tick={{ fill: "#a1adb8", fontSize: 11 }}
              />
              <YAxis
                allowDecimals={false}
                stroke="#475569"
                tick={{ fill: "#a1adb8", fontSize: 11 }}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#11161b",
                  borderColor: "rgba(255, 255, 255, 0.14)",
                  borderRadius: "6px",
                  color: "#f8fafc",
                  fontSize: "12px",
                }}
              />
              <Bar
                dataKey="votes"
                name="Số phiếu"
                fill="#0ea5e9"
                radius={[3, 3, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Category Quick Table */}
      <div className="surface-panel p-5 sm:p-6">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-base font-semibold text-[#f8fafc]">
            Tóm tắt theo từng hạng mục
          </h2>
          <Link
            href="/admin/statistics"
            className="inline-flex items-center gap-1 rounded-[4px] text-xs font-medium text-[#38bdf8] hover:text-[#7dd3fc] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0ea5e9]"
          >
            Chi tiết từng hạng mục
            <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
          </Link>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-white/[0.09] text-xs font-medium text-[#6e7b88]">
                <th className="py-3 pr-4">Hạng mục</th>
                <th className="py-3 pr-4">Trạng thái</th>
                <th className="py-3 pr-4">Đề cử</th>
                <th className="py-3 pr-4">Tổng phiếu</th>
                <th className="py-3">Đang dẫn đầu</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {data.categories.map((cat) => {
                const leader = cat.nominees[0];
                return (
                  <tr key={cat.categoryId} className="hover:bg-white/[0.02]">
                    <td className="py-3 pr-4 font-medium text-[#f8fafc]">
                      {cat.name}
                    </td>
                    <td className="py-3 pr-4">
                      <span
                        className={`rounded-[4px] border px-2 py-0.5 text-[11px] font-medium ${
                          cat.status === "PUBLISHED"
                            ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                            : cat.status === "DRAFT"
                              ? "border-white/[0.09] bg-[#182028] text-[#a1adb8]"
                              : "border-amber-500/30 bg-amber-500/10 text-amber-300"
                        }`}
                      >
                        {categoryStatusLabel[cat.status] ?? cat.status}
                      </span>
                    </td>
                    <td className="py-3 pr-4 tabular-nums text-[#a1adb8]">
                      {cat.nomineeCount}
                    </td>
                    <td className="py-3 pr-4 font-medium tabular-nums text-[#f8fafc]">
                      {cat.totalVotes}
                    </td>
                    <td className="py-3 text-[#a1adb8]">
                      {leader && cat.totalVotes > 0 ? (
                        <span>
                          <span className="text-[#f8fafc]">{leader.name}</span>{" "}
                          <span className="text-xs tabular-nums text-[#38bdf8]">
                            ({leader.voteCount} · {leader.percentage}%)
                          </span>
                        </span>
                      ) : (
                        <span className="text-xs text-[#6e7b88]">
                          Chưa có phiếu
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
