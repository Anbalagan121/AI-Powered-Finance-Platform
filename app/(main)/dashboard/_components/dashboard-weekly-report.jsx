"use client";

import { useMemo } from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils/currency";
import { format, getISOWeek, parseISO, startOfISOWeek } from "date-fns";

export default function DashboardWeeklyReport({ transactions = [] }) {
    const weeklyData = useMemo(() => {
        if (transactions.length === 0) return [];

        const weeksMap = {};

        transactions.forEach((t) => {
            const date = new Date(t.date);
            const weekNum = getISOWeek(date);
            const year = format(date, "yyyy");
            const key = `${year}-W${weekNum}`;

            if (!weeksMap[key]) {
                weeksMap[key] = {
                    name: `Week ${weekNum}`,
                    income: 0,
                    expense: 0,
                    date: date, // Keep a date object for sorting
                };
            }

            if (t.type === "INCOME") {
                weeksMap[key].income += t.amount;
            } else if (t.type === "EXPENSE") {
                weeksMap[key].expense += t.amount;
            }
        });

        // Sort by date and take the last 8 weeks for a concise report
        return Object.values(weeksMap)
            .sort((a, b) => a.date - b.date)
            .slice(-8); // Show only last 8 weeks
    }, [transactions]);

    if (transactions.length === 0) {
        return null;
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle className="text-lg font-normal mb-4">Weekly Report (Last 8 Weeks)</CardTitle>
            </CardHeader>
            <CardContent>
                <div className="h-[300px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={weeklyData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} />
                            <XAxis
                                dataKey="name"
                                fontSize={12}
                                tickLine={false}
                                axisLine={false}
                            />
                            <YAxis
                                fontSize={12}
                                tickLine={false}
                                axisLine={false}
                                tickFormatter={(value) => formatCurrency(value)}
                                width={80}
                            />
                            <Tooltip
                                formatter={(value) => [formatCurrency(value), undefined]}
                                contentStyle={{ backgroundColor: 'hsl(var(--popover))', borderColor: 'hsl(var(--border))', borderRadius: 'var(--radius)' }}
                                itemStyle={{ color: 'hsl(var(--popover-foreground))' }}
                            />
                            <Legend />
                            <Bar
                                dataKey="income"
                                name="Income"
                                fill="#22c55e"
                                radius={[4, 4, 0, 0]}
                            />
                            <Bar
                                dataKey="expense"
                                name="Expense"
                                fill="#ef4444"
                                radius={[4, 4, 0, 0]}
                            />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </CardContent>
        </Card>
    );
}
