import { BrowserRouter, Route, Routes } from "react-router-dom";
import { DefaultProviders } from "./components/providers/default.tsx";
import AuthCallback from "./pages/auth/Callback.tsx";
import NotFound from "./pages/NotFound.tsx";
import AppLayout from "./pages/dashboard/layout.tsx";
import DashboardPage from "./pages/dashboard/page.tsx";
import NewContentPage from "./pages/dashboard/new/page.tsx";
import ContentsListPage from "./pages/dashboard/contents/page.tsx";
import ContentDetailPage from "./pages/dashboard/contents/detail/page.tsx";
import AIRecommendPage from "./pages/dashboard/ai/page.tsx";
import SNSGeneratorPage from "./pages/dashboard/sns/page.tsx";
import NewsletterPage from "./pages/dashboard/newsletter/page.tsx";
import CalendarPage from "./pages/dashboard/calendar/page.tsx";
import { useServiceWorker } from "@/hooks/use-service-worker.ts";

export default function App() {
  useServiceWorker();
  return (
    <DefaultProviders>
      <BrowserRouter>
        <Routes>
          <Route path="/auth/callback" element={<AuthCallback />} />

          <Route element={<AppLayout />}>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/dashboard/new" element={<NewContentPage />} />
            <Route path="/dashboard/contents" element={<ContentsListPage />} />
            <Route path="/dashboard/contents/:id" element={<ContentDetailPage />} />
            <Route path="/dashboard/ai" element={<AIRecommendPage />} />
            <Route path="/dashboard/sns" element={<SNSGeneratorPage />} />
            <Route path="/dashboard/newsletter" element={<NewsletterPage />} />
            <Route path="/dashboard/calendar" element={<CalendarPage />} />
          </Route>

          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </DefaultProviders>
  );
}
