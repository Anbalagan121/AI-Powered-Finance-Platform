import { getUserDashboardData } from "@/app/(main)/dashboard/actions/dashboard";
import { BudgetProgress } from "@/app/(main)/dashboard/_components/budget-progress";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { UpdateBudgetForm } from "./_components/update-budget-form";

// We'll create a simple client form for updating budget inline

export default async function BudgetPage() {
    const data = await getUserDashboardData();
    const { transactions, budget } = data;
    const safeTransactions = transactions || [];

    // Calculate Monthly Expenses
    const currentDate = new Date();
    const currentMonthExpenses = safeTransactions.reduce((acc, t) => {
        const tDate = new Date(t.date);
        if (
            t.type === "EXPENSE" &&
            tDate.getMonth() === currentDate.getMonth() &&
            tDate.getFullYear() === currentDate.getFullYear()
        ) {
            return acc + t.amount;
        }
        return acc;
    }, 0);

    return (
        <div className="container mx-auto py-10 px-4 max-w-4xl space-y-8">
            <h1 className="text-3xl font-bold tracking-tight">Budget Planning</h1>

            <div className="grid gap-6 md:grid-cols-2">
                {/* Status Card */}
                <div>
                    <h2 className="text-xl font-semibold mb-4">Current Status</h2>
                    <BudgetProgress budget={budget} currentExpenses={currentMonthExpenses} />
                </div>

                {/* Settings Card */}
                <Card>
                    <CardHeader>
                        <CardTitle>Budget Settings</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <UpdateBudgetForm currentAmount={budget?.amount} />
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
