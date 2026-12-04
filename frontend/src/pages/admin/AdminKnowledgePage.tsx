import React, { useCallback, useEffect, useState } from "react";
import { AlertCircle, BookOpen, Edit3, Plus, Trash2, X } from "lucide-react";
import { adminApi } from "../../services/api";
import type { KnowledgeEntry } from "../../types";
import { Badge } from "../../components/ui/Badge";
import { Card } from "../../components/ui/Card";
import { EmptyState } from "../../components/ui/EmptyState";
import { LoadingSkeleton } from "../../components/ui/LoadingSkeleton";

export function AdminKnowledgePage() {
  const [entries, setEntries] = useState<KnowledgeEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<KnowledgeEntry | null>(null);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Courses");
  const [content, setContent] = useState("");
  const [keywordsText, setKeywordsText] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadEntries = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminApi.getKnowledge();
      setEntries(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load knowledge base.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadEntries();
  }, [loadEntries]);

  const openCreate = () => {
    setEditing(null);
    setTitle("");
    setCategory("Courses");
    setContent("");
    setKeywordsText("");
    setIsActive(true);
    setModalOpen(true);
  };

  const openEdit = (entry: KnowledgeEntry) => {
    setEditing(entry);
    setTitle(entry.title);
    setCategory(entry.category);
    setContent(entry.content);
    setKeywordsText(entry.keywords.join(", "));
    setIsActive(entry.is_active);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    setError(null);
    const keywords = keywordsText
      .split(",")
      .map((k) => k.trim())
      .filter(Boolean);

    try {
      if (editing) {
        await adminApi.updateKnowledge(editing.id, {
          title: title.trim(),
          category: category.trim(),
          content: content.trim(),
          keywords,
          is_active: isActive,
        });
      } else {
        await adminApi.createKnowledge({
          title: title.trim(),
          category: category.trim(),
          content: content.trim(),
          keywords,
          is_active: isActive,
        });
      }
      setModalOpen(false);
      await loadEntries();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save knowledge entry.");
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (entry: KnowledgeEntry) => {
    try {
      await adminApi.updateKnowledge(entry.id, { is_active: !entry.is_active });
      await loadEntries();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update entry.");
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await adminApi.deleteKnowledge(id);
      await loadEntries();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete entry.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#0F172A]">Knowledge Base</h1>
          <p className="text-sm text-[#64748B]">
            Manage verified business information retrieved by the AI assistant. Changes take
            effect immediately on subsequent chat queries.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-lg bg-[#6366F1] px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-600 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Add Entry
        </button>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800">
          <AlertCircle className="h-4 w-4 text-[#DC2626]" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <LoadingSkeleton rows={5} />
      ) : entries.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-8 w-8" />}
          title="No knowledge entries yet"
          description="Add verified courses, services, and policy entries to ground the AI assistant."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {entries.map((entry) => (
            <Card key={entry.id} className="flex flex-col justify-between p-5">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <Badge variant="indigo">{entry.category}</Badge>
                    <h3 className="mt-2 text-sm font-bold text-[#0F172A]">{entry.title}</h3>
                  </div>
                  <Badge variant={entry.is_active ? "success" : "neutral"}>
                    {entry.is_active ? "Active" : "Disabled"}
                  </Badge>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[#64748B]">{entry.content}</p>
                {entry.keywords.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1">
                    {entry.keywords.map((kw) => (
                      <span
                        key={kw}
                        className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-[#0F172A]"
                      >
                        {kw}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-[#E2E8F0] pt-3">
                <button
                  type="button"
                  onClick={() => void toggleActive(entry)}
                  className="text-xs font-semibold text-[#6366F1] hover:underline cursor-pointer"
                >
                  {entry.is_active ? "Disable" : "Enable"}
                </button>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => openEdit(entry)}
                    className="rounded-md border border-[#E2E8F0] p-1.5 text-[#0F172A] hover:bg-slate-100 cursor-pointer"
                    title="Edit entry"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(entry.id)}
                    className="rounded-md border border-red-200 p-1.5 text-[#DC2626] hover:bg-red-50 cursor-pointer"
                    title="Delete entry"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
              <h2 className="text-base font-bold text-[#0F172A]">
                {editing ? "Edit Knowledge Entry" : "New Knowledge Entry"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1.5 text-[#64748B] hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#0F172A]">Title *</label>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm focus:border-[#6366F1] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0F172A]">Category *</label>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm focus:border-[#6366F1] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0F172A]">Content *</label>
                <textarea
                  rows={4}
                  required
                  minLength={10}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm focus:border-[#6366F1] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0F172A]">
                  Keywords (comma-separated)
                </label>
                <input
                  type="text"
                  value={keywordsText}
                  onChange={(e) => setKeywordsText(e.target.value)}
                  placeholder="python, course, beginners"
                  className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm focus:border-[#6366F1] focus:outline-none"
                />
              </div>
              <label className="flex items-center gap-2 text-xs text-[#0F172A] cursor-pointer">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="h-4 w-4 rounded border-[#E2E8F0]"
                />
                Active (available for AI retrieval)
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-[#E2E8F0] px-4 py-2 text-xs font-semibold text-[#0F172A] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-[#6366F1] px-4 py-2 text-xs font-semibold text-white disabled:opacity-50 cursor-pointer"
                >
                  {saving ? "Saving..." : "Save Entry"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
