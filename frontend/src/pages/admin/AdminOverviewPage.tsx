import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  Flame,
  MessageSquare,
  RefreshCw,
  TrendingUp,
  Users,
  XCircle,
} from "lucide-react";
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
import type { ActivityLog, DashboardSummary } from "../../types";
import { Card } from "../../components/ui/Card";
import { EmptyState } from "../../components/ui/EmptyState";
import { LoadingSkeleton } from "../../components/ui/LoadingSkeleton";
import { formatLocalDateTime } from "../../utils/date";

const CHART_COLORS = ["#6366F1", "#14B8A6", "#F59E0B", "#0F172A", "#DC2626", "#64748B"];

export function AdminOverviewPage() {
  const [range, setRange] = useState<"7d" | "30d" | "all">("30d");
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [activity, setActivity] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [sumRes, actRes] = await Promise.all([
        adminApi.getDashboardSummary(range),
        adminApi.getActivity(15),
      ]);
      setSummary(sumRes);
      setActivity(actRes);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load dashboard data.");
    } finally {
      setLoading(false);
    }
  }, [range]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#0F172A]">Dashboard Overview</h1>
          <p className="text-sm text-[#64748B]">
            Real-time metrics derived directly from persisted database records.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {(["7d", "30d", "all"] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRange(r)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                range === r
                  ? "bg-[#6366F1] text-white"
                  : "border border-[#E2E8F0] bg-white text-[#64748B] hover:text-[#0F172A]"
              }`}
            >
              {r === "7d" ? "Last 7 Days" : r === "30d" ? "Last 30 Days" : "All Time"}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <Card className="border-red-200 bg-red-50 p-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-sm text-red-800">
              <AlertCircle className="h-4 w-4 text-[#DC2626]" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={() => void loadData()}
              className="inline-flex items-center gap-1 rounded-md bg-white px-3 py-1 text-xs font-semibold text-red-700 border border-red-200 cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Retry
            </button>
          </div>
        </Card>
      )}

      {loading ? (
        <LoadingSkeleton rows={6} />
      ) : summary ? (
        <>
          {/* Metric cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: "Total Leads", value: summary.total_leads, icon: Users, accent: "text-[#6366F1]" },
              { label: "New Leads", value: summary.new_leads, icon: Activity, accent: "text-[#14B8A6]" },
              { label: "Hot Leads", value: summary.hot_leads, icon: Flame, accent: "text-[#DC2626]" },
              {
                label: "Conversion Rate",
                value: `${summary.conversion_rate}%`,
                icon: TrendingUp,
                accent: "text-[#16A34A]",
              },
              {
                label: "Converted Leads",
                value: summary.converted_leads,
                icon: CheckCircle2,
                accent: "text-[#16A34A]",
              },
              {
                label: "Total Conversations",
                value: summary.total_conversations,
                icon: MessageSquare,
                accent: "text-[#6366F1]",
              },
              {
                label: "Successful Workflows",
                value: summary.successful_workflows,
                icon: CheckCircle2,
                accent: "text-[#14B8A6]",
              },
              {
                label: "Failed Workflows",
                value: summary.failed_workflows,
                icon: XCircle,
                accent: "text-[#DC2626]",
              },
            ].map((metric) => {
              const Icon = metric.icon;
              return (
                <Card key={metric.label} className="p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                      {metric.label}
                    </span>
                    <Icon className={`h-4 w-4 ${metric.accent}`} />
                  </div>
                  <p className="mt-2 text-2xl font-bold text-[#0F172A]">{metric.value}</p>
                </Card>
              );
            })}
          </div>

          {/* Charts */}
          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="p-5">
              <h2 className="text-sm font-semibold text-[#0F172A]">Leads Received Over Time</h2>
              {summary.leads_over_time.length === 0 ? (
                <div className="mt-4">
                  <EmptyState
                    title="No lead trend data yet"
                    description="Leads submitted within this period will appear here."
                  />
                </div>
              ) : (
                <div className="mt-4 h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={summary.leads_over_time}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Line
                        type="monotone"
                        dataKey="count"
                        stroke="#6366F1"
                        strokeWidth={2}
                        dot={{ r: 3 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Card>

            <Card className="p-5">
              <h2 className="text-sm font-semibold text-[#0F172A]">Leads Grouped by Service</h2>
              {summary.leads_by_service.length === 0 ? (
                <div className="mt-4">
                  <EmptyState
                    title="No service data yet"
                    description="Service breakdown will populate once enquiries are submitted."
                  />
                </div>
              ) : (
                <div className="mt-4 h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={summary.leads_by_service} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                      <YAxis
                        type="category"
                        dataKey="label"
                        width={140}
                        tick={{ fontSize: 11 }}
                      />
                      <Tooltip />
                      <Bar dataKey="value" fill="#14B8A6" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Card>

            <Card className="p-5">
              <h2 className="text-sm font-semibold text-[#0F172A]">Lead Priority Distribution</h2>
              {summary.priority_distribution.length === 0 ? (
                <div className="mt-4">
                  <EmptyState
                    title="No priority data yet"
                    description="Priority counts appear automatically after lead scoring."
                  />
                </div>
              ) : (
                <div className="mt-4 h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={summary.priority_distribution}
                        dataKey="value"
                        nameKey="label"
                        cx="50%"
                        cy="50%"
                        outerRadius={80}
                        label
                      >
                        {summary.priority_distribution.map((_, idx) => (
                          <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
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
                Workflow Execution Outcomes
              </h2>
              {summary.workflow_success_rate.length === 0 ? (
                <div className="mt-4">
                  <EmptyState
                    title="No workflow executions yet"
                    description="Automation execution metrics will appear here."
                  />
                </div>
              ) : (
                <div className="mt-4 h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={summary.workflow_success_rate}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="value" fill="#6366F1" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Card>
          </div>

          {/* Recent Activity */}
          <Card className="p-5">
            <h2 className="text-sm font-semibold text-[#0F172A]">Recent System Activity</h2>
            {activity.length === 0 ? (
              <div className="mt-4">
                <EmptyState
                  title="No activity recorded yet"
                  description="System events, lead updates, and workflow executions appear here."
                />
              </div>
            ) : (
              <ul className="mt-4 divide-y divide-[#E2E8F0]">
                {activity.map((item) => (
                  <li key={item.id} className="flex items-start justify-between gap-4 py-3">
                    <div className="flex items-start gap-3">
                      <Activity className="mt-0.5 h-4 w-4 shrink-0 text-[#6366F1]" />
                      <div>
                        <p className="text-sm text-[#0F172A]">{item.description}</p>
                        <p className="text-xs text-[#64748B]">
                          {item.event_type} • {item.entity_type}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 text-xs text-[#64748B]">
                      {formatLocalDateTime(item.created_at)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </>
      ) : null}
    </div>
  );
}
