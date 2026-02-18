"use client";

import { useState } from "react";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatCurrency } from "@/lib/utils/currency";
import { isSameDay, isSameWeek, isSameMonth, isSameYear } from "date-fns";

const COLORS = [
    "#22c55e", // Income - Green
    "#ef4444", // Expense - Red
];

export default function DashboardOverview({ transactions = [] }) {
    const [selectedPeriod, setSelectedPeriod] = useState("month");

    const filteredTransactions = transactions.filter((t) => {
        const date = new Date(t.date);
        const now = new Date();

        switch (selectedPeriod) {
            case "day":
                return isSameDay(date, now);
            case "week":
                return isSameWeek(date, now);
            case "month":
                return isSameMonth(date, now);
            case "year":
                return isSameYear(date, now);
            default:
                return true;
        }
    });

    const { totalIncome, totalExpense } = filteredTransactions.reduce(
        (acc, curr) => {
            if (curr.type === "INCOME") {
                acc.totalIncome += curr.amount;
            } else if (curr.type === "EXPENSE") {
                acc.totalExpense += curr.amount;
            }
            return acc;
        },
        { totalIncome: 0, totalExpense: 0 }
    );

    const data = [
        { name: "Income", value: totalIncome },
        { name: "Expense", value: totalExpense },
    ];

    if (transactions.length === 0) return null;

    return (
        <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-7">
                <CardTitle className="text-base font-normal">Financial Overview</CardTitle>
                <Select defaultValue={selectedPeriod} onValueChange={setSelectedPeriod}>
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
                {filteredTransactions.length === 0 ? (
                    <div className="flex h-[300px] items-center justify-center text-muted-foreground">
                        No data available for this period
                    </div>
                ) : (
                    <div className="h-[300px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={data}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={60}
                                    outerRadius={80}
                                    fill="#8884d8"
                                    paddingAngle={5}
                                    dataKey="value"
                                >
                                    {data.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                    ))}
                                </Pie>
                                <Tooltip
                                    formatter={(value) => formatCurrency(value)}
                                    contentStyle={{ backgroundColor: 'hsl(var(--popover))', borderColor: 'hsl(var(--border))', borderRadius: 'var(--radius)' }}
                                    itemStyle={{ color: 'hsl(var(--popover-foreground))' }}
                                />
                                <Legend />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
