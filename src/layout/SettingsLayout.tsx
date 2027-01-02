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
    <Page title="Settings" className={`mx-auto w-full pb-24 ${tab === "application-profile" ? "max-w-[1100px]" : "max-w-[1040px]"}`}>
      <Tabs value={tab} onChange={(value) => navigate(`/settings/${value}`)} tabs={items} />
      <Outlet />
    </Page>
  );
}
