import type {
  ActivityLog,
  AdminConversationDetail,
  AdminConversationSummary,
  AdminUser,
  AnalyticsData,
  BusinessServiceItem,
  CareerPathwayDetail,
  CareerPathwaySummary,
  CategoryItem,
  ChatMessage,
  ChatReplyResponse,
  ChatSessionResponse,
  CourseDetail,
  CourseListItem,
  DashboardSummary,
  FAQItem,
  GlobalSearchResponse,
  InternshipTrack,
  KnowledgeEntry,
  LeadCreatePayload,
  LeadCreateResponse,
  LeadDetail,
  LeadNote,
  PageContext,
  PaginatedLeads,
  PaginatedWorkflows,
  SearchSuggestion,
  ServiceItem,
  WorkflowExecution,
} from "../types";

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, "") || "";
const TOKEN_STORAGE_KEY = "nexaflow_admin_token";

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export function getStoredToken(): string | null {
  return sessionStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredToken(token: string | null): void {
  if (token) {
    sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    sessionStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(options.headers);
  if (!headers.has("Content-Type") && options.body) {
    headers.set("Content-Type", "application/json");
  }
  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers,
      credentials: "include",
    });
  } catch {
    throw new ApiError("Network error. Please check your connection and try again.", 0);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = typeof data?.detail === "string" ? data.detail : "Request failed.";
    throw new ApiError(message, response.status);
  }
  return data as T;
}

export const publicApi = {
  health: () => request<{ status: string; database: string; ai_configured: boolean }>("/api/health"),
  getServices: () => request<{ services: ServiceItem[]; valid_service_names: string[] }>("/api/services"),
  createConversation: () =>
    request<ChatSessionResponse>("/api/chat/conversations", { method: "POST" }),
  sendMessage: (
    payload: {
      conversation_id: string;
      session_token: string;
      message: string;
      page_context?: PageContext;
    },
    signal?: AbortSignal
  ) =>
    request<ChatReplyResponse>("/api/chat/message", {
      method: "POST",
      body: JSON.stringify(payload),
      signal,
    }),
  getConversationMessages: (conversationId: string, sessionToken: string) =>
    request<{ conversation_id: string; messages: ChatMessage[] }>(
      `/api/chat/conversations/${encodeURIComponent(conversationId)}/messages`,
      { headers: { "X-Session-Token": sessionToken } }
    ),
  submitLead: (payload: LeadCreatePayload) =>
    request<LeadCreateResponse>("/api/leads", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
};

export const authApi = {
  login: (email: string, password: string) =>
    request<{ access_token: string; expires_at: string; admin: AdminUser }>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  logout: () => request<{ message: string }>("/api/auth/logout", { method: "POST" }),
  me: () => request<AdminUser>("/api/auth/me"),
};

export const adminApi = {
  getDashboardSummary: (range: "7d" | "30d" | "all") =>
    request<DashboardSummary>(`/api/admin/dashboard/summary?range=${range}`),
  getActivity: (limit = 20) =>
    request<ActivityLog[]>(`/api/admin/dashboard/activity?limit=${limit}`),
  getAnalytics: (range: "7d" | "30d" | "all") =>
    request<AnalyticsData>(`/api/admin/analytics?range=${range}`),

  getLeads: (params: Record<string, string | number | undefined>) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== "") qs.set(k, String(v));
    });
    return request<PaginatedLeads>(`/api/admin/leads?${qs.toString()}`);
  },
  getLeadDetail: (id: number) => request<LeadDetail>(`/api/admin/leads/${id}`),
  updateLeadStatus: (id: number, status: string) =>
    request<LeadDetail>(`/api/admin/leads/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),
  addLeadNote: (id: number, content: string) =>
    request<LeadNote>(`/api/admin/leads/${id}/notes`, {
      method: "POST",
      body: JSON.stringify({ content }),
    }),
  deleteLead: (id: number) =>
    request<void>(`/api/admin/leads/${id}`, { method: "DELETE" }),
  exportLeadsCsv: async (params: Record<string, string | undefined>) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v) qs.set(k, v);
    });
    const token = getStoredToken();
    const res = await fetch(`${API_BASE_URL}/api/admin/leads/export?${qs.toString()}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      credentials: "include",
    });
    if (!res.ok) throw new ApiError("Failed to export CSV.", res.status);
    return res.blob();
  },

  getWorkflows: (params: { status?: string; page?: number; page_size?: number }) => {
    const qs = new URLSearchParams();
    if (params.status) qs.set("status", params.status);
    if (params.page) qs.set("page", String(params.page));
    if (params.page_size) qs.set("page_size", String(params.page_size));
    return request<PaginatedWorkflows>(`/api/admin/workflows?${qs.toString()}`);
  },
  getWorkflowDetail: (id: number) => request<WorkflowExecution>(`/api/admin/workflows/${id}`),
  retryWorkflow: (id: number) =>
    request<WorkflowExecution>(`/api/admin/workflows/${id}/retry`, { method: "POST" }),

  getConversations: (params: Record<string, string | number | undefined>) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== "") qs.set(k, String(v));
    });
    return request<{
      items: AdminConversationSummary[];
      total: number;
      page: number;
      page_size: number;
      total_pages: number;
    }>(`/api/admin/conversations?${qs.toString()}`);
  },
  getConversationDetail: (id: string) =>
    request<AdminConversationDetail>(`/api/admin/conversations/${encodeURIComponent(id)}`),
  deleteConversation: (id: string) =>
    request<void>(`/api/admin/conversations/${encodeURIComponent(id)}`, { method: "DELETE" }),

  getKnowledge: () => request<KnowledgeEntry[]>("/api/admin/knowledge"),
  createKnowledge: (payload: {
    title: string;
    category: string;
    content: string;
    keywords: string[];
    is_active: boolean;
  }) =>
    request<KnowledgeEntry>("/api/admin/knowledge", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateKnowledge: (
    id: number,
    payload: Partial<{
      title: string;
      category: string;
      content: string;
      keywords: string[];
      is_active: boolean;
    }>
  ) =>
    request<KnowledgeEntry>(`/api/admin/knowledge/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  deleteKnowledge: (id: number) =>
    request<void>(`/api/admin/knowledge/${id}`, { method: "DELETE" }),

  getAiDiagnostics: () =>
    request<{
      provider: string;
      api_key_configured: boolean;
      configured_model: string;
      connection_status: string;
      last_success_at: string | null;
      last_error_category: string | null;
      last_response_time_ms: number | null;
    }>("/api/admin/ai/diagnostics"),
  testAiConnection: () =>
    request<{
      provider: string;
      api_key_configured: boolean;
      configured_model: string;
      connection_status: string;
      last_success_at: string | null;
      last_error_category: string | null;
      last_response_time_ms: number | null;
      test_passed: boolean;
      detail: string;
    }>("/api/admin/ai/test", { method: "POST" }),
};

export const catalogueApi = {
  getCategories: () => request<CategoryItem[]>("/api/categories"),
  getCourses: (params: Record<string, string | number | boolean | undefined> = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== "") qs.set(k, String(v));
    });
    return request<{
      items: CourseListItem[];
      total: number;
      page: number;
      page_size: number;
      total_pages: number;
    }>(`/api/courses?${qs.toString()}`);
  },
  getCourseDetail: (slug: string) =>
    request<CourseDetail>(`/api/courses/${encodeURIComponent(slug)}`),
  compareCourses: (courseIds: number[], includeAiSummary = false) =>
    request<{ courses: CourseDetail[]; ai_comparison: string | null }>("/api/courses/compare", {
      method: "POST",
      body: JSON.stringify({ course_ids: courseIds, include_ai_summary: includeAiSummary }),
    }),
  search: (q: string) =>
    request<GlobalSearchResponse>(`/api/search?q=${encodeURIComponent(q)}`),
  getSuggestions: (q: string, signal?: AbortSignal) =>
    request<{ suggestions: SearchSuggestion[] }>(
      `/api/search/suggestions?q=${encodeURIComponent(q)}`,
      { signal }
    ),
  getCareerPathways: () => request<CareerPathwaySummary[]>("/api/career-pathways"),
  getCareerPathwayDetail: (slug: string) =>
    request<CareerPathwayDetail>(`/api/career-pathways/${encodeURIComponent(slug)}`),
  getInternships: () => request<InternshipTrack[]>("/api/internships"),
  getInternshipDetail: (slug: string) =>
    request<InternshipTrack>(`/api/internships/${encodeURIComponent(slug)}`),
  getBusinessServices: () => request<BusinessServiceItem[]>("/api/business-services"),
  getBusinessServiceDetail: (slug: string) =>
    request<BusinessServiceItem>(`/api/business-services/${encodeURIComponent(slug)}`),
  getFaqs: () => request<FAQItem[]>("/api/faqs"),
};

export const adminCatalogueApi = {
  getCourses: () => request<CourseListItem[]>("/api/admin/catalogue/courses"),
  createCourse: (payload: Record<string, unknown>) =>
    request<CourseListItem>("/api/admin/catalogue/courses", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateCourse: (id: number, payload: Record<string, unknown>) =>
    request<CourseListItem>(`/api/admin/catalogue/courses/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  deleteCourse: (id: number) =>
    request<void>(`/api/admin/catalogue/courses/${id}`, { method: "DELETE" }),
  getCategories: () => request<CategoryItem[]>("/api/admin/catalogue/categories"),
  createCategory: (payload: Record<string, unknown>) =>
    request<CategoryItem>("/api/admin/catalogue/categories", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  getPathways: () => request<CareerPathwaySummary[]>("/api/admin/catalogue/career-pathways"),
  getInternships: () => request<InternshipTrack[]>("/api/admin/catalogue/internships"),
  getBusinessServices: () => request<BusinessServiceItem[]>("/api/admin/catalogue/business-services"),
  getFaqs: () => request<FAQItem[]>("/api/admin/catalogue/faqs"),
  createFaq: (payload: { question: string; answer: string; is_active: boolean }) =>
    request<FAQItem>("/api/admin/catalogue/faqs", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  deleteFaq: (id: number) =>
    request<void>(`/api/admin/catalogue/faqs/${id}`, { method: "DELETE" }),
};
