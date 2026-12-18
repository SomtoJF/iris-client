import { Outlet, useLocation, useNavigate } from "react-router";
import { Page, Tabs } from "@/components/redesign/ui";
import { useFetchCurrentUser } from "@/hooks/user";

const tabs = [
  { value: "application-profile", label: "Profile" },
  { value: "resumes", label: "Resumes" },
  { value: "account", label: "Account" },
];

export default function SettingsLayout() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { user } = useFetchCurrentUser();
  const tab = pathname.split("/")[2] ?? "application-profile";
  const items = user?.isAdmin ? [...tabs, { value: "admin", label: "Admin" }] : tabs;

  return (
    <Page title="Settings" className="mx-auto w-full max-w-[1040px] pb-24">
      <Tabs value={tab} onChange={(value) => navigate(`/settings/${value}`)} tabs={items} />
      <Outlet />
    </Page>
  );
}
