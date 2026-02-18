"use server";

import { db } from "@/lib/prisma";
import { auth } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";

/**
 * Marks an alert as read
 */
export async function markAlertAsRead(alertId) {
    try {
        const { userId } = await auth();
        if (!userId) throw new Error("Unauthorized");

        await db.alert.update({
            where: { id: alertId },
            data: { isRead: true },
        });

        revalidatePath("/dashboard");
    } catch (error) {
        console.error("Error marking alert read:", error);
    }
}

/**
 * Checks for budget violations and creates alerts if necessary.
 * Returns the latest unread alert if one exists or was just created.
 */
export async function checkBudgetAlerts() {
    try {
        const { userId } = await auth();
        if (!userId) return null;

        const user = await db.user.findUnique({
            where: { clerkUserId: userId },
            include: {
                budgets: true,
            }
        });

        if (!user || user.budgets.length === 0) return null;

        const budget = user.budgets[0]; // Assuming single budget for now
        const budgetAmount = budget.amount.toNumber();

        // Calculate spending for this month
        const now = new Date();
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);

        const expenses = await db.transaction.aggregate({
            where: {
                userId: user.id,
                type: "EXPENSE", // Ensure this matches Enum
                date: {
                    gte: startOfMonth,
                    lte: endOfMonth
                }
            },
            _sum: {
                amount: true
            }
        });

        const totalSpending = expenses._sum.amount ? expenses._sum.amount.toNumber() : 0;
        const percentage = (totalSpending / budgetAmount) * 100;

        let alertType = null;
        let message = "";

        if (percentage >= 100) {
            alertType = "CRITICAL";
            message = `You've reached 100% of your monthly budget (₹${budgetAmount})`;
        } else if (percentage >= 80) {
            alertType = "WARNING";
            message = `You've used 80% of your monthly budget (₹${budgetAmount})`;
        }

        if (!alertType) return null; // No alert needed

        // Check if we already have an alert of this type for this month
        const existingAlert = await db.alert.findFirst({
            where: {
                userId: user.id,
                type: alertType,
                createdAt: {
                    gte: startOfMonth,
                    lte: endOfMonth
                }
            }
        });

        if (existingAlert) {
            // If exists and unread, return it
            if (!existingAlert.isRead) return {
                ...existingAlert,
                spending: existingAlert.spending.toNumber(),
                budgetLimit: existingAlert.budgetLimit.toNumber()
            };
            // If exists and read, do nothing (don't spam)
            return null;
        }

        // Create new alert
        const newAlert = await db.alert.create({
            data: {
                userId: user.id,
                type: alertType,
                message: message,
                spending: totalSpending,
                budgetLimit: budgetAmount,
                isRead: false
            }
        });

        return {
            ...newAlert,
            spending: newAlert.spending.toNumber(),
            budgetLimit: newAlert.budgetLimit.toNumber()
        };

    } catch (error) {
        console.error("Error creating budget alert:", error);
        return null;
    }
}

/**
 * Fetch the latest unread alert
 */
export async function getLatestUnreadAlert() {
    try {
        const { userId } = await auth();
        if (!userId) return null;

        const user = await db.user.findUnique({
            where: { clerkUserId: userId }
        });

        if (!user) return null;

        const alert = await db.alert.findFirst({
            where: {
                userId: user.id,
                isRead: false
            },
            orderBy: {
                createdAt: 'desc'
            }
        });

        return alert ? {
            ...alert,
            spending: alert.spending.toNumber(),
            budgetLimit: alert.budgetLimit.toNumber()
        } : null;
    } catch (error) {
        console.error("Error fetching alerts:", error);
        return null;
    }
}
