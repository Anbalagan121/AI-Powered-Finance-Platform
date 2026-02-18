import { Suspense } from "react";
import DashboardOverview from "@/app/(main)/dashboard/_components/dashboard-overview";
import DashboardColumnChart from "@/app/(main)/dashboard/_components/dashboard-column-chart";
import { getUserDashboardData } from "@/app/(main)/dashboard/actions/dashboard";

export default async function AnalyticsPage() {
    const data = await getUserDashboardData();
    const { transactions } = data;
    const safeTransactions = transactions || [];

    return (
        <div className="container mx-auto py-10 px-4 space-y-8">
            <h1 className="text-3xl font-bold tracking-tight">Advanced Analytics</h1>
            <div className="grid gap-4 md:grid-cols-2">
                <Suspense fallback={<div>Loading...</div>}>
                    <DashboardOverview transactions={safeTransactions} />
                </Suspense>
                <Suspense fallback={<div>Loading...</div>}>
                    <DashboardColumnChart transactions={safeTransactions} />
                </Suspense>
            </div>
        </div>
    );
}
