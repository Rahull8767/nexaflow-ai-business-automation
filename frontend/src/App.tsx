import { lazy, Suspense } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { AuthProvider } from "./context/AuthContext";
import { CompareProvider } from "./context/CompareContext";
import { AssistantProvider } from "./context/AssistantContext";
import { HomePage } from "./pages/public/HomePage";
import { FloatingAssistant } from "./components/chatbot/FloatingAssistant";
import { CompareBar } from "./components/catalogue/CompareBar";

const CoursesPage = lazy(() =>
  import("./pages/public/CoursesPage").then((m) => ({ default: m.CoursesPage }))
);
const CourseDetailPage = lazy(() =>
  import("./pages/public/CourseDetailPage").then((m) => ({ default: m.CourseDetailPage }))
);
const SearchPage = lazy(() =>
  import("./pages/public/SearchPage").then((m) => ({ default: m.SearchPage }))
);
const CareerPathsPage = lazy(() =>
  import("./pages/public/CareerPathsPage").then((m) => ({ default: m.CareerPathsPage }))
);
const CareerPathDetailPage = lazy(() =>
  import("./pages/public/CareerPathDetailPage").then((m) => ({ default: m.CareerPathDetailPage }))
);
const InternshipsPage = lazy(() =>
  import("./pages/public/InternshipsPage").then((m) => ({ default: m.InternshipsPage }))
);
const InternshipDetailPage = lazy(() =>
  import("./pages/public/InternshipDetailPage").then((m) => ({ default: m.InternshipDetailPage }))
);
const BusinessPage = lazy(() =>
  import("./pages/public/BusinessPage").then((m) => ({ default: m.BusinessPage }))
);
const BusinessDetailPage = lazy(() =>
  import("./pages/public/BusinessDetailPage").then((m) => ({ default: m.BusinessDetailPage }))
);
const ComparePage = lazy(() =>
  import("./pages/public/ComparePage").then((m) => ({ default: m.ComparePage }))
);
const AiCounsellorPage = lazy(() =>
  import("./pages/public/AiCounsellorPage").then((m) => ({ default: m.AiCounsellorPage }))
);
const AboutPage = lazy(() =>
  import("./pages/public/StaticPages").then((m) => ({ default: m.AboutPage }))
);
const ContactPage = lazy(() =>
  import("./pages/public/StaticPages").then((m) => ({ default: m.ContactPage }))
);
const PrivacyPage = lazy(() =>
  import("./pages/public/StaticPages").then((m) => ({ default: m.PrivacyPage }))
);
const HelpPage = lazy(() =>
  import("./pages/public/StaticPages").then((m) => ({ default: m.HelpPage }))
);
const NotFoundPage = lazy(() =>
  import("./pages/public/StaticPages").then((m) => ({ default: m.NotFoundPage }))
);

const AdminLoginPage = lazy(() =>
  import("./pages/admin/AdminLoginPage").then((m) => ({ default: m.AdminLoginPage }))
);
const AdminLayout = lazy(() =>
  import("./components/layout/AdminLayout").then((m) => ({ default: m.AdminLayout }))
);
const AdminOverviewPage = lazy(() =>
  import("./pages/admin/AdminOverviewPage").then((m) => ({ default: m.AdminOverviewPage }))
);
const AdminLeadsPage = lazy(() =>
  import("./pages/admin/AdminLeadsPage").then((m) => ({ default: m.AdminLeadsPage }))
);
const AdminCoursesPage = lazy(() =>
  import("./pages/admin/AdminCoursesPage").then((m) => ({ default: m.AdminCoursesPage }))
);
const AdminCataloguePage = lazy(() =>
  import("./pages/admin/AdminCataloguePage").then((m) => ({ default: m.AdminCataloguePage }))
);
const AdminConversationsPage = lazy(() =>
  import("./pages/admin/AdminConversationsPage").then((m) => ({
    default: m.AdminConversationsPage,
  }))
);
const AdminWorkflowsPage = lazy(() =>
  import("./pages/admin/AdminWorkflowsPage").then((m) => ({ default: m.AdminWorkflowsPage }))
);
const AdminKnowledgePage = lazy(() =>
  import("./pages/admin/AdminKnowledgePage").then((m) => ({ default: m.AdminKnowledgePage }))
);
const AdminAnalyticsPage = lazy(() =>
  import("./pages/admin/AdminAnalyticsPage").then((m) => ({ default: m.AdminAnalyticsPage }))
);
const AdminSettingsPage = lazy(() =>
  import("./pages/admin/AdminSettingsPage").then((m) => ({ default: m.AdminSettingsPage }))
);

function RouteFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] text-sm text-[#64748B]">
      <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#4F46E5]" />
      Loading...
    </div>
  );
}

export function App() {
  return (
    <AuthProvider>
      <CompareProvider>
        <AssistantProvider>
          <BrowserRouter basename={import.meta.env.BASE_URL}>
            <Suspense fallback={<RouteFallback />}>
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/courses" element={<CoursesPage />} />
                <Route path="/courses/:slug" element={<CourseDetailPage />} />
                <Route path="/categories/:slug" element={<CoursesPage />} />
                <Route path="/search" element={<SearchPage />} />
                <Route path="/career-pathways" element={<CareerPathsPage />} />
                <Route path="/career-pathways/:slug" element={<CareerPathDetailPage />} />
                <Route path="/internships" element={<InternshipsPage />} />
                <Route path="/internships/:slug" element={<InternshipDetailPage />} />
                <Route path="/business" element={<BusinessPage />} />
                <Route path="/business/:slug" element={<BusinessDetailPage />} />
                <Route path="/ai-assistant" element={<AiCounsellorPage />} />
                <Route path="/compare" element={<ComparePage />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/contact" element={<ContactPage />} />
                <Route path="/privacy" element={<PrivacyPage />} />
                <Route path="/help" element={<HelpPage />} />

                <Route path="/admin/login" element={<AdminLoginPage />} />
                <Route path="/admin" element={<AdminLayout />}>
                  <Route index element={<AdminOverviewPage />} />
                  <Route path="leads" element={<AdminLeadsPage />} />
                  <Route path="courses" element={<AdminCoursesPage />} />
                  <Route path="catalogue" element={<AdminCataloguePage />} />
                  <Route path="conversations" element={<AdminConversationsPage />} />
                  <Route path="workflows" element={<AdminWorkflowsPage />} />
                  <Route path="automation" element={<AdminWorkflowsPage />} />
                  <Route path="knowledge" element={<AdminKnowledgePage />} />
                  <Route path="analytics" element={<AdminAnalyticsPage />} />
                  <Route path="settings" element={<AdminSettingsPage />} />
                </Route>

                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </Suspense>
            <CompareBar />
            <FloatingAssistant />
          </BrowserRouter>
        </AssistantProvider>
      </CompareProvider>
    </AuthProvider>
  );
}

export default App;
