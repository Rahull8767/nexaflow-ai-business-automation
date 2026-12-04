import { useCallback, useEffect, useState } from "react";
import { AlertCircle, Eye, MessageSquare, Search, Trash2, X } from "lucide-react";
import { adminApi } from "../../services/api";
import type { AdminConversationDetail, AdminConversationSummary } from "../../types";
import { Badge } from "../../components/ui/Badge";
import { Card } from "../../components/ui/Card";
import { EmptyState } from "../../components/ui/EmptyState";
import { LoadingSkeleton } from "../../components/ui/LoadingSkeleton";
import { formatLocalDateTime } from "../../utils/date";

const INTENT_OPTIONS = [
  "general_question",
  "course_enquiry",
  "internship_enquiry",
  "pricing_enquiry",
  "business_enquiry",
  "technical_support",
  "human_assistance",
  "unrelated",
  "unknown",
];

export function AdminConversationsPage() {
  const [items, setItems] = useState<AdminConversationSummary[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState("");
  const [intentFilter, setIntentFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<AdminConversationDetail | null>(null);

  const loadConversations = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminApi.getConversations({
        search: search || undefined,
        intent: intentFilter || undefined,
        page,
        page_size: 15,
      });
      setItems(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load conversations.");
    } finally {
      setLoading(false);
    }
  }, [search, intentFilter, page]);

  useEffect(() => {
    void loadConversations();
  }, [loadConversations]);

  const viewConversation = async (id: string) => {
    try {
      const detail = await adminApi.getConversationDetail(id);
      setSelected(detail);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load conversation messages.");
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await adminApi.deleteConversation(id);
      if (selected?.id === id) setSelected(null);
      await loadConversations();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete conversation.");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#0F172A]">AI Conversations</h1>
        <p className="text-sm text-[#64748B]">
          Monitor stored AI assistant sessions, detected intents, and associated leads ({total}{" "}
          sessions).
        </p>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800">
          <AlertCircle className="h-4 w-4 text-[#DC2626]" />
          <span>{error}</span>
        </div>
      )}

      <Card className="p-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#64748B]" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search by conversation ID..."
              className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] py-2 pl-9 pr-3 text-xs focus:border-[#6366F1] focus:bg-white focus:outline-none"
            />
          </div>
          <select
            value={intentFilter}
            onChange={(e) => {
              setIntentFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by intent"
            className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs text-[#0F172A]"
          >
            <option value="">All Detected Intents</option>
            {INTENT_OPTIONS.map((i) => (
              <option key={i} value={i}>
                {i}
              </option>
            ))}
          </select>
        </div>
      </Card>

      {loading ? (
        <LoadingSkeleton rows={5} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={<MessageSquare className="h-8 w-8" />}
          title="No conversations found"
          description="Customer chat sessions with the AI assistant will appear here."
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-[#E2E8F0] text-left text-xs">
              <thead className="bg-[#F8FAFC] text-[#64748B]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Conversation ID</th>
                  <th className="px-4 py-3 font-semibold">Detected Intent</th>
                  <th className="px-4 py-3 font-semibold">Messages</th>
                  <th className="px-4 py-3 font-semibold">Associated Lead</th>
                  <th className="px-4 py-3 font-semibold">Last Activity</th>
                  <th className="px-4 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] bg-white">
                {items.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-mono font-semibold text-[#0F172A]">{c.id}</td>
                    <td className="px-4 py-3">
                      <Badge variant="indigo">{c.detected_intent}</Badge>
                    </td>
                    <td className="px-4 py-3 text-[#0F172A]">{c.message_count}</td>
                    <td className="px-4 py-3 font-mono text-[#6366F1]">
                      {c.associated_lead_reference || "—"}
                    </td>
                    <td className="px-4 py-3 text-[#64748B]">
                      {formatLocalDateTime(c.last_message_at)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => void viewConversation(c.id)}
                          className="rounded-md border border-[#E2E8F0] p-1.5 hover:bg-slate-100 cursor-pointer"
                          title="View messages"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDelete(c.id)}
                          className="rounded-md border border-red-200 p-1.5 text-[#DC2626] hover:bg-red-50 cursor-pointer"
                          title="Delete conversation"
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
                  className="rounded-md border border-[#E2E8F0] px-3 py-1 disabled:opacity-50 cursor-pointer"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={page >= totalPages}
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

      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
              <div>
                <h2 className="font-mono text-sm font-bold text-[#0F172A]">{selected.id}</h2>
                <p className="text-xs text-[#64748B]">
                  Intent: {selected.detected_intent}
                  {selected.associated_lead_reference
                    ? ` • Lead: ${selected.associated_lead_reference}`
                    : ""}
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

            <div className="mt-4 space-y-3">
              {selected.messages.map((m) => (
                <div
                  key={m.id}
                  className={`rounded-lg p-3 text-xs ${
                    m.role === "user"
                      ? "bg-indigo-50 text-[#0F172A] border border-indigo-100"
                      : "bg-[#F8FAFC] text-[#0F172A] border border-[#E2E8F0]"
                  }`}
                >
                  <div className="mb-1 flex items-center justify-between text-[11px] font-semibold text-[#64748B]">
                    <span>{m.role === "user" ? "Customer" : "NexaFlow AI"}</span>
                    <span>{formatLocalDateTime(m.created_at)}</span>
                  </div>
                  <p className="whitespace-pre-wrap">{m.content}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
