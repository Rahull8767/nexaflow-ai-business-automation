import React, { useCallback, useEffect, useState } from "react";
import { AlertCircle, BookOpen, Edit3, Plus, Star, Trash2, X } from "lucide-react";
import { adminCatalogueApi } from "../../services/api";
import type { CategoryItem, CourseListItem } from "../../types";
import { Badge } from "../../components/ui/Badge";
import { Card } from "../../components/ui/Card";
import { LoadingSkeleton } from "../../components/ui/LoadingSkeleton";

export function AdminCoursesPage() {
  const [courses, setCourses] = useState<CourseListItem[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CourseListItem | null>(null);
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState<number>(1);
  const [difficulty, setDifficulty] = useState<"Beginner" | "Intermediate" | "Advanced">("Beginner");
  const [programType, setProgramType] = useState("Certificate Course");
  const [skillsText, setSkillsText] = useState("");
  const [status, setStatus] = useState<"draft" | "published" | "archived">("published");
  const [isFeatured, setIsFeatured] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [cList, catList] = await Promise.all([
        adminCatalogueApi.getCourses(),
        adminCatalogueApi.getCategories(),
      ]);
      setCourses(cList);
      setCategories(catList);
      if (catList.length > 0 && !editing) setCategoryId(catList[0].id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load courses.");
    } finally {
      setLoading(false);
    }
  }, [editing]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const openCreate = () => {
    setEditing(null);
    setTitle("");
    setSlug("");
    setDescription("");
    setCategoryId(categories[0]?.id || 1);
    setDifficulty("Beginner");
    setProgramType("Certificate Course");
    setSkillsText("");
    setStatus("published");
    setIsFeatured(false);
    setModalOpen(true);
  };

  const openEdit = (c: CourseListItem) => {
    setEditing(c);
    setTitle(c.title);
    setSlug(c.slug);
    setDescription(c.description);
    setCategoryId(c.category_id);
    setDifficulty(c.difficulty);
    setProgramType(c.program_type);
    setSkillsText(c.skills.join(", "));
    setStatus(c.status);
    setIsFeatured(c.is_featured);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    setError(null);
    const skills = skillsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    try {
      if (editing) {
        await adminCatalogueApi.updateCourse(editing.id, {
          title: title.trim(),
          description: description.trim(),
          category_id: categoryId,
          difficulty,
          program_type: programType,
          skills,
          status,
          is_featured: isFeatured,
        });
      } else {
        const cleanSlug =
          slug.trim() ||
          title
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/(^-|-$)/g, "");
        await adminCatalogueApi.createCourse({
          slug: cleanSlug,
          title: title.trim(),
          subtitle: "Demonstration Course",
          description: description.trim(),
          category_id: categoryId,
          difficulty,
          program_type: programType,
          skills,
          status,
          is_featured: isFeatured,
        });
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save course.");
    } finally {
      setSaving(false);
    }
  };

  const quickUpdateStatus = async (c: CourseListItem, nextStatus: "published" | "draft" | "archived") => {
    try {
      await adminCatalogueApi.updateCourse(c.id, { status: nextStatus });
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update course status.");
    }
  };

  const toggleFeatured = async (c: CourseListItem) => {
    try {
      await adminCatalogueApi.updateCourse(c.id, { is_featured: !c.is_featured });
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to toggle featured.");
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await adminCatalogueApi.deleteCourse(id);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete course.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#0F172A]">Course Management</h1>
          <p className="text-sm text-[#64748B]">
            Create, edit, publish, archive, and feature courses. Published courses appear
            immediately in Search, Catalogue, and AI recommendations.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-lg bg-[#4F46E5] px-4 py-2 text-xs font-semibold text-white hover:bg-[#4338CA] cursor-pointer"
        >
          <Plus className="h-4 w-4" /> New Course
        </button>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800">
          <AlertCircle className="h-4 w-4 text-[#DC2626]" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <LoadingSkeleton rows={6} />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-[#E2E8F0] text-left text-xs">
              <thead className="bg-[#F8FAFC] text-[#64748B]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Course</th>
                  <th className="px-4 py-3 font-semibold">Category</th>
                  <th className="px-4 py-3 font-semibold">Difficulty</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Featured</th>
                  <th className="px-4 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] bg-white">
                {courses.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <BookOpen className="h-3.5 w-3.5 text-[#4F46E5]" />
                        <span className="font-semibold text-[#0F172A]">{c.title}</span>
                      </div>
                      <span className="font-mono text-[10px] text-[#64748B]">/courses/{c.slug}</span>
                    </td>
                    <td className="px-4 py-3 text-[#0F172A]">{c.category_name}</td>
                    <td className="px-4 py-3">{c.difficulty}</td>
                    <td className="px-4 py-3">
                      <select
                        value={c.status}
                        onChange={(e) =>
                          void quickUpdateStatus(
                            c,
                            e.target.value as "published" | "draft" | "archived"
                          )
                        }
                        className="rounded border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-1 text-[11px] font-semibold"
                      >
                        <option value="published">published</option>
                        <option value="draft">draft</option>
                        <option value="archived">archived</option>
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => void toggleFeatured(c)}
                        className="inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Star
                          className={`h-4 w-4 ${
                            c.is_featured ? "fill-amber-400 text-amber-500" : "text-slate-300"
                          }`}
                        />
                        <Badge variant={c.is_featured ? "warning" : "neutral"}>
                          {c.is_featured ? "Featured" : "Standard"}
                        </Badge>
                      </button>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(c)}
                          className="rounded-md border border-[#E2E8F0] p-1.5 hover:bg-slate-100 cursor-pointer"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDelete(c.id)}
                          className="rounded-md border border-red-200 p-1.5 text-[#DC2626] hover:bg-red-50 cursor-pointer"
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
        </Card>
      )}

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
              <h2 className="text-base font-bold text-[#0F172A]">
                {editing ? "Edit Course" : "Create Course"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1.5 text-[#64748B] hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold">Title *</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm"
                />
              </div>
              {!editing && (
                <div>
                  <label className="block text-xs font-semibold">URL Slug (optional)</label>
                  <input
                    type="text"
                    value={slug}
                    onChange={(e) => setSlug(e.target.value)}
                    placeholder="auto-generated-from-title"
                    className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm"
                  />
                </div>
              )}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold">Category</label>
                  <select
                    value={categoryId}
                    onChange={(e) => setCategoryId(Number(e.target.value))}
                    className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-xs"
                  >
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold">Difficulty</label>
                  <select
                    value={difficulty}
                    onChange={(e) =>
                      setDifficulty(e.target.value as "Beginner" | "Intermediate" | "Advanced")
                    }
                    className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-xs"
                  >
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold">Description *</label>
                <textarea
                  rows={3}
                  required
                  minLength={10}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold">Skills (comma-separated)</label>
                <input
                  type="text"
                  value={skillsText}
                  onChange={(e) => setSkillsText(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold">Status</label>
                  <select
                    value={status}
                    onChange={(e) =>
                      setStatus(e.target.value as "draft" | "published" | "archived")
                    }
                    className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-xs"
                  >
                    <option value="published">Published</option>
                    <option value="draft">Draft</option>
                    <option value="archived">Archived</option>
                  </select>
                </div>
                <label className="mt-6 flex items-center gap-2 text-xs font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isFeatured}
                    onChange={(e) => setIsFeatured(e.target.checked)}
                    className="h-4 w-4"
                  />
                  Featured on Homepage
                </label>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-[#E2E8F0] px-4 py-2 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-[#4F46E5] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                >
                  {saving ? "Saving..." : "Save Course"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
