"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Crown,
  Download,
  Loader2,
  MonitorPlay,
  Trophy,
  Users,
  Vote,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { CategoryStatistic } from "@/lib/awards";

interface CategoryStatisticWithParticipation extends CategoryStatistic {
  participationRate: number;
}

const CHART_COLORS = [
  "#0ea5e9",
  "#38bdf8",
  "#0284c7",
  "#10b981",
  "#94a3b8",
  "#6366f1",
  "#64748b",
];

export function AdminStatisticsClient() {
  const [statistics, setStatistics] = useState<
    CategoryStatisticWithParticipation[]
  >([]);
  const [totalUniqueVoters, setTotalUniqueVoters] = useState(0);
  const [selectedCatId, setSelectedCatId] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [savingWinner, setSavingWinner] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  async function loadStats() {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/statistics");
      const json = await res.json();
      const list: CategoryStatisticWithParticipation[] =
        json.statistics ?? [];
      setStatistics(list);
      setTotalUniqueVoters(json.totalUniqueVoters ?? 0);
      if (list.length > 0 && !selectedCatId) {
        setSelectedCatId(list[0].categoryId);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadStats();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const currentCategory =
    statistics.find((s) => s.categoryId === selectedCatId) ?? statistics[0];

  async function handleSetWinner(categoryId: string, nomineeId: string | null) {
    setSavingWinner(nomineeId ?? "clear");
    setToast(null);
    try {
      const res = await fetch(`/api/admin/categories/${categoryId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ winnerNomineeId: nomineeId }),
      });
      if (res.ok) {
        await loadStats();
        setToast(
          nomineeId
            ? "Đã cập nhật người chiến thắng cho hạng mục."
            : "Đã bỏ chọn người chiến thắng."
        );
      }
    } finally {
      setSavingWinner(null);
    }
  }

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-[#38bdf8]" strokeWidth={1.75} />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-medium text-[#38bdf8]">
            Phân tích kết quả bình chọn
          </p>
          <h1 className="font-display mt-1 text-2xl font-bold tracking-tight text-[#f8fafc] sm:text-3xl">
            Thống kê từng hạng mục
          </h1>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href="/ceremony"
            className="btn-secondary min-h-[40px] text-xs"
          >
            <MonitorPlay className="h-4 w-4 text-[#38bdf8]" strokeWidth={1.75} />
            Trình chiếu Công bố
          </Link>
          {currentCategory && (
            <a
              href={`/api/admin/statistics/export?categoryId=${currentCategory.categoryId}`}
              className="btn-secondary min-h-[40px] text-xs"
            >
              <Download className="h-4 w-4" strokeWidth={1.75} />
              Xuất CSV hạng mục này
            </a>
          )}
          <a
            href="/api/admin/statistics/export"
            className="btn-primary min-h-[40px] text-xs"
          >
            <Download className="h-4 w-4" strokeWidth={1.75} />
            Xuất CSV toàn bộ
          </a>
        </div>
      </div>

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center gap-2 rounded-[6px] border border-emerald-500/35 bg-emerald-500/10 px-4 py-3 text-xs font-medium text-emerald-100"
        >
          <CheckCircle2 className="h-4 w-4 text-emerald-400" strokeWidth={1.75} />
          {toast}
        </div>
      )}

      {/* Category Selector */}
      {statistics.length === 0 ? (
        <div className="surface-panel p-10 text-center text-sm text-[#a1adb8]">
          Chưa có hạng mục nào để thống kê.
        </div>
      ) : (
        <>
          <div className="surface-card p-4 sm:p-5">
            <label
              htmlFor="stats-category-select"
              className="block text-xs font-medium text-[#a1adb8]"
            >
              Chọn hạng mục cần xem thống kê
            </label>
            <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <select
                id="stats-category-select"
                value={currentCategory?.categoryId ?? ""}
                onChange={(e) => setSelectedCatId(e.target.value)}
                className="input-field font-medium sm:max-w-md"
              >
                {statistics.map((cat) => (
                  <option key={cat.categoryId} value={cat.categoryId}>
                    {cat.name} ({cat.totalVotes} phiếu)
                  </option>
                ))}
              </select>

              {currentCategory && (
                <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-[#a1adb8]">
                  <span className="inline-flex items-center gap-1.5">
                    <Vote className="h-4 w-4 text-[#38bdf8]" strokeWidth={1.75} />
                    Tổng phiếu:{" "}
                    <strong className="tabular-nums text-[#f8fafc]">
                      {currentCategory.totalVotes}
                    </strong>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Users className="h-4 w-4 text-[#38bdf8]" strokeWidth={1.75} />
                    Tỷ lệ tham gia:{" "}
                    <strong className="tabular-nums text-[#f8fafc]">
                      {currentCategory.participationRate}%
                    </strong>{" "}
                    <span className="tabular-nums text-[#6e7b88]">
                      ({currentCategory.totalVotes}/{totalUniqueVoters})
                    </span>
                  </span>
                </div>
              )}
            </div>
          </div>

          {currentCategory && (
            <>
              {/* Charts Grid */}
              <div className="grid gap-6 lg:grid-cols-2">
                {/* Horizontal Bar Chart */}
                <div className="surface-panel p-5">
                  <h2 className="text-sm font-semibold text-[#f8fafc]">
                    Biểu đồ số phiếu theo đề cử
                  </h2>
                  <div className="mt-4 h-72 w-full">
                    {currentCategory.nominees.length === 0 ? (
                      <div className="flex h-full items-center justify-center text-xs text-[#6e7b88]">
                        Chưa có đề cử
                      </div>
                    ) : (
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={currentCategory.nominees}
                          layout="vertical"
                          margin={{ left: 10, right: 20 }}
                        >
                          <CartesianGrid
                            strokeDasharray="3 3"
                            stroke="rgba(255, 255, 255, 0.06)"
                          />
                          <XAxis
                            type="number"
                            allowDecimals={false}
                            stroke="#475569"
                            tick={{ fill: "#a1adb8", fontSize: 11 }}
                          />
                          <YAxis
                            type="category"
                            dataKey="name"
                            width={130}
                            stroke="#475569"
                            tick={{ fill: "#f8fafc", fontSize: 11 }}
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
                            dataKey="voteCount"
                            name="Số phiếu"
                            radius={[0, 3, 3, 0]}
                          >
                            {currentCategory.nominees.map((_, index) => (
                              <Cell
                                key={`bar-${index}`}
                                fill={
                                  CHART_COLORS[index % CHART_COLORS.length]
                                }
                              />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    )}
                  </div>
                </div>

                {/* Donut Chart */}
                <div className="surface-panel p-5">
                  <h2 className="text-sm font-semibold text-[#f8fafc]">
                    Tỷ trọng phiếu bầu (%)
                  </h2>
                  <div className="mt-4 h-72 w-full">
                    {currentCategory.totalVotes === 0 ? (
                      <div className="flex h-full items-center justify-center text-xs text-[#6e7b88]">
                        Chưa có phiếu bầu nào cho hạng mục này
                      </div>
                    ) : (
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={currentCategory.nominees}
                            dataKey="voteCount"
                            nameKey="name"
                            cx="50%"
                            cy="50%"
                            innerRadius={58}
                            outerRadius={96}
                            paddingAngle={3}
                          >
                            {currentCategory.nominees.map((_, index) => (
                              <Cell
                                key={`pie-${index}`}
                                fill={
                                  CHART_COLORS[index % CHART_COLORS.length]
                                }
                              />
                            ))}
                          </Pie>
                          <Tooltip
                            contentStyle={{
                              backgroundColor: "#11161b",
                              borderColor: "rgba(255, 255, 255, 0.14)",
                              borderRadius: "6px",
                              color: "#f8fafc",
                              fontSize: "12px",
                            }}
                          />
                        </PieChart>
                      </ResponsiveContainer>
                    )}
                  </div>
                </div>
              </div>

              {/* Ranked Table */}
              <div className="surface-panel overflow-hidden">
                <div className="flex items-center justify-between border-b border-white/[0.09] px-5 py-4">
                  <h2 className="flex items-center gap-2 text-base font-semibold text-[#f8fafc]">
                    <Trophy className="h-4 w-4 text-[#38bdf8]" strokeWidth={1.75} />
                    Bảng xếp hạng: {currentCategory.name}
                  </h2>
                  {currentCategory.winnerNomineeId && (
                    <button
                      type="button"
                      onClick={() =>
                        handleSetWinner(currentCategory.categoryId, null)
                      }
                      className="rounded-[4px] text-xs font-medium text-[#a1adb8] hover:text-rose-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0ea5e9]"
                    >
                      Bỏ chọn người thắng
                    </button>
                  )}
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-white/[0.09] bg-[#0e1217] text-xs font-medium text-[#6e7b88]">
                        <th className="px-4 py-3">Hạng</th>
                        <th className="px-4 py-3">Đề cử</th>
                        <th className="px-4 py-3">Discord</th>
                        <th className="px-4 py-3">Số phiếu</th>
                        <th className="px-4 py-3">Tỷ lệ</th>
                        <th className="px-4 py-3 text-right">Vinh danh</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.06]">
                      {currentCategory.nominees.map((nom) => (
                        <tr
                          key={nom.nomineeId}
                          className={
                            nom.isWinner
                              ? "bg-[#0ea5e9]/[0.08]"
                              : "hover:bg-white/[0.02]"
                          }
                        >
                          <td className="px-4 py-3.5 font-semibold tabular-nums text-[#a1adb8]">
                            #{nom.rank}
                          </td>
                          <td className="px-4 py-3.5">
                            <p className="font-semibold text-[#f8fafc]">
                              {nom.name}
                            </p>
                            <p className="text-xs text-[#a1adb8]">
                              {nom.subtitle}
                            </p>
                          </td>
                          <td className="px-4 py-3.5 text-xs text-[#a1adb8]">
                            {nom.discordUsername
                              ? `@${nom.discordUsername}`
                              : "—"}
                          </td>
                          <td className="px-4 py-3.5 font-semibold tabular-nums text-[#f8fafc]">
                            {nom.voteCount}
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="flex items-center gap-2.5">
                              <div className="h-1.5 w-24 overflow-hidden rounded-full bg-[#182028]">
                                <div
                                  className="h-full rounded-full bg-[#0ea5e9]"
                                  style={{ width: `${nom.percentage}%` }}
                                />
                              </div>
                              <span className="text-xs font-medium tabular-nums text-[#a1adb8]">
                                {nom.percentage}%
                              </span>
                            </div>
                          </td>
                          <td className="px-4 py-3.5 text-right">
                            {nom.isWinner ? (
                              <span className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#38bdf8]/40 bg-[#0ea5e9]/15 px-3 py-1.5 text-xs font-semibold text-[#38bdf8]">
                                <Crown className="h-3.5 w-3.5" strokeWidth={1.75} />
                                Người thắng cuộc
                              </span>
                            ) : (
                              <button
                                type="button"
                                disabled={savingWinner === nom.nomineeId}
                                onClick={() =>
                                  handleSetWinner(
                                    currentCategory.categoryId,
                                    nom.nomineeId
                                  )
                                }
                                className="btn-secondary min-h-[34px] px-3 py-1.5 text-xs"
                              >
                                <Crown className="h-3.5 w-3.5 text-[#38bdf8]" strokeWidth={1.75} />
                                Chọn thắng cuộc
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
