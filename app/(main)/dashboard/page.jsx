import CreateAccountDrawer from "@/components/CreateAccountDrawer";
import AccountCard from "@/components/AccountCard";
import { Card, CardContent } from "@/components/ui/card";
import { Plus } from "lucide-react";
import { getUserDashboardData } from "./actions/dashboard";
import { FeatureCards } from "./_components/feature-cards";
import DashboardOverview from "./_components/dashboard-overview";
import DashboardWeeklyReport from "./_components/dashboard-weekly-report";
import DashboardColumnChart from "./_components/dashboard-column-chart";
import { DashboardAIInsights } from "./_components/ai-insights";
import { Suspense } from "react";

import { currentUser } from "@clerk/nextjs/server";
import { checkBudgetAlerts } from "./actions/alert";
import EmailPreviewModal from "@/components/email-preview-modal";

/**
 * Main Dashboard Page
 * 
 * 1. Fetches data serverside (getUserDashboardData)
 * 2. Handles error states (Maintenance Mode)
 * 3. Renders Feature Cards (Quick Actions)
 * 4. Renders Charts (Overview, Weekly Report)
 * 5. Lists Accounts
 * 6. Checks for Budget Alerts
 */
export default async function DashboardPage() {
    const [data, alert, clerkUser] = await Promise.all([
        getUserDashboardData(),
        checkBudgetAlerts(),
        currentUser()
    ]);

    const { accounts, transactions, budget, success, error } = data;

    const userForModal = {
        name: clerkUser ? `${clerkUser.firstName} ${clerkUser.lastName}` : "User",
        email: clerkUser ? clerkUser.emailAddresses[0].emailAddress : ""
    };

    // Default to empty arrays if data is missing or error occured
    const safeAccounts = accounts || [];
    const safeTransactions = transactions || [];

    if (!success) {
        return (
            <div className="px-5 space-y-8">
                <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4">
                    <div className="flex">
                        <div className="flex-shrink-0">
                            <svg className="h-5 w-5 text-yellow-400" viewBox="0 0 20 20" fill="currentColor">
                                <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                            </svg>
                        </div>
                        <div className="ml-3">
                            <h3 className="text-sm leading-5 font-medium text-yellow-800">
                                System Maintenance
                            </h3>
                            <div className="mt-2 text-sm leading-5 text-yellow-700">
                                <p>{error || "Our database is currently undergoing scheduled maintenance. Some features may be unavailable."}</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="px-5 space-y-8 pb-10">
            {/* Budget Alert Modal */}
            <EmailPreviewModal alert={alert} user={userForModal} />

            {/* Feature Navigation Cards */}
            <FeatureCards />

            {/* Dashboard Overview Charts */}
            <div className="space-y-4">
                <div className="space-y-4">
                    <div className="grid gap-4 md:grid-cols-2">
                        <Suspense fallback={<div>Loading overview...</div>}>
                            <DashboardOverview transactions={safeTransactions} />
                        </Suspense>
                        <Suspense fallback={<div>Loading report...</div>}>
                            <DashboardWeeklyReport transactions={safeTransactions} />
                        </Suspense>
                    </div>
                    {/* AI Insights - Added for Originality */}
                    <DashboardAIInsights />
                    <Suspense fallback={<div>Loading charts...</div>}>
                        <DashboardColumnChart transactions={safeTransactions} />
                    </Suspense>
                </div>
            </div>

            {/* Account Grid */}
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {safeAccounts.map((account) => (
                    <AccountCard key={account.id} account={account} />
                ))}
                <CreateAccountDrawer>
                    <Card className="cursor-pointer border-dashed hover:shadow-md transition-shadow">
                        <CardContent className="flex flex-col items-center justify-center py-10">
                            <Plus className="h-10 w-10 mb-2 text-muted-foreground" />
                            <p className="text-sm font-medium">Add New Account</p>
                        </CardContent>
                    </Card>
                </CreateAccountDrawer>
            </div>
        </div>
    );
}
