import { DashboardLayout } from "@/components/layout/dashboard-layout";

export default function TrainerLayout({ children }: { children: React.ReactNode }) {
  return <DashboardLayout>{children}</DashboardLayout>;
}
