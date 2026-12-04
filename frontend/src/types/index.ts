export interface ServiceItem {
  id: string;
  name: string;
  category: string;
  description: string;
  highlights: string[];
}

export interface KnowledgeSourceRef {
  id: number;
  title: string;
  category: string;
}

export interface CourseRecommendation {
  id: number;
  slug: string;
  title: string;
  category_name: string;
  difficulty: string;
  reason: string;
}

export interface PageContext {
  page_type: string;
  entity_slug?: string | null;
  entity_title?: string | null;
}

export interface ChatMessage {
  id: number;
  role: "user" | "assistant";
  content: string;
  detected_intent?: string | null;
  suggested_action?: string | null;
  interested_service?: string | null;
  knowledge_sources?: KnowledgeSourceRef[];
  recommended_courses?: CourseRecommendation[];
  created_at: string;
}

export interface ChatSessionResponse {
  conversation_id: string;
  session_token: string;
  welcome_message: string;
  created_at: string;
}

export interface ChatReplyResponse {
  conversation_id: string;
  user_message: ChatMessage;
  assistant_message: ChatMessage;
  intent: string;
  interested_service: string | null;
  lead_interest: boolean;
  suggested_action:
    | "none"
    | "open_lead_form"
    | "suggest_service"
    | "request_clarification"
    | "open_course"
    | "open_pathway"
    | "compare_courses"
    | "request_consultation";
  ai_available: boolean;
  knowledge_sources?: KnowledgeSourceRef[];
  recommended_courses?: CourseRecommendation[];
}

export interface CategoryItem {
  id: number;
  slug: string;
  name: string;
  description: string;
  icon: string;
  display_order: number;
  course_count: number;
}

export interface CourseModule {
  id: number;
  order_index: number;
  title: string;
  description: string;
  topics: string[];
  outcomes: string[];
  duration_label?: string | null;
}

export interface FAQItem {
  id: number;
  course_id?: number | null;
  question: string;
  answer: string;
  order_index: number;
  is_active: boolean;
}

export interface CourseListItem {
  id: number;
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  category_id: number;
  category_name: string;
  category_slug: string;
  difficulty: "Beginner" | "Intermediate" | "Advanced";
  program_type: string;
  learning_format: string;
  duration_label?: string | null;
  skills: string[];
  thumbnail_url?: string | null;
  status: "draft" | "published" | "archived";
  is_featured: boolean;
  created_at: string;
}

export interface CareerPathwaySummary {
  id: number;
  slug: string;
  title: string;
  description: string;
  required_skills: string[];
  status: string;
  step_count: number;
}

export interface CareerPathwayStep {
  id: number;
  step_order: number;
  title: string;
  description: string;
  course_id?: number | null;
  course_slug?: string | null;
  course_title?: string | null;
}

export interface CareerPathwayDetail extends CareerPathwaySummary {
  prerequisites: string[];
  suggested_projects: string[];
  steps: CareerPathwayStep[];
}

export interface CourseDetail extends CourseListItem {
  languages: string[];
  prerequisites: string[];
  learning_outcomes: string[];
  practical_projects: string[];
  suitable_audience: string;
  modules: CourseModule[];
  faqs: FAQItem[];
  related_courses: CourseListItem[];
  related_pathways: CareerPathwaySummary[];
}

export interface InternshipTrack {
  id: number;
  slug: string;
  title: string;
  track_name: string;
  description: string;
  required_skills: string[];
  learning_objectives: string[];
  project_work: string;
  duration_label?: string | null;
  mode?: string | null;
  selection_info?: string | null;
  status: string;
}

export interface BusinessServiceItem {
  id: number;
  slug: string;
  title: string;
  summary: string;
  problem_statement: string;
  proposed_solution: string;
  workflow_explanation: string;
  intended_benefits: string[];
  use_cases: string[];
  status: string;
}

export interface GlobalSearchResponse {
  query: string;
  interpreted_hint?: string | null;
  total: number;
  courses: CourseListItem[];
  pathways: CareerPathwaySummary[];
  internships: InternshipTrack[];
  business_services: BusinessServiceItem[];
}

export interface SearchSuggestion {
  type: "course" | "category" | "pathway" | "internship" | "business";
  title: string;
  subtitle: string;
  url: string;
}

export interface LeadCreatePayload {
  full_name: string;
  email: string;
  phone?: string;
  interested_service: string;
  customer_type: "Student" | "Working professional" | "Business owner" | "Other";
  enquiry_message: string;
  preferred_contact_method: "Email" | "Phone";
  source:
    | "Website"
    | "Chatbot"
    | "Service Card"
    | "Contact Form"
    | "Course Page"
    | "Career Pathway"
    | "Internship Page"
    | "Business Page";
  enquiry_type?: "course" | "internship" | "business" | "general";
  entity_type?: string;
  entity_id?: number;
  company_name?: string;
  skill_level?: string;
  consent: boolean;
  conversation_id?: string;
  idempotency_key: string;
}

export interface LeadCreateResponse {
  id: number;
  reference_id: string;
  priority: string;
  score: number;
  status: string;
  workflow_id: number;
  message: string;
}

export interface AdminUser {
  id: number;
  email: string;
  role: string;
  is_active: boolean;
  created_at: string;
}

export interface WorkflowStep {
  id: number;
  step_name: string;
  status: "Pending" | "Running" | "Success" | "Failed" | "Skipped";
  safe_error_message?: string | null;
  retry_count: number;
  started_at?: string | null;
  completed_at?: string | null;
}

export interface WorkflowExecution {
  id: number;
  lead_id: number;
  lead_reference?: string;
  lead_name?: string;
  trigger: string;
  status: "Pending" | "Running" | "Completed" | "Partially Completed" | "Failed";
  started_at: string;
  completed_at?: string | null;
  duration_ms?: number | null;
  steps?: WorkflowStep[];
}

export interface LeadNote {
  id: number;
  lead_id: number;
  administrator_id?: number | null;
  content: string;
  created_at: string;
}

export interface LeadStatusHistory {
  id: number;
  lead_id: number;
  previous_status?: string | null;
  new_status: string;
  administrator_id?: number | null;
  created_at: string;
}

export interface LeadListItem {
  id: number;
  reference_id: string;
  full_name: string;
  email: string;
  phone?: string | null;
  interested_service: string;
  customer_type: string;
  preferred_contact_method: string;
  source: string;
  score: number;
  priority: "Hot" | "Warm" | "Cold";
  status: "New" | "Contacted" | "In Progress" | "Qualified" | "Converted" | "Closed";
  created_at: string;
}

export interface LeadDetail extends LeadListItem {
  enquiry_message: string;
  consent: boolean;
  scoring_reasons: string[];
  ai_summary?: string | null;
  suggested_follow_up?: string | null;
  conversation_id?: string | null;
  updated_at: string;
  notes: LeadNote[];
  status_history: LeadStatusHistory[];
  workflows: WorkflowExecution[];
}

export interface PaginatedLeads {
  items: LeadListItem[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface LabelValuePoint {
  label: string;
  value: number;
}

export interface DateCountPoint {
  date: string;
  count: number;
}

export interface DashboardSummary {
  total_leads: number;
  new_leads: number;
  hot_leads: number;
  converted_leads: number;
  course_enquiries: number;
  internship_enquiries: number;
  business_enquiries: number;
  total_published_courses: number;
  total_conversations: number;
  successful_workflows: number;
  failed_workflows: number;
  conversion_rate: number;
  leads_over_time: DateCountPoint[];
  leads_by_service: LabelValuePoint[];
  priority_distribution: LabelValuePoint[];
  status_distribution: LabelValuePoint[];
  workflow_success_rate: LabelValuePoint[];
}

export interface ActivityLog {
  id: number;
  event_type: string;
  entity_type: string;
  entity_id?: string | null;
  description: string;
  created_at: string;
}

export interface AnalyticsData {
  date_range: string;
  total_leads: number;
  conversion_rate: number;
  average_lead_score: number;
  lead_acquisition_trends: DateCountPoint[];
  service_popularity: LabelValuePoint[];
  source_comparison: LabelValuePoint[];
  customer_type_distribution: LabelValuePoint[];
  conversion_funnel: LabelValuePoint[];
  priority_distribution: LabelValuePoint[];
  intent_breakdown: LabelValuePoint[];
  automation_performance: LabelValuePoint[];
}

export interface KnowledgeEntry {
  id: number;
  title: string;
  category: string;
  content: string;
  keywords: string[];
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface AdminConversationSummary {
  id: string;
  detected_intent: string;
  status: string;
  message_count: number;
  associated_lead_reference?: string | null;
  created_at: string;
  last_message_at: string;
}

export interface AdminConversationDetail {
  id: string;
  detected_intent: string;
  status: string;
  associated_lead_id?: number | null;
  associated_lead_reference?: string | null;
  created_at: string;
  last_message_at: string;
  messages: ChatMessage[];
}

export interface PaginatedWorkflows {
  summary: {
    total: number;
    completed: number;
    failed: number;
    pending: number;
    partially_completed: number;
  };
  items: WorkflowExecution[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
