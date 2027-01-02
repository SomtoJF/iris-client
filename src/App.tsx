import { useEffect } from "react";
import "./App.css";
import Home from "./pages/page";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router";
import { Toaster } from "./components/ui/sonner";
import { RealtimeEventProvider } from "./context/RealTimeEventContext";
import Login from "./pages/login/page";
import Signup from "./pages/signup/page";
import {
  MutationCache,
  QueryCache,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import { ApiError } from "./services/api";
import { useUserStore } from "./zustand/userstore";
import { queryKeys } from "./querykeyfactory";
import Dashboard from "./pages/dashboard/page";
import JobSearchPage from "./pages/job-search/page";
import ApplicationsPage from "./pages/applications/page";
import ApplicationLivePage from "./pages/applications/live-page";
import { ProtectedLayout } from "./layout/ProtectedLayout";
import { AuthLayout } from "./layout/AuthLayout";
import ResumeOnboardingPage from "./pages/onboarding/resume/page";
import { OnboardingLayout } from "./pages/onboarding/onboarding-layout";
import ApplicationOnboardingPage from "./pages/onboarding/application/page";
import SettingsLayout from "./layout/SettingsLayout";
import ApplicationProfile from "./pages/settings/application-profile/ApplicationProfile";
import Account from "./pages/settings/account/Account";
import AdminPage from "./pages/settings/admin/page";
import Resumes from "./pages/settings/resumes/Resumes";
import FeedbackPage from "./pages/feedback/page";
import { TooltipProvider } from "./components/ui/tooltip";
import DashboardLayout from "./layout/DashboardLayout";
import NotFound from "./pages/not-found/page";
import AnalyticsPage from "./pages/analytics/page";
import AutopilotPage from "./pages/autopilot/page";
import MatchesPage from "./pages/matches/page";
import { useFetchCurrentUser } from "./hooks/user";
import { trackFernoPage } from "./lib/ferno";

function FernoRouteTracker() {
  const { pathname, search } = useLocation();
  useEffect(() => {
    trackFernoPage(`${pathname}${search}`);
  }, [pathname, search]);
  return null;
}

// Session expired: clear auth state so ProtectedLayout redirects to /login,
// and drop every other cached query so no stale data survives the logout.
function handleAuthError(error: unknown) {
  if (!(error instanceof ApiError) || error.status !== 401 || error.ignore401)
    return;
  useUserStore.getState().clearUser();
  queryClient.setQueryData(queryKeys.user.current, null);
  const userKey = JSON.stringify(queryKeys.user.current);
  queryClient.removeQueries({
    predicate: (query) => JSON.stringify(query.queryKey) !== userKey,
  });
}

const queryClient = new QueryClient({
  queryCache: new QueryCache({ onError: handleAuthError }),
  mutationCache: new MutationCache({ onError: handleAuthError }),
});

function AdminSettings() {
  const { user } = useFetchCurrentUser();
  return user?.isAdmin ? <AdminPage /> : <Navigate to="/settings/application-profile" replace />;
}

function App() {
  return (
    <BrowserRouter>
      <QueryClientProvider client={queryClient}>
        <RealtimeEventProvider>
          <TooltipProvider>
            <Toaster />
            <FernoRouteTracker />
            <Routes>
              <Route path="/" element={<Home />} />

              <Route element={<AuthLayout />}>
                <Route path="/login" element={<Login />} />
                <Route path="/signup" element={<Signup />} />
              </Route>

              <Route element={<OnboardingLayout />}>
                <Route path="/onboarding/resume" element={<ResumeOnboardingPage />} />
                <Route path="/onboarding/application" element={<ApplicationOnboardingPage />} />
              </Route>

              <Route element={<ProtectedLayout />}>
                <Route element={<DashboardLayout />}>
                  <Route path="/dashboard" element={<Dashboard />} />
                  <Route path="/matches" element={<MatchesPage />} />
                  <Route path="/autopilot" element={<AutopilotPage />} />
                  <Route path="/job-search" element={<JobSearchPage />} />
                  <Route path="/applications" element={<ApplicationsPage />}>
                    <Route path=":id/live" element={<ApplicationLivePage />} />
                  </Route>
                  <Route path="/analytics" element={<AnalyticsPage />} />
                  <Route path="/feedback/:id?" element={<FeedbackPage />} />
                  <Route path="/settings" element={<SettingsLayout />}>
                    <Route index element={<Navigate to="application-profile" replace />} />
                    <Route path="application-profile" element={<ApplicationProfile />} />
                    <Route path="account" element={<Account />} />
                    <Route path="resumes" element={<Resumes />} />
                    <Route path="admin" element={<AdminSettings />} />
                  </Route>
                </Route>
              </Route>

              <Route path="*" element={<NotFound />} />
            </Routes>
          </TooltipProvider>
        </RealtimeEventProvider>
      </QueryClientProvider>
    </BrowserRouter>
  );
}

export default App;
