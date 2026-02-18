"use server";

import { inngest } from "@/lib/inngest/client";
import { db } from "@/lib/prisma";
import { auth } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";
import { scanReceipt } from "@/lib/ai";

/**
 * Creates a new transaction in the database.
 * 
 * Why?
 * 1. Validates user is logged in.
 * 2. Uses a DATABASE TRANSACTION to ensure data integrity 
 *    (money is deducted from account AND transaction is recorded together).
 * 3. Triggers background jobs (AI categorization) asynchronously for speed.
 */
export async function createTransaction(data: {
    amount: number;
    description: string;
    date: Date;
    category: string;
    type: "INCOME" | "EXPENSE";
    accountId: string;
    isRecurring?: boolean;
    recurringInterval?: "DAILY" | "WEEKLY" | "MONTHLY" | "YEARLY";
    currency?: string;
    exchangeRate?: number;
    originalAmount?: number;
}) {
    const { userId } = await auth();
    if (!userId) {
        throw new Error("Unauthorized");
    }

    try {
        // Get user from database
        const user = await db.user.findUnique({
            where: { clerkUserId: userId },
        });

        if (!user) {
            throw new Error("User not found");
        }

        const transaction = await db.$transaction(async (tx: any) => {
            const newTx = await tx.transaction.create({
                data: {
                    ...data,
                    userId: user.id,
                    nextRecurringDate: data.isRecurring && data.date ? data.date : null,
                }
            });

            // LOG FOR DEMO: Verify Data Saved to DB
            console.log("[DB INSERT] Transaction Saved:", newTx);

            const balanceChange = data.type === "EXPENSE" ? -data.amount : data.amount;
            await tx.account.update({
                where: { id: data.accountId },
                data: { balance: { increment: balanceChange } }
            });

            return newTx;
        });

        // Trigger Async Background Jobs (AI Categorization if needed, Budget Alerts)
        try {
            await inngest.send({
                name: "transaction.added",
                data: {
                    transactionId: transaction.id,
                    transaction: transaction,
                    userId: user.id,
                },
            });
        } catch (inngestError) {
            // Non-blocking error. Transaction is already saved.
            // We verify the transaction but log that the background job failed to start.
            console.error("[ERROR] [INNGEST] Failed to trigger background jobs:", inngestError);
        }

        revalidatePath("/dashboard");

        const serializedTransaction = {
            ...transaction,
            amount: transaction.amount.toNumber(),
            // Handle optional Decimal fields
            exchangeRate: transaction.exchangeRate ? transaction.exchangeRate.toNumber() : undefined,
            originalAmount: transaction.originalAmount ? transaction.originalAmount.toNumber() : undefined,
        };

        return {
            success: true,
            data: serializedTransaction
        };
    } catch (error) {
        console.error("Transaction creation failed:", error); // Log error
        // Don't expose internal DB errors, but return failure
        return { success: false, error: "Failed to create transaction" };
    }
}


export async function scanReceiptAction(formData: FormData) {
    const { userId } = await auth();
    if (!userId) throw new Error("Unauthorized");

    const file = formData.get("file") as File;
    if (!file) throw new Error("No file uploaded");

    // Optional: Allow passing accountId if the UI supports it
    const accountId = formData.get("accountId") as string | null;

    try {
        // Find DB User first
        const user = await db.user.findUnique({
            where: { clerkUserId: userId },
        });

        if (!user) throw new Error("User not found in database");

        // Scan Receipt
        const receiptData = await scanReceipt(file);

        // LOG FOR DEMO
        console.log(`[RECEIPT ACTION] Scanned Data:`, receiptData);

        // 1. Resolve Account (Use passed ID or Default)
        let targetAccountId = accountId;
        if (!targetAccountId) {
            const defaultAccount = await db.account.findFirst({
                where: { userId: user.id, isDefault: true }
            });
            targetAccountId = defaultAccount?.id;

            if (!targetAccountId) {
                const anyAccount = await db.account.findFirst({
                    where: { userId: user.id }
                });
                targetAccountId = anyAccount?.id;
            }
        }

        if (!targetAccountId) {
            throw new Error("No account found to create transaction");
        }

        // 2. Create Transaction Synchronously
        const transaction = await db.$transaction(async (tx: any) => {
            const amount = receiptData.amount ? parseFloat(receiptData.amount.toString()) : 0;
            const type = "EXPENSE"; // Receipts are usually expenses

            const newTx = await tx.transaction.create({
                data: {
                    amount: amount,
                    description: receiptData.description || "Receipt Transaction",
                    date: receiptData.date ? new Date(receiptData.date) : new Date(),
                    category: receiptData.category || "Uncategorized",
                    type,
                    userId: user.id,
                    accountId: targetAccountId!,
                    status: "COMPLETED"
                }
            });

            // Update Balance
            const balanceChange = -amount;
            await tx.account.update({
                where: { id: targetAccountId! },
                data: { balance: { increment: balanceChange } }
            });

            return newTx;
        });

        // 3. Serialize and Return
        revalidatePath("/dashboard");

        console.log(`[RECEIPT ACTION] Transaction Created: ${transaction.id}`);

        return {
            success: true,
            data: receiptData, // Return scanned data for UI if needed
            transaction: {
                ...transaction,
                amount: transaction.amount.toNumber()
            }
        };
    } catch (error) {
        console.error("[ERROR] [RECEIPT SCAN] Failed to process receipt:", error);
        return { success: false, error: "Failed to scan receipt" };
    }
}
