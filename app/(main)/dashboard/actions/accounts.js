"use server";

import { db } from "@/lib/prisma";
import { auth } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";

const serializeTransaction = (obj) => {
    const serialized = { ...obj };
    if (obj.amount) {
        serialized.amount = obj.amount.toNumber();
    }
    if (obj.balance) {
        serialized.balance = obj.balance.toNumber();
    }
    // Handle new Decimal fields for transactions
    if (obj.exchangeRate) {
        serialized.exchangeRate = obj.exchangeRate.toNumber();
    }
    if (obj.originalAmount) {
        serialized.originalAmount = obj.originalAmount.toNumber();
    }
    return serialized;
};
export async function updateDefaultAccount(accountId) {
    try {
        const { userId } = await auth();
        if (!userId) throw new Error("Unauthorized");
        const user = await db.user.findUnique({
            where: { clerkUserId: userId },
        });
        if (!user) {
            throw new Error("User not found");
        }
        await db.account.updateMany({
            where: { userId: user.id, isDefault: true },
            data: { isDefault: false },
        });
        const account = await db.account.update({
            where: {
                id: accountId,
            },
            data: { isDefault: true },
        });
        revalidatePath("/dashboard");
        return { success: true, data: serializeTransaction(account) };
    } catch (error) {
        return { success: false, error: error.message };
    }
}
export async function getAccountWithTransactions(accountId) {
    const { userId } = await auth();
    if (!userId) throw new Error("Unauthorized");
    const user = await db.user.findUnique({
        where: { clerkUserId: userId },
    });
    if (!user) {
        throw new Error("User not found");
    }
    if (!accountId) return null;

    const account = await db.account.findFirst({
        where: { id: accountId, userId: user.id },
        include: {
            transactions: {
                orderBy: { date: "desc" },
            },
            _count: {
                select: { transactions: true },
            },
        },
    });
    if (!account) return null;
    return {
        ...serializeTransaction(account),
        transactions: account.transactions.map(serializeTransaction),
    };
}

// ... existing code ...
export async function deleteTransactions(transactionIds) {
    "use server";
    try {
        const { userId } = await auth();
        if (!userId) throw new Error("Unauthorized");

        const user = await db.user.findUnique({
            where: { clerkUserId: userId },
        });

        if (!user) {
            throw new Error("User not found");
        }

        // Delete transactions that belong to the user's accounts
        const result = await db.transaction.deleteMany({
            where: {
                id: { in: transactionIds },
                account: {
                    userId: user.id,
                },
            },
        });

        revalidatePath("/dashboard/accounts/[id]");
        return { success: true, count: result.count };
    } catch (error) {
        console.error("Delete transactions error:", error);
        return { success: false, error: error.message };
    }
}

export async function getUserAccounts() {
    const { userId } = await auth();
    if (!userId) throw new Error("Unauthorized");
    const user = await db.user.findUnique({
        where: { clerkUserId: userId },
    });
    if (!user) {
        throw new Error("User not found");
    }

    const accounts = await db.account.findMany({
        where: { userId: user.id },
        orderBy: { name: "asc" },
    });

    return accounts.map(serializeTransaction);
}