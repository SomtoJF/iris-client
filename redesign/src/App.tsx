import { Navigate, Route, Routes, useParams } from "react-router";
import { UpgradeProvider } from "./components/billing";
import { UpgradeModal } from "./v2/plans";
import { RequireApp, RequireOnboarding } from "./lib/session";
import { Demo } from "./pages/auth/Auth";
import Privacy from "./pages/marketing/Privacy";
import Terms from "./pages/marketing/Terms";
import Landing, { LandingPricing } from "./v2/Landing";
import { AuthLayout, Login, Signup } from "./v2/Auth";
import { ResumeStep, ProfileStep, SearchStep } from "./v2/Onboarding";
import NotFound from "./pages/NotFound";
import V2Shell from "./v2/Shell";
import V2Overview from "./v2/Overview";
import V2Matches from "./v2/Matches";
import V2Applications from "./v2/Applications";
import V2Live from "./v2/Live";
import V2Inbox from "./v2/Inbox";
import V2Schedule from "./v2/Schedule";
import V2Autopilot from "./v2/Autopilot";
import V2Answers from "./v2/Answers";
import V2JobSearch from "./v2/JobSearch";
import V2Analytics from "./v2/Analytics";
import V2Feedback from "./v2/Feedback";
import * as V2Settings from "./v2/Settings";

/** Suggested build: a feedback post opens in the right panel, so /feedback/:id lands on /feedback?id=… */
function ToFeedbackPanel() { const { id = "new" } = useParams(); return <Navigate to={`/feedback?id=${id}`} replace />; }

export default function App() {
  return (
    <UpgradeProvider sheet={UpgradeModal}>
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/demo" element={<Demo />} />
      <Route path="/privacy" element={<Privacy />} />
      <Route path="/terms" element={<Terms />} />
      <Route path="/pricing" element={<LandingPricing />} />
      <Route element={<AuthLayout />}>
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
      </Route>
      <Route element={<RequireOnboarding />}>
        <Route path="/onboarding/resume" element={<ResumeStep />} />
        <Route path="/onboarding/application" element={<ProfileStep />} />
      </Route>
      {/* Outside the guards: saving the profile finishes onboarding, and either guard would bounce this step. It checks sign-in itself. */}
      <Route path="/setup/search" element={<SearchStep />} />
      <Route element={<RequireApp />}>
        <Route element={<V2Shell />}>
          <Route path="/dashboard" element={<V2Overview />} />
          <Route path="/job-search" element={<V2JobSearch />} />
          <Route path="/applications" element={<V2Applications />} />
          <Route path="/applications/:id/live" element={<V2Live />} />
          <Route path="/matches" element={<V2Matches />} />
          <Route path="/inbox" element={<V2Inbox />} />
          <Route path="/interviews" element={<Navigate to="/schedule" replace />} />
          <Route path="/schedule" element={<V2Schedule />} />
          <Route path="/autopilot" element={<V2Autopilot />} />
          <Route path="/answers" element={<V2Answers />} />
          <Route path="/analytics" element={<V2Analytics />} />
          <Route path="/feedback" element={<V2Feedback />} />
          <Route path="/feedback/new" element={<ToFeedbackPanel />} />
          <Route path="/feedback/:id" element={<ToFeedbackPanel />} />
          <Route path="/settings" element={<V2Settings.SettingsLayout />}>
            <Route path="application-profile" element={<V2Settings.ProfileSettings />} />
            <Route path="resumes" element={<V2Settings.ResumeSettings />} />
            <Route path="connections" element={<V2Settings.ConnectionSettings />} />
            <Route path="account" element={<V2Settings.AccountSettings />} />
            <Route path="billing" element={<V2Settings.BillingSettings />} />
          </Route>
        </Route>
      </Route>
      <Route path="*" element={<NotFound />} />
    </Routes>
    </UpgradeProvider>
  );
}
