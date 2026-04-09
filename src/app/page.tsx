import { HomeShell } from "@/components/home-shell";
import { getAdminDashboard } from "@/lib/admin";

export default function Home() {
  return <HomeShell initialAdmin={getAdminDashboard()} />;
}
