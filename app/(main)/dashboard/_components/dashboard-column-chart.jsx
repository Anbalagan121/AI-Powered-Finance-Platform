"use client";

import { useState, useMemo } from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { endOfDay, format, startOfDay, subDays, getISOWeek, startOfISOWeek, endOfISOWeek, subWeeks } from "date-fns";
import { formatCurrency } from "@/lib/utils/currency";

export default function DashboardColumnChart({ transactions = [] }) {
    const [timeRange, setTimeRange] = useState("month");

    const filterData = useMemo(() => {
        if (transactions.length === 0) return [];

        const now = new Date();
        let chartData = [];

        if (timeRange === "day") {
            const endDate = endOfDay(now);
            const startDate = subDays(endDate, 30); // Last 30 days

            const daysMap = {};

            // Initialize last 30 days
            for (let i = 0; i <= 30; i++) {
                const date = subDays(endDate, i);
                const dateStr = format(date, "dd MMM");
                daysMap[dateStr] = { date: dateStr, income: 0, expense: 0 };
            }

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
            chartData = Object.values(daysMap).reverse();

        } else if (timeRange === "week") {
            const endDate = endOfISOWeek(now);
            const startDate = subWeeks(endDate, 12); // Last 12 weeks

            const weeksMap = {};

            transactions.forEach((t) => {
                const date = new Date(t.date);
                if (date >= startDate && date <= endDate) {
                    const weekNum = getISOWeek(date);
                    const year = format(date, "yyyy");
                    const key = `W${weekNum}`; // Simplified key for internal map
                    const label = `Week ${weekNum}`;

                    if (!weeksMap[key]) {
                        weeksMap[key] = { date: label, income: 0, expense: 0, sortDate: date };
                    }

                    if (t.type === "INCOME") {
                        weeksMap[key].income += t.amount;
                    } else if (t.type === "EXPENSE") {
                        weeksMap[key].expense += t.amount;
                    }
                }
            });
            // Sort by date
            chartData = Object.values(weeksMap).sort((a, b) => a.sortDate - b.sortDate);

        } else if (timeRange === "month") {
            const yearMap = {};

            // Initialize months of current year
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

        } else if (timeRange === "year") {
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
            chartData = Object.values(yearMap).sort((a, b) => a.date - b.date);
        }

        return chartData;
    }, [transactions, timeRange]);

    if (transactions.length === 0) {
        return null;
    }

    return (
        <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-7">
                <CardTitle className="text-base font-normal">Income vs Expense Trend</CardTitle>
                <Select defaultValue={timeRange} onValueChange={setTimeRange}>
                    <SelectTrigger className="w-[140px]">
                        <SelectValue placeholder="Select period" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="day">Day</SelectItem>
                        <SelectItem value="week">Week</SelectItem>
                        <SelectItem value="month">Month</SelectItem>
                        <SelectItem value="year">Year</SelectItem>
                    </SelectContent>
                </Select>
            </CardHeader>
            <CardContent>
                {filterData.length === 0 ? (
                    <div className="flex h-[300px] items-center justify-center text-muted-foreground">
                        No data available for this period
                    </div>
                ) : (
                    <div className="h-[300px] w-full">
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
                )}
            </CardContent>
        </Card>
    );
}
