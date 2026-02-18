import { Suspense } from "react";
import CreateAccountDrawer from "@/components/CreateAccountDrawer";
import AccountCard from "@/components/AccountCard";
import { Card, CardContent } from "@/components/ui/card";
import { Plus } from "lucide-react";
import { getUserDashboardData } from "@/app/(main)/dashboard/actions/dashboard";

export default async function AccountsPage() {
    const data = await getUserDashboardData();
    const { accounts } = data;
    const safeAccounts = accounts || [];

    return (
        <div className="container mx-auto py-10 px-4 space-y-8">
            <div className="flex items-center justify-between">
                <h1 className="text-3xl font-bold tracking-tight">Your Accounts</h1>
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {safeAccounts.map((account) => (
                    <AccountCard key={account.id} account={account} />
                ))}

                <CreateAccountDrawer>
                    <Card className="cursor-pointer border-dashed hover:shadow-md transition-shadow h-full flex items-center justify-center min-h-[180px]">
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
