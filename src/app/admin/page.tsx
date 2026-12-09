import type { Metadata } from "next";
import { isAdminSessionAuthenticated } from "@/lib/admin-session";
import { AdminLoginForm } from "@/components/AdminLoginForm";
import { AdminConsole } from "@/components/AdminConsole";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "后台管理中心",
  description: "Maki Cat の小破站独立全栈后端管理控制台",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AdminPage() {
  const authenticated = await isAdminSessionAuthenticated();

  if (!authenticated) {
    return <AdminLoginForm />;
  }

  return <AdminConsole />;
}
