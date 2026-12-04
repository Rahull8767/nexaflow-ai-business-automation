import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  Download,
  Eye,
  Loader2,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { adminApi } from "../../services/api";
import type { LeadDetail, LeadListItem } from "../../types";
import { SERVICE_OPTIONS } from "../../components/leads/LeadForm";
import { Badge, priorityVariant, statusVariant } from "../../components/ui/Badge";
import { Card } from "../../components/ui/Card";
import { EmptyState } from "../../components/ui/EmptyState";
import { LoadingSkeleton } from "../../components/ui/LoadingSkeleton";
import { formatLocalDate, formatLocalDateTime } from "../../utils/date";

const STATUS_OPTIONS = ["New", "Contacted", "In Progress", "Qualified", "Converted", "Closed"];
const PRIORITY_OPTIONS = ["Hot", "Warm", "Cold"];
const SOURCE_OPTIONS = ["Website", "Chatbot", "Service page", "Contact form"];

export function AdminLeadsPage() {
  const [leads, setLeads] = useState<LeadListItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [serviceFilter, setServiceFilter] = useState("");
  const [sourceFilter, setSourceFilter] = useState("");
  const [sort, setSort] = useState<"desc" | "asc">("desc");

  // Detail modal
  const [selectedLead, setSelectedLead] = useState<LeadDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [noteInput, setNoteInput] = useState("");
  const [savingNote, setSavingNote] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = useState<LeadListItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadLeads = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminApi.getLeads({
        search: search || undefined,
        status: statusFilter || undefined,
        priority: priorityFilter || undefined,
        service: serviceFilter || undefined,
        source: sourceFilter || undefined,
        sort,
        page,
        page_size: 15,
      });
      setLeads(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load leads.");
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, priorityFilter, serviceFilter, sourceFilter, sort, page]);

  useEffect(() => {
    void loadLeads();
  }, [loadLeads]);

  const openDetail = async (id: number) => {
    setDetailLoading(true);
    try {
      const detail = await adminApi.getLeadDetail(id);
      setSelectedLead(detail);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load lead details.");
    } finally {
      setDetailLoading(false);
    }
  };

  const handleStatusChange = async (newStatus: string) => {
    if (!selectedLead || updatingStatus) return;
    setUpdatingStatus(true);
    try {
      await adminApi.updateLeadStatus(selectedLead.id, newStatus);
      const refreshed = await adminApi.getLeadDetail(selectedLead.id);
      setSelectedLead(refreshed);
      await loadLeads();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update status.");
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleAddNote = async () => {
    if (!selectedLead || !noteInput.trim() || savingNote) return;
    setSavingNote(true);
    try {
      await adminApi.addLeadNote(selectedLead.id, noteInput.trim());
      setNoteInput("");
      const refreshed = await adminApi.getLeadDetail(selectedLead.id);
      setSelectedLead(refreshed);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add note.");
    } finally {
      setSavingNote(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await adminApi.deleteLead(deleteTarget.id);
      setDeleteTarget(null);
      if (selectedLead?.id === deleteTarget.id) setSelectedLead(null);
      await loadLeads();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete lead.");
    } finally {
      setDeleting(false);
    }
  };

  const handleExportCsv = async () => {
    try {
      const blob = await adminApi.exportLeadsCsv({
        search: search || undefined,
        status: statusFilter || undefined,
        priority: priorityFilter || undefined,
        service: serviceFilter || undefined,
        source: sourceFilter || undefined,
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "nexaflow-leads-export.csv";
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to export CSV.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#0F172A]">Leads Management</h1>
          <p className="text-sm text-[#64748B]">
            Search, filter, qualify, and manage captured customer enquiries ({total} total).
          </p>
        </div>
        <button
          type="button"
          onClick={() => void handleExportCsv()}
          className="inline-flex items-center gap-2 rounded-lg border border-[#E2E8F0] bg-white px-4 py-2 text-xs font-semibold text-[#0F172A] hover:bg-slate-50 cursor-pointer"
        >
          <Download className="h-4 w-4 text-[#6366F1]" />
          Export CSV
        </button>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800">
          <AlertCircle className="h-4 w-4 text-[#DC2626]" />
          <span>{error}</span>
        </div>
      )}

      {/* Filters */}
      <Card className="p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <div className="relative lg:col-span-2">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#64748B]" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search ref, name, email..."
              className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] py-2 pl-9 pr-3 text-xs text-[#0F172A] focus:border-[#6366F1] focus:bg-white focus:outline-none"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by status"
            className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs text-[#0F172A]"
          >
            <option value="">All Statuses</option>
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => {
              setPriorityFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by priority"
            className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs text-[#0F172A]"
          >
            <option value="">All Priorities</option>
            {PRIORITY_OPTIONS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>

          <select
            value={serviceFilter}
            onChange={(e) => {
              setServiceFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by service"
            className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs text-[#0F172A]"
          >
            <option value="">All Services</option>
            {SERVICE_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <div className="flex gap-2">
            <select
              value={sourceFilter}
              onChange={(e) => {
                setSourceFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by source"
              className="flex-1 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-2 text-xs text-[#0F172A]"
            >
              <option value="">All Sources</option>
              {SOURCE_OPTIONS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setSort((s) => (s === "desc" ? "asc" : "desc"))}
              className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-2 text-xs font-medium text-[#0F172A] cursor-pointer"
              title="Toggle date sort"
            >
              {sort === "desc" ? "Newest" : "Oldest"}
            </button>
          </div>
        </div>
      </Card>

      {/* Table */}
      {loading ? (
        <LoadingSkeleton rows={6} />
      ) : leads.length === 0 ? (
        <EmptyState
          title="No leads match your filters"
          description="Try clearing your search or submit a new enquiry on the public site."
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-[#E2E8F0] text-left text-xs">
              <thead className="bg-[#F8FAFC] text-[#64748B]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Reference</th>
                  <th className="px-4 py-3 font-semibold">Customer</th>
                  <th className="px-4 py-3 font-semibold">Service</th>
                  <th className="px-4 py-3 font-semibold">Source</th>
                  <th className="px-4 py-3 font-semibold">Priority</th>
                  <th className="px-4 py-3 font-semibold">Score</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Created</th>
                  <th className="px-4 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] bg-white">
                {leads.map((lead) => (
                  <tr key={lead.id} className="hover:bg-slate-50/80">
                    <td className="px-4 py-3 font-mono font-semibold text-[#6366F1]">
                      {lead.reference_id}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-[#0F172A]">{lead.full_name}</p>
                      <p className="text-[#64748B]">{lead.email}</p>
                    </td>
                    <td className="px-4 py-3 text-[#0F172A]">{lead.interested_service}</td>
                    <td className="px-4 py-3 text-[#64748B]">{lead.source}</td>
                    <td className="px-4 py-3">
                      <Badge variant={priorityVariant(lead.priority)}>{lead.priority}</Badge>
                    </td>
                    <td className="px-4 py-3 font-semibold text-[#0F172A]">{lead.score}</td>
                    <td className="px-4 py-3">
                      <Badge variant={statusVariant(lead.status)}>{lead.status}</Badge>
                    </td>
                    <td className="px-4 py-3 text-[#64748B]">
                      {formatLocalDate(lead.created_at)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => void openDetail(lead.id)}
                          className="rounded-md border border-[#E2E8F0] p-1.5 text-[#0F172A] hover:bg-slate-100 cursor-pointer"
                          title="View lead details"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(lead)}
                          className="rounded-md border border-red-200 p-1.5 text-[#DC2626] hover:bg-red-50 cursor-pointer"
                          title="Delete lead"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-[#E2E8F0] px-4 py-3 text-xs text-[#64748B]">
              <span>
                Page {page} of {totalPages}
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                  className="rounded-md border border-[#E2E8F0] px-3 py-1 font-medium disabled:opacity-50 cursor-pointer"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="rounded-md border border-[#E2E8F0] px-3 py-1 font-medium disabled:opacity-50 cursor-pointer"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </Card>
      )}

      {/* Detail Modal */}
      {(selectedLead || detailLoading) && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-xl">
            {detailLoading && !selectedLead ? (
              <div className="flex items-center justify-center py-12 text-sm text-[#64748B]">
                <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#6366F1]" />
                Loading lead details...
              </div>
            ) : selectedLead ? (
              <div className="space-y-5">
                <div className="flex items-start justify-between border-b border-[#E2E8F0] pb-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-sm font-bold text-[#6366F1]">
                        {selectedLead.reference_id}
                      </span>
                      <Badge variant={priorityVariant(selectedLead.priority)}>
                        {selectedLead.priority} ({selectedLead.score}/100)
                      </Badge>
                    </div>
                    <h2 className="mt-1 text-lg font-bold text-[#0F172A]">
                      {selectedLead.full_name}
                    </h2>
                    <p className="text-xs text-[#64748B]">
                      {selectedLead.email} {selectedLead.phone ? `• ${selectedLead.phone}` : ""} •{" "}
                      {selectedLead.customer_type}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedLead(null)}
                    className="rounded-lg p-1.5 text-[#64748B] hover:bg-slate-100 cursor-pointer"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                {/* Status updater */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-[#F8FAFC] p-3 border border-[#E2E8F0]">
                  <span className="text-xs font-semibold text-[#0F172A]">Lead Status:</span>
                  <select
                    value={selectedLead.status}
                    disabled={updatingStatus}
                    onChange={(e) => void handleStatusChange(e.target.value)}
                    className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-semibold text-[#0F172A]"
                  >
                    {STATUS_OPTIONS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                    Original Enquiry ({selectedLead.interested_service})
                  </h3>
                  <p className="mt-1 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-sm text-[#0F172A]">
                    {selectedLead.enquiry_message}
                  </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                      Scoring Reasons
                    </h3>
                    <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-[#0F172A]">
                      {selectedLead.scoring_reasons.map((reason, i) => (
                        <li key={i}>{reason}</li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                      AI Summary &amp; Suggestion
                    </h3>
                    <p className="mt-1.5 text-xs text-[#0F172A]">
                      {selectedLead.ai_summary || "No AI summary generated."}
                    </p>
                    {selectedLead.suggested_follow_up && (
                      <p className="mt-1 text-xs font-medium text-[#6366F1]">
                        Suggested: {selectedLead.suggested_follow_up}
                      </p>
                    )}
                  </div>
                </div>

                {/* Internal notes */}
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                    Internal Notes
                  </h3>
                  <div className="mt-2 flex gap-2">
                    <input
                      type="text"
                      value={noteInput}
                      onChange={(e) => setNoteInput(e.target.value)}
                      placeholder="Add an internal follow-up note..."
                      className="flex-1 rounded-lg border border-[#E2E8F0] px-3 py-1.5 text-xs focus:border-[#6366F1] focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={savingNote || !noteInput.trim()}
                      onClick={() => void handleAddNote()}
                      className="rounded-lg bg-[#6366F1] px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50 cursor-pointer"
                    >
                      Add Note
                    </button>
                  </div>
                  {selectedLead.notes.length > 0 && (
                    <ul className="mt-2 space-y-1.5">
                      {selectedLead.notes.map((n) => (
                        <li
                          key={n.id}
                          className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs text-[#0F172A]"
                        >
                          <p>{n.content}</p>
                          <span className="text-[10px] text-[#64748B]">
                            {formatLocalDateTime(n.created_at)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Status history */}
                {selectedLead.status_history.length > 0 && (
                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                      Status History
                    </h3>
                    <ul className="mt-1.5 space-y-1 text-xs text-[#64748B]">
                      {selectedLead.status_history.map((h) => (
                        <li key={h.id}>
                          {h.previous_status ? `${h.previous_status} → ` : ""}
                          <strong className="text-[#0F172A]">{h.new_status}</strong> •{" "}
                          {formatLocalDateTime(h.created_at)}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ) : null}
          </div>
        </div>
      )}

      {/* Delete confirmation modal */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
          role="dialog"
          aria-modal="true"
        >
          <Card className="w-full max-w-md p-6">
            <h3 className="text-base font-bold text-[#0F172A]">Confirm Lead Deletion</h3>
            <p className="mt-2 text-sm text-[#64748B]">
              Are you sure you want to permanently delete lead{" "}
              <strong className="text-[#0F172A]">{deleteTarget.reference_id}</strong> (
              {deleteTarget.full_name})? This action cannot be undone.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-lg border border-[#E2E8F0] px-4 py-2 text-xs font-semibold text-[#0F172A] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => void handleDelete()}
                className="rounded-lg bg-[#DC2626] px-4 py-2 text-xs font-semibold text-white disabled:opacity-50 cursor-pointer"
              >
                {deleting ? "Deleting..." : "Delete Lead"}
              </button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
