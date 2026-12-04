import { useCallback, useEffect, useState } from "react";
import { AlertCircle } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { adminApi } from "../../services/api";
import type { AnalyticsData } from "../../types";
import { Card } from "../../components/ui/Card";
import { EmptyState } from "../../components/ui/EmptyState";
import { LoadingSkeleton } from "../../components/ui/LoadingSkeleton";

const COLORS = ["#6366F1", "#14B8A6", "#D97706", "#0F172A", "#DC2626", "#64748B"];

export function AdminAnalyticsPage() {
  const [range, setRange] = useState<"7d" | "30d" | "all">("30d");
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminApi.getAnalytics(range);
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load analytics.");
    } finally {
      setLoading(false);
    }
  }, [range]);

  useEffect(() => {
    void loadAnalytics();
  }, [loadAnalytics]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#0F172A]">Analytics</h1>
          <p className="text-sm text-[#64748B]">
            Aggregated conversion funnel, source attribution, AI intent breakdown, and automation
            reliability.
          </p>
        </div>

        <div className="flex gap-2">
          {(["7d", "30d", "all"] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRange(r)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                range === r
                  ? "bg-[#6366F1] text-white"
                  : "border border-[#E2E8F0] bg-white text-[#64748B]"
              }`}
            >
              {r === "7d" ? "Last 7 Days" : r === "30d" ? "Last 30 Days" : "All Time"}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800">
          <AlertCircle className="h-4 w-4 text-[#DC2626]" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <LoadingSkeleton rows={6} />
      ) : data ? (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <Card className="p-5">
              <p className="text-xs font-semibold text-[#64748B]">Total Enquiries ({range})</p>
              <p className="mt-1 text-2xl font-bold text-[#0F172A]">{data.total_leads}</p>
            </Card>
            <Card className="p-5">
              <p className="text-xs font-semibold text-[#64748B]">Conversion Rate</p>
              <p className="mt-1 text-2xl font-bold text-[#16A34A]">{data.conversion_rate}%</p>
            </Card>
            <Card className="p-5">
              <p className="text-xs font-semibold text-[#64748B]">Average Lead Score</p>
              <p className="mt-1 text-2xl font-bold text-[#6366F1]">
                {data.average_lead_score}/100
              </p>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="p-5">
              <h2 className="text-sm font-semibold text-[#0F172A]">Lead Acquisition Trends</h2>
              {data.lead_acquisition_trends.length === 0 ? (
                <div className="mt-4">
                  <EmptyState title="No trend data" description="No leads recorded in this range." />
                </div>
              ) : (
                <div className="mt-4 h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={data.lead_acquisition_trends}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Line type="monotone" dataKey="count" stroke="#6366F1" strokeWidth={2} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Card>

            <Card className="p-5">
              <h2 className="text-sm font-semibold text-[#0F172A]">Lead Conversion Funnel</h2>
              <div className="mt-4 h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.conversion_funnel}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="value" fill="#14B8A6" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card className="p-5">
              <h2 className="text-sm font-semibold text-[#0F172A]">Lead Source Comparison</h2>
              {data.source_comparison.length === 0 ? (
                <div className="mt-4">
                  <EmptyState title="No source data" description="No leads recorded yet." />
                </div>
              ) : (
                <div className="mt-4 h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={data.source_comparison}
                        dataKey="value"
                        nameKey="label"
                        cx="50%"
                        cy="50%"
                        outerRadius={80}
                        label
                      >
                        {data.source_comparison.map((_, idx) => (
                          <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Card>

            <Card className="p-5">
              <h2 className="text-sm font-semibold text-[#0F172A]">
                AI Conversation Intent Breakdown
              </h2>
              {data.intent_breakdown.length === 0 ? (
                <div className="mt-4">
                  <EmptyState
                    title="No conversation intents"
                    description="Start AI conversations to view intent analytics."
                  />
                </div>
              ) : (
                <div className="mt-4 h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.intent_breakdown}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="label" tick={{ fontSize: 10 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="value" fill="#6366F1" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Card>
          </div>
        </>
      ) : null}
    </div>
  );
}
