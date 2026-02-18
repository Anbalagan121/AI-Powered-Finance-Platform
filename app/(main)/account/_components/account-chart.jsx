"use client";

import { useState, useMemo } from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { endOfDay, format, startOfDay, subDays } from "date-fns";
import { formatCurrency } from "@/lib/utils/currency";

export default function AccountChart({ transactions = [] }) {
    const [timeRange, setTimeRange] = useState("90_days");

    const filterData = useMemo(() => {
        if (transactions.length === 0) return [];

        const now = new Date();
        let chartData = [];

        if (timeRange === "90_days") {
            const endDate = endOfDay(now);
            const startDate = subDays(endDate, 90);

            const daysMap = {};

            // 1. Initialize all days in range with 0
            for (let i = 0; i <= 90; i++) {
                const date = subDays(endDate, i);
                const dateStr = format(date, "dd MMM");
                daysMap[dateStr] = { date: dateStr, income: 0, expense: 0 };
            }

            // 2. Populate with transaction data
            transactions.forEach((t) => {
                const date = new Date(t.date);
                if (date >= startDate && date <= endDate) {
                    const dateStr = format(date, "dd MMM");
                    if (daysMap[dateStr]) {
                        if (t.type === "INCOME") {
                            daysMap[dateStr].income += t.amount;
                        } else if (t.type === "EXPENSE") {
                            daysMap[dateStr].expense += t.amount;
                        }
                    }
                }
            });

            // 3. Convert map to array and reverse (oldest to newest)
            chartData = Object.values(daysMap).reverse();

        } else if (timeRange === "1_year") { // Changed from "month" to "1_year"
            const yearMap = {};

            // Initialize months
            for (let i = 0; i < 12; i++) {
                const date = new Date(now.getFullYear(), i, 1);
                const monthStr = format(date, "MMM");
                yearMap[monthStr] = { date: monthStr, income: 0, expense: 0 };
            }

            transactions.forEach((t) => {
                const date = new Date(t.date);
                if (date.getFullYear() === now.getFullYear()) {
                    const monthStr = format(date, "MMM");
                    if (yearMap[monthStr]) {
                        if (t.type === "INCOME") {
                            yearMap[monthStr].income += t.amount;
                        } else if (t.type === "EXPENSE") {
                            yearMap[monthStr].expense += t.amount;
                        }
                    }
                }
            });
            chartData = Object.values(yearMap);

        } else if (timeRange === "all_years") { // Changed from "year" to "all_years"
            const yearMap = {};
            transactions.forEach((t) => {
                const date = new Date(t.date);
                const yearStr = format(date, "yyyy");
                if (!yearMap[yearStr]) {
                    yearMap[yearStr] = { date: yearStr, income: 0, expense: 0 };
                }
                if (t.type === "INCOME") {
                    yearMap[yearStr].income += t.amount;
                } else if (t.type === "EXPENSE") {
                    yearMap[yearStr].expense += t.amount;
                }
            });
            // Sort years
            chartData = Object.values(yearMap).sort((a, b) => a.date - b.date);
        }

        return chartData;
    }, [transactions, timeRange]);

    const totals = useMemo(() => {
        let totalIncome = 0;
        let totalExpense = 0;
        filterData.forEach(item => {
            totalIncome += item.income;
            totalExpense += item.expense;
        });
        return { income: totalIncome, expense: totalExpense };
    }, [filterData]);

    if (transactions.length === 0) {
        return (
            <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-base font-normal">Transaction Overview</CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                    <div className="flex h-[300px] items-center justify-center text-muted-foreground">
                        No transactions available for this period
                    </div>
                </CardContent>
            </Card>
        );
    }

    return (
        <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-7">
                <CardTitle className="text-base font-normal">Transaction Overview</CardTitle>
                <Select defaultValue={timeRange} onValueChange={setTimeRange}>
                    <SelectTrigger className="w-[140px]">
                        <SelectValue placeholder="Select period" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="90_days">Day</SelectItem>
                        <SelectItem value="1_year">Month</SelectItem>
                        <SelectItem value="all_years">Year</SelectItem>
                    </SelectContent>
                </Select>
            </CardHeader>
            <CardContent className="pb-4">
                <div className="flex justify-around mb-6 text-sm">
                    <div className="text-center">
                        <p className="text-muted-foreground">Total Income</p>
                        <p className="text-lg font-bold text-green-500">{formatCurrency(totals.income)}</p>
                    </div>
                    <div className="text-center">
                        <p className="text-muted-foreground">Total Expense</p>
                        <p className="text-lg font-bold text-red-500">{formatCurrency(totals.expense)}</p>
                    </div>
                </div>
                <div className="h-[500px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={filterData} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} />
                            <XAxis
                                dataKey="date"
                                fontSize={12}
                                tickLine={false}
                                axisLine={false}
                            />
                            <YAxis
                                fontSize={12}
                                tickLine={false}
                                axisLine={false}
                                tickFormatter={(value) => formatCurrency(value)}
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
