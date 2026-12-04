import React, { useCallback, useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { adminCatalogueApi } from "../../services/api";
import type {
  BusinessServiceItem,
  CareerPathwaySummary,
  CategoryItem,
  FAQItem,
  InternshipTrack,
} from "../../types";
import { Card } from "../../components/ui/Card";
import { Badge } from "../../components/ui/Badge";

export function AdminCataloguePage() {
  const [tab, setTab] = useState<"categories" | "pathways" | "internships" | "services" | "faqs">(
    "categories"
  );
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [pathways, setPathways] = useState<CareerPathwaySummary[]>([]);
  const [internships, setInternships] = useState<InternshipTrack[]>([]);
  const [services, setServices] = useState<BusinessServiceItem[]>([]);
  const [faqs, setFaqs] = useState<FAQItem[]>([]);

  const [faqQ, setFaqQ] = useState("");
  const [faqA, setFaqA] = useState("");

  const loadAll = useCallback(async () => {
    const [c, p, i, s, f] = await Promise.allSettled([
      adminCatalogueApi.getCategories(),
      adminCatalogueApi.getPathways(),
      adminCatalogueApi.getInternships(),
      adminCatalogueApi.getBusinessServices(),
      adminCatalogueApi.getFaqs(),
    ]);
    if (c.status === "fulfilled") setCategories(c.value);
    if (p.status === "fulfilled") setPathways(p.value);
    if (i.status === "fulfilled") setInternships(i.value);
    if (s.status === "fulfilled") setServices(s.value);
    if (f.status === "fulfilled") setFaqs(f.value);
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleAddFaq = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!faqQ.trim() || !faqA.trim()) return;
    await adminCatalogueApi.createFaq({
      question: faqQ.trim(),
      answer: faqA.trim(),
      is_active: true,
    });
    setFaqQ("");
    setFaqA("");
    await loadAll();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#0F172A]">Catalogue &amp; Content</h1>
        <p className="text-sm text-[#64748B]">
          View and manage categories, career pathways, demonstration internships, business
          services, and FAQs.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {(
          [
            ["categories", `Categories (${categories.length})`],
            ["pathways", `Career Pathways (${pathways.length})`],
            ["internships", `Internships (${internships.length})`],
            ["services", `Business Services (${services.length})`],
            ["faqs", `FAQs (${faqs.length})`],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold cursor-pointer ${
              tab === key
                ? "bg-[#4F46E5] text-white"
                : "border border-[#E2E8F0] bg-white text-[#64748B]"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "categories" && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((c) => (
            <Card key={c.id} className="p-5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#0F172A]">{c.name}</h3>
                <Badge variant="indigo">{c.course_count} courses</Badge>
              </div>
              <p className="mt-2 text-xs text-[#64748B]">{c.description}</p>
            </Card>
          ))}
        </div>
      )}

      {tab === "pathways" && (
        <div className="grid gap-4 sm:grid-cols-2">
          {pathways.map((p) => (
            <Card key={p.id} className="p-5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#0F172A]">{p.title}</h3>
                <Badge variant="success">{p.step_count} steps</Badge>
              </div>
              <p className="mt-2 text-xs text-[#64748B]">{p.description}</p>
            </Card>
          ))}
        </div>
      )}

      {tab === "internships" && (
        <div className="grid gap-4 sm:grid-cols-2">
          {internships.map((i) => (
            <Card key={i.id} className="p-5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#0F172A]">{i.title}</h3>
                <Badge variant="indigo">{i.status}</Badge>
              </div>
              <p className="mt-2 text-xs text-[#64748B]">{i.description}</p>
            </Card>
          ))}
        </div>
      )}

      {tab === "services" && (
        <div className="grid gap-4 sm:grid-cols-2">
          {services.map((s) => (
            <Card key={s.id} className="p-5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#0F172A]">{s.title}</h3>
                <Badge variant="teal">{s.status}</Badge>
              </div>
              <p className="mt-2 text-xs text-[#64748B]">{s.summary}</p>
            </Card>
          ))}
        </div>
      )}

      {tab === "faqs" && (
        <div className="space-y-4">
          <Card className="p-5">
            <h2 className="text-sm font-bold text-[#0F172A]">Add Global FAQ</h2>
            <form onSubmit={handleAddFaq} className="mt-3 space-y-3">
              <input
                type="text"
                required
                value={faqQ}
                onChange={(e) => setFaqQ(e.target.value)}
                placeholder="Question..."
                className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-xs"
              />
              <textarea
                rows={2}
                required
                value={faqA}
                onChange={(e) => setFaqA(e.target.value)}
                placeholder="Answer..."
                className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-xs"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#4F46E5] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" /> Add FAQ
              </button>
            </form>
          </Card>

          <div className="space-y-2.5">
            {faqs.map((f) => (
              <Card key={f.id} className="flex items-start justify-between gap-4 p-4">
                <div>
                  <h3 className="text-xs font-bold text-[#0F172A]">{f.question}</h3>
                  <p className="mt-1 text-xs text-[#64748B]">{f.answer}</p>
                </div>
                <button
                  type="button"
                  onClick={() => void adminCatalogueApi.deleteFaq(f.id).then(loadAll)}
                  className="rounded border border-red-200 p-1.5 text-[#DC2626] hover:bg-red-50 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
