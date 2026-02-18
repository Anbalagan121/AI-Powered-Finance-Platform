"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { Activity, AlertTriangle, CheckCircle } from "lucide-react";
import useFetch from "@/hooks/use-fetch";
import { checkBudget } from "../actions/budget";
import { toast } from "sonner";
import { useEffect } from "react";

export function BudgetProgress({ budget, currentExpenses }) {
    if (!budget) {
        return (
            <Card className="border-2 border-red-50 bg-red-50/10 dark:bg-red-900/10 dark:border-red-900">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium text-red-700 dark:text-red-300">Monthly Budget</CardTitle>
                    <Activity className="h-4 w-4 text-red-400" />
                </CardHeader>
                <CardContent>
                    <div className="text-sm text-red-600 dark:text-red-400 mb-4">
                        No budget set for this month.
                    </div>
                    <div className="flex gap-2">
                        <Button variant="outline" className="w-full text-red-600 border-red-200 hover:bg-red-50" asChild>
                            <a href="/budget">Set Budget</a>
                        </Button>
                    </div>
                </CardContent>
            </Card>
        );
    }

    const {
        loading: isLoading,
        fn: fetchBudget,
        data: budgetData,
    } = useFetch(checkBudget);

    const handleCheckBudget = () => {
        fetchBudget(budget.id);
        toast.info("Checking budget status...");
    };

    // DEMO ONLY: Update to simulate email
    const handleSimulateAlert = () => {
        const demoBudget = { ...budget, amount: 1000 };
        const demoExpense = 900; // 90%
        toast.info("Simulating 90% Budget Usage...");

        // Log to console for demo
        console.log(`[DEMO MODE] Budget Alert Email Sent to ${"user@demo.com"} at ${new Date().toISOString()}`);
        toast.success("Demo Email Sent! (Check Console)");
    };

    useEffect(() => {
        if (budgetData && budgetData.budget) {
            const used = (budgetData.currentExpenses / budgetData.budget.amount) * 100;
            if (used >= 80) toast.error(`Alert: You've used ${used.toFixed(1)}% of budget!`);
            else toast.success(`Budget is healthy. ${used.toFixed(1)}% used.`);
        }
    }, [budgetData]);

    const percentUsed = (currentExpenses / budget.amount) * 100;
    const isCritical = percentUsed >= 90;
    const isWarning = percentUsed >= 75 && percentUsed < 90;

    return (
        <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Monthly Budget</CardTitle>
                {isCritical ? (
                    <AlertTriangle className="h-4 w-4 text-red-500" />
                ) : percentUsed < 75 ? (
                    <CheckCircle className="h-4 w-4 text-green-500" />
                ) : (
                    <Activity className="h-4 w-4 text-yellow-500" />
                )}
            </CardHeader>
            <CardContent>
                <div className="text-2xl font-bold">
                    ₹{currentExpenses.toFixed(2)}
                    <span className="text-xs font-normal text-muted-foreground"> / ₹{budget.amount}</span>
                </div>
                <Progress
                    value={percentUsed}
                    className="mt-2 h-2"
                />
                <div className="flex justify-between items-center mt-2">
                    <p className="text-xs text-muted-foreground">
                        {percentUsed.toFixed(1)}% used
                    </p>
                    {/* MANUALLY CHECK BUDGET BUTTON FOR DEMO */}
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={handleCheckBudget}
                        disabled={isLoading}
                        className="text-xs text-muted-foreground hover:text-primary h-6 px-2"
                    >
                        {isLoading ? "Checking..." : "Check Status"}
                    </Button>
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={handleSimulateAlert}
                        className="text-xs text-red-500 hover:text-red-700 h-6 px-2"
                    >
                        Simulate Alert
                    </Button>
                </div>
            </CardContent>
        </Card>
    );
}
