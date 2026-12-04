import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Eye,
  MinusCircle,
  RefreshCw,
  Workflow,
  X,
  XCircle,
} from "lucide-react";
import { adminApi } from "../../services/api";
import type { PaginatedWorkflows, WorkflowExecution } from "../../types";
import { Badge, statusVariant } from "../../components/ui/Badge";
import { Card } from "../../components/ui/Card";
import { EmptyState } from "../../components/ui/EmptyState";
import { LoadingSkeleton } from "../../components/ui/LoadingSkeleton";
import { formatLocalDateTime } from "../../utils/date";

const STEP_LABELS: Record<string, string> = {
  lead_received: "Lead received",
  data_saved: "Data saved to database",
  lead_score_calculated: "Lead score calculated",
  priority_assigned: "Priority assigned",
  ai_summary_generated: "AI enquiry summary generated",
  admin_notification: "Admin email notification",
  customer_acknowledgement: "Customer acknowledgement email",
  activity_recorded: "Activity recorded",
};

export function AdminWorkflowsPage() {
  const [data, setData] = useState<PaginatedWorkflows | null>(null);
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<WorkflowExecution | null>(null);
  const [retrying, setRetrying] = useState(false);

  const loadWorkflows = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminApi.getWorkflows({
        status: statusFilter || undefined,
        page,
        page_size: 15,
      });
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load workflows.");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, page]);

  useEffect(() => {
    void loadWorkflows();
  }, [loadWorkflows]);

  const openDetail = async (id: number) => {
    try {
      const detail = await adminApi.getWorkflowDetail(id);
      setSelected(detail);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load workflow steps.");
    }
  };

  const handleRetry = async (id: number) => {
    if (retrying) return;
    setRetrying(true);
    try {
      const updated = await adminApi.retryWorkflow(id);
      setSelected(updated);
      await loadWorkflows();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to retry workflow.");
    } finally {
      setRetrying(false);
    }
  };

  const stepIcon = (status: string) => {
    if (status === "Success") return <CheckCircle2 className="h-4 w-4 text-[#16A34A]" />;
    if (status === "Failed") return <XCircle className="h-4 w-4 text-[#DC2626]" />;
    if (status === "Skipped") return <MinusCircle className="h-4 w-4 text-[#64748B]" />;
    return <Clock className="h-4 w-4 text-[#D97706]" />;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#0F172A]">Automation Workflows</h1>
          <p className="text-sm text-[#64748B]">
            Inspect event-triggered lead qualification workflows, step logs, and retry failed
            external actions.
          </p>
        </div>

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          aria-label="Filter workflows by status"
          className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-medium text-[#0F172A]"
        >
          <option value="">All Workflow Statuses</option>
          <option value="Completed">Completed</option>
          <option value="Partially Completed">Partially Completed</option>
          <option value="Failed">Failed</option>
          <option value="Running">Running</option>
        </select>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800">
          <AlertCircle className="h-4 w-4 text-[#DC2626]" />
          <span>{error}</span>
        </div>
      )}

      {data && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {[
            { label: "Total Executions", value: data.summary.total },
            { label: "Completed", value: data.summary.completed },
            { label: "Partially Completed", value: data.summary.partially_completed },
            { label: "Failed", value: data.summary.failed },
            { label: "Pending / Running", value: data.summary.pending },
          ].map((c) => (
            <Card key={c.label} className="p-4">
              <p className="text-xs font-semibold text-[#64748B]">{c.label}</p>
              <p className="mt-1 text-2xl font-bold text-[#0F172A]">{c.value}</p>
            </Card>
          ))}
        </div>
      )}

      {loading ? (
        <LoadingSkeleton rows={5} />
      ) : !data || data.items.length === 0 ? (
        <EmptyState
          icon={<Workflow className="h-8 w-8" />}
          title="No workflow executions yet"
          description="Submit an enquiry to trigger the automated qualification workflow."
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-[#E2E8F0] text-left text-xs">
              <thead className="bg-[#F8FAFC] text-[#64748B]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Execution ID</th>
                  <th className="px-4 py-3 font-semibold">Associated Lead</th>
                  <th className="px-4 py-3 font-semibold">Trigger</th>
                  <th className="px-4 py-3 font-semibold">Started</th>
                  <th className="px-4 py-3 font-semibold">Duration</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] bg-white">
                {data.items.map((w) => (
                  <tr key={w.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-mono font-semibold text-[#0F172A]">#{w.id}</td>
                    <td className="px-4 py-3">
                      <span className="font-mono font-semibold text-[#6366F1]">
                        {w.lead_reference}
                      </span>
                      <p className="text-[#64748B]">{w.lead_name}</p>
                    </td>
                    <td className="px-4 py-3 text-[#0F172A]">{w.trigger}</td>
                    <td className="px-4 py-3 text-[#64748B]">
                      {formatLocalDateTime(w.started_at)}
                    </td>
                    <td className="px-4 py-3 text-[#0F172A]">
                      {w.duration_ms !== null && w.duration_ms !== undefined
                        ? `${w.duration_ms} ms`
                        : "—"}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={statusVariant(w.status)}>{w.status}</Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => void openDetail(w.id)}
                        className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] px-2.5 py-1 text-xs font-medium hover:bg-slate-100 cursor-pointer"
                      >
                        <Eye className="h-3.5 w-3.5" /> View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {data.total_pages > 1 && (
            <div className="flex items-center justify-between border-t border-[#E2E8F0] px-4 py-3 text-xs text-[#64748B]">
              <span>
                Page {page} of {data.total_pages}
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                  className="rounded-md border border-[#E2E8F0] px-3 py-1 disabled:opacity-50 cursor-pointer"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={page >= data.total_pages}
                  onClick={() => setPage((p) => p + 1)}
                  className="rounded-md border border-[#E2E8F0] px-3 py-1 disabled:opacity-50 cursor-pointer"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </Card>
      )}

      {/* Step timeline modal */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between border-b border-[#E2E8F0] pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-bold text-[#0F172A]">
                    Workflow #{selected.id}
                  </h2>
                  <Badge variant={statusVariant(selected.status)}>{selected.status}</Badge>
                </div>
                <p className="mt-1 text-xs text-[#64748B]">
                  Lead {selected.lead_reference} ({selected.lead_name}) •{" "}
                  {selected.duration_ms ?? 0} ms
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-lg p-1.5 text-[#64748B] hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 space-y-3">
              {selected.steps?.map((step) => (
                <div
                  key={step.id}
                  className="flex items-start justify-between gap-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3"
                >
                  <div className="flex items-start gap-2.5">
                    <div className="mt-0.5">{stepIcon(step.status)}</div>
                    <div>
                      <p className="text-xs font-semibold text-[#0F172A]">
                        {STEP_LABELS[step.step_name] || step.step_name}
                      </p>
                      {step.safe_error_message && (
                        <p className="mt-0.5 text-[11px] text-[#64748B]">
                          {step.safe_error_message}
                        </p>
                      )}
                      {step.retry_count > 0 && (
                        <p className="mt-0.5 text-[10px] text-[#6366F1]">
                          Retries: {step.retry_count}
                        </p>
                      )}
                    </div>
                  </div>
                  <Badge variant={statusVariant(step.status)}>{step.status}</Badge>
                </div>
              ))}
            </div>

            {selected.steps?.some((s) => s.status === "Failed") && (
              <div className="mt-5 flex justify-end border-t border-[#E2E8F0] pt-4">
                <button
                  type="button"
                  disabled={retrying}
                  onClick={() => void handleRetry(selected.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#6366F1] px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-600 disabled:opacity-50 cursor-pointer"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${retrying ? "animate-spin" : ""}`} />
                  Retry Failed Steps
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
