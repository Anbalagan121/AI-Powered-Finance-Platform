"use server";

import { db, readDb, writeDb } from "@/lib/prisma";
import { auth, currentUser } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";
import { inngest } from "@/lib/inngest/client";
import { generateMonthlyReport } from "@/lib/ai";

// AI ACTION: Generate Insights
export async function generateInsights() {
    try {
        const user = await getAuthenticatedUser();
        if (!user) throw new Error("Unauthorized");

        const stats = await readDb.transaction.aggregate({
            where: { userId: user.id },
            _sum: { amount: true },
            _count: { id: true },
        });

        // Get recent transactions for context
        const recentTransactions = await readDb.transaction.findMany({
            where: { userId: user.id },
            take: 5,
            orderBy: { date: 'desc' }
        });

        // Prepare data for AI
        // We pass: Total Income, Expenses, and recent transactions.
        // The AI analyzes patterns (e.g., "High spending on food") and generates text.
        const data = {
            totalVolume: stats._sum.amount || 0,
            count: stats._count.id || 0,
            recent: recentTransactions.map(serializeTransaction)
        };

        // CALLING GOOGLE GEMINI AI
        // This is NOT rule-based. We send actual json data to the LLM
        // and ask it to "Provide financial advice".
        const insights = await generateMonthlyReport(data, "Provide financial advice and summary.");
        return { success: true, data: insights };
    } catch (error) {
        console.error("[ERROR] [AI INSIGHTS] Generation failed:", error);
        return { success: false, error: error.message };
    }
}

// ==========================================
// SERIALIZATION HELPERS
// ==========================================

const serializeTransaction = (obj) => {
    const serialized = { ...obj };
    if (obj.amount) {
        serialized.amount = obj.amount.toNumber(); // Convert Decimal to Number
    }
    if (obj.exchangeRate) {
        serialized.exchangeRate = obj.exchangeRate.toNumber(); // Multi-currency support
    }
    if (obj.originalAmount) {
        serialized.originalAmount = obj.originalAmount.toNumber(); // Multi-currency support
    }
    if (obj.date) {
        serialized.date = obj.date.toISOString();
    }
    // Ensure all Decimal fields are converted
    return serialized;
};

const serializeAccount = (obj) => {
    const serialized = { ...obj };
    if (obj.balance) {
        serialized.balance = obj.balance.toNumber();
    }
    if (obj.createdAt) {
        serialized.createdAt = obj.createdAt.toISOString();
    }
    if (obj.updatedAt) {
        serialized.updatedAt = obj.updatedAt.toISOString();
    }
    return serialized;
};

// ==========================================
// INTERNAL HELPERS (READ VS WRITE SEPARATION)
// ==========================================

// 1. READ-ONLY: Fast, lightweight, no external API calls if possible
async function getAuthenticatedUser() {
    const { userId } = await auth();
    if (!userId) {
        throw new Error("Unauthorized");
    }

    // Only query the DB. Do NOT create. Do NOT call Clerk API.
    const user = await readDb.user.findUnique({
        where: { clerkUserId: userId },
    });

    return user;
}

// 2. WRITE/MUTATION: Explicit user creation path
async function createUserIfNotExists() {
    const { userId } = await auth();
    if (!userId) throw new Error("Unauthorized");

    // Check availability first
    let user = await readDb.user.findUnique({
        where: { clerkUserId: userId },
    });

    if (user) return user;

    // If missing, NOW we do the heavy lifting (Write path)
    try {
        const clerkUser = await currentUser();
        if (!clerkUser) throw new Error("User not authenticated in Clerk");

        const email = clerkUser.emailAddresses?.[0]?.emailAddress;
        if (!email) throw new Error("Email not found");

        const name = `${clerkUser.firstName ?? ""} ${clerkUser.lastName ?? ""}`.trim();

        user = await writeDb.user.create({
            data: {
                clerkUserId: userId,
                email,
                name,
                imageUrl: clerkUser.imageUrl ?? "",
            },
        });

        // Background jobs only trigger on explicit creation
        await inngest.send({
            name: "user.created",
            data: { user },
        });

        return user;
    } catch (error) {
        // Handle race conditions or connection errors slightly better here
        if (error.code === 'P2002') { // Unique constraint violation (race condition)
            return readDb.user.findUnique({ where: { clerkUserId: userId } });
        }
        throw error;
    }
}

// ==========================================
// EXPORTED ACTIONS
// ==========================================

// READ ACTION: Dashboard Load
// strictly READ-ONLY. Never writes to DB.
export async function getUserDashboardData() {
    try {
        const user = await getAuthenticatedUser();

        // If user doesn't exist in DB yet, return empty state.
        // DO NOT CREATE. The UI sends them to "Add Account" which triggers creation.
        if (!user) {
            return {
                success: true,
                accounts: [],
                transactions: []
            };
        }

        // Parallel Fetch
        const [accounts, transactions, budget] = await Promise.all([
            readDb.account.findMany({
                where: { userId: user.id },
                orderBy: { createdAt: 'desc' }
            }),
            readDb.transaction.findMany({
                where: { userId: user.id },
                orderBy: { date: "asc" },
            }),
            readDb.budget.findUnique({
                where: { userId: user.id }
            })
        ]);

        return {
            success: true,
            accounts: accounts.map(serializeAccount),
            transactions: transactions.map(serializeTransaction),
            budget: budget ? { ...budget, amount: budget.amount.toNumber() } : null
        };
    } catch (error) {
        console.error("Dashboard Data Fetch Error:", error);

        // Return specific error if DB is down
        if (error.code === 'P1001' || error.message?.includes("Can't reach database server")) {
            return { success: false, error: "Database is unavailable. Maintenance in progress." };
        }

        return { success: false, error: "Failed to load dashboard data" };
    }
}

// READ ACTION: Get Accounts
export async function getAccounts() {
    try {
        const user = await getAuthenticatedUser();
        if (!user) return { success: true, data: [] };

        const accounts = await readDb.account.findMany({
            where: { userId: user.id },
            orderBy: { createdAt: 'desc' }
        });
        const serializedAccounts = accounts.map(serializeAccount);
        return { success: true, data: serializedAccounts };
    } catch (error) {
        return { success: false, error: error.message };
    }
}

// READ ACTION: Get Transactions
export async function getDashboardData() {
    try {
        const user = await getAuthenticatedUser();
        if (!user) return { success: true, data: [] };

        const transactions = await readDb.transaction.findMany({
            where: { userId: user.id },
            orderBy: { date: "asc" },
        });

        return {
            success: true,
            data: transactions.map(serializeTransaction),
        };
    } catch (error) {
        return { success: false, error: error.message };
    }
}

// WRITE ACTION: Create Account
// This is a mutation, so it IS allowed to create the user if missing.
export async function createAccount(data) {
    try {
        // Use the WRITE helper here
        const user = await createUserIfNotExists();

        const balanceFloat = parseFloat(data.balance);
        if (isNaN(balanceFloat)) {
            throw new Error("Invalid balance amount");
        }

        const existingAccounts = await readDb.account.findMany({
            where: { userId: user.id },
        });

        const shouldBeDefault = existingAccounts.length === 0 ? true : data.isDefault;

        if (shouldBeDefault) {
            await writeDb.account.updateMany({
                where: { userId: user.id, isDefault: true },
                data: { isDefault: false },
            });
        }

        const account = await writeDb.account.create({
            data: {
                ...data,
                balance: balanceFloat,
                userId: user.id,
                isDefault: shouldBeDefault,
            }
        });

        const serializedAccount = serializeAccount(account);
        revalidatePath("/dashboard");
        return { success: true, data: serializedAccount };
    } catch (error) {
        console.error("Create Account Error:", error);
        if (error.code === 'P1001' || error.message?.includes("Can't reach database server")) {
            return { success: false, error: "Database is unavailable. Please try again." };
        }
        return { success: false, error: error.message };
    }
}
