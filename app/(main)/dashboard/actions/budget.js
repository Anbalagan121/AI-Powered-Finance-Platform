"use server";

import { db } from "@/lib/prisma";
import { auth } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";

/* =========================
   GET CURRENT BUDGET
========================= */
export async function getCurrentBudget(accountId) {
  try {
    const { userId } = await auth();
    if (!userId) throw new Error("Unauthorized");

    // ✅ Correct Prisma usage
    const user = await db.user.findUnique({
      where: { clerkUserId: userId },
    });

    if (!user) throw new Error("User not found");

    // ✅ Get budget
    const budget = await db.budget.findFirst({
      where: {
        userId: user.id,
      },
    });

    // ✅ Date range for current month
    const currentDate = new Date();

    const startOfMonth = new Date(
      currentDate.getFullYear(),
      currentDate.getMonth(),
      1
    );

    const endOfMonth = new Date(
      currentDate.getFullYear(),
      currentDate.getMonth() + 1,
      0
    );

    // ✅ Aggregate expenses
    const expenses = await db.transaction.aggregate({
      where: {
        userId: user.id,
        type: "EXPENSE",
        accountId: accountId,
        date: {
          gte: startOfMonth,
          lte: endOfMonth,
        },
      },
      _sum: {
        amount: true,
      },
    });

    return {
      budget: budget
        ? { ...budget, amount: budget.amount.toNumber() }
        : null,
      currentExpenses: expenses._sum.amount
        ? expenses._sum.amount.toNumber()
        : 0,
    };
  } catch (error) {
    console.error("Error fetching budget:", error);
    throw error;
  }
}

/* =========================
   UPDATE BUDGET
========================= */
export async function updateBudget(amount) {
  try {
    const { userId } = await auth();
    if (!userId) throw new Error("Unauthorized");

    const user = await db.user.findUnique({
      where: { clerkUserId: userId },
    });

    if (!user) throw new Error("User not found");

    const budget = await db.budget.upsert({
      where: {
        userId: user.id,
      },
      update: {
        amount,
      },
      create: {
        userId: user.id,
        amount,
      },
    });

    // ✅ Revalidate dashboard page
    revalidatePath("/dashboard");

    return {
      success: true,
      data: {
        ...budget,
        amount: budget.amount.toNumber(),
      },
    };
  } catch (error) {
    console.error("Error updating budget:", error);
    return {
      success: false,
      error: error.message,
    };
  }
}

/* =========================
   CHECK BUDGET (MANUAL TRIGGER)
   Why? Allows users/demo to verify alert logic instantly 
   without waiting for the hourly cron job.
========================= */
export async function checkBudget(accountId) {
  // Re-use logging/alert logic or simply return the status so UI can show a toast
  // Ideally, we trigger the Inngest function or replicate logic.
  // For DEMO simplicity, we return the status directly.
  return await getCurrentBudget(accountId);
}
