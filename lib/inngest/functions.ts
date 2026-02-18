import { inngest } from "./client";
import { db } from "@/lib/prisma";
import { categorizeTransaction, generateMonthlyReport } from "@/lib/ai";
import { sendEmail } from "@/lib/email";

// 1. User Onboarding
export const userOnboarding = inngest.createFunction(
    { id: "user-onboarding" },
    { event: "user.created" },
    async ({ event, step }) => {
        const { user } = event.data;

        // Create default account
        await step.run("create-default-account", async () => {
            const existingAccount = await db.account.findFirst({
                where: { userId: user.id },
            });

            if (!existingAccount) {
                await db.account.create({
                    data: {
                        name: "Default Account",
                        type: "CURRENT",
                        userId: user.id,
                        isDefault: true,
                        balance: 0,
                    },
                });
            }
        });

        // Create default budget
        await step.run("create-initial-budget", async () => {
            const existingBudget = await db.budget.findFirst({
                where: { userId: user.id }
            });
            if (!existingBudget) {
                await db.budget.create({
                    data: {
                        amount: 1000, // Default budget
                        userId: user.id
                    }
                })
            }
        });

        return { message: "User onboarding completed", userId: user.id };
    }
);

// 2. Transaction Processing
export const processTransaction = inngest.createFunction(
    { id: "process-transaction" },
    { event: "transaction.added" },
    async ({ event, step }) => {
        const { transaction, userId } = event.data;

        // Step: Trigger AI Categorization if needed
        // transaction is already created and passed in event.data
        if (transaction.type === "EXPENSE" && (transaction.category === "Uncategorized" || !transaction.category)) {
            await step.sendEvent("trigger-categorization", {
                name: "ai.categorize.expense",
                data: { transactionId: transaction.id }
            });
        }

        // We could also trigger budget check here immediately if we wanted real-time alerts
        // but the cron handles it hourly.

        return { success: true, transactionId: transaction.id };
    }
);

// 3. AI Expense Categorization
export const categorizeExpense = inngest.createFunction(
    { id: "categorize-expense", throttle: { limit: 10, period: "1m" } },
    { event: "ai.categorize.expense" },
    async ({ event, step }) => {
        const { transactionId } = event.data;

        const transaction = await step.run("get-transaction", async () => {
            return await db.transaction.findUnique({
                where: { id: transactionId }
            });
        });

        if (!transaction) throw new Error("Transaction not found");

        const category = await step.run("ai-categorize", async () => {
            return await categorizeTransaction(transaction.description || "Expense");
        });

        await step.run("update-transaction-category", async () => {
            await db.transaction.update({
                where: { id: transactionId },
                data: { category }
            });
        });

        return { success: true, category };
    }
);

// 4. Monthly Report Generation
export const generateMonthlyReportFunction = inngest.createFunction(
    { id: "generate-monthly-report" },
    [{ cron: "0 0 1 * *" }, { event: "report.monthly.generate" }], // Run on 1st of month AND allow manual trigger
    async ({ event, step }) => {
        // If triggered by cron, we generate for ALL users. If event, single user.
        const users = await step.run("fetch-users", async () => {
            if (event.name === "report.monthly.generate") {
                return [{ id: event.data.userId }];
            }
            return await db.user.findMany({ select: { id: true, email: true } });
        });

        for (const user of users) {
            const stats = await step.run(`fetch-monthly-stats-${user.id}`, async () => {
                const now = new Date();
                const startOfMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
                const endOfMonth = new Date(now.getFullYear(), now.getMonth(), 0);

                const transactions = await db.transaction.findMany({
                    where: {
                        userId: user.id,
                        date: {
                            gte: startOfMonth,
                            lte: endOfMonth
                        }
                    }
                });

                const income = transactions.filter((t: any) => t.type === "INCOME").reduce((acc: number, t: any) => acc + t.amount.toNumber(), 0);
                const expense = transactions.filter((t: any) => t.type === "EXPENSE").reduce((acc: number, t: any) => acc + t.amount.toNumber(), 0);

                return { income, expense, count: transactions.length, userId: user.id };
            });

            if (stats.count === 0) continue;

            const report = await step.run(`generate-ai-summary-${user.id}`, async () => {
                return await generateMonthlyReport(stats, "Generate a concise summary for last month's finances.");
            });

            // Log/Send Report (Sending email could be added here)
            await step.run(`log-report-${user.id}`, async () => {
                console.log(`Monthly Report for ${user.id}:`, report);
            });
        }

        return { success: true, processed: users.length };
    }
);

// 5. Budget Monitoring Alert (Cron Job)
export const budgetAlert = inngest.createFunction(
    { id: "budget-alert" },
    { cron: "0 * * * *" }, // Runs every 1 hour
    async ({ step }) => {
        const { budgets, expenses } = await step.run("fetch-budgets-and-spending", async () => {
            const now = new Date();
            const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

            const budgets = await db.budget.findMany({
                include: {
                    user: {
                        select: { email: true, name: true }
                    }
                }
            });

            const expenseStats = await db.transaction.groupBy({
                by: ['userId'],
                where: {
                    type: 'EXPENSE',
                    date: { gte: startOfMonth }
                },
                _sum: {
                    amount: true
                }
            });

            return {
                budgets,
                expenses: expenseStats
            };
        });

        for (const budget of budgets) {
            await step.run(`check-and-alert-${budget.id}`, async () => {
                const userExpense = expenses.find((e: any) => e.userId === budget.userId);
                const totalSpent = userExpense?._sum.amount ? Number(userExpense._sum.amount) : 0;
                const budgetAmount = Number(budget.amount);

                if (budgetAmount <= 0) return;

                const percentage = (totalSpent / budgetAmount) * 100;

                if (percentage >= 80) {
                    // Check spam prevention (24 hours) from DB
                    const freshBudget = await db.budget.findUnique({
                        where: { id: budget.id },
                        select: { lastAlertSent: true }
                    });

                    if (freshBudget?.lastAlertSent) {
                        const lastAlert = new Date(freshBudget.lastAlertSent);
                        const now = new Date();
                        const diffHours = (now.getTime() - lastAlert.getTime()) / (1000 * 60 * 60);
                        if (diffHours < 24) return;
                    }

                    const alertType = percentage >= 100 ? 'CRITICAL' : 'WARNING';

                    // LOG FOR DEMO
                    console.log(`[BUDGET ALERT] Triggered for ${budget.user.email}, Type: ${alertType}`);

                    await sendEmail({
                        to: budget.user.email,
                        subject: `Budget Alert: ${alertType} - ${percentage.toFixed(1)}% Used`,
                        html: `
                            <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden; background-color: #ffffff;">
                                <!-- Header -->
                                <div style="background-color: ${percentage >= 100 ? '#ef4444' : '#f59e0b'}; padding: 24px; text-align: center;">
                                    <h1 style="color: #ffffff; margin: 0; font-size: 24px; font-weight: bold;">
                                        Budget Alert: ${alertType}
                                    </h1>
                                    <p style="color: rgba(255, 255, 255, 0.9); margin: 8px 0 0 0; font-size: 16px;">
                                        You've reached ${percentage.toFixed(1)}% of your monthly budget
                                    </p>
                                </div>

                                <!-- Body -->
                                <div style="padding: 32px 24px;">
                                    <p style="font-size: 16px; color: #374151; margin-top: 0;">
                                        Hello <strong>${budget.user.name || 'User'}</strong>,
                                    </p>
                                    <p style="font-size: 16px; color: #4b5563; line-height: 1.5;">
                                        ${percentage >= 100
                                ? "You have reached or exceeded your monthly budget limit. Please review your recent expenses to get back on track."
                                : "You are approaching your budget limit. Keep an eye on your spending for the rest of the month."}
                                    </p>

                                    <!-- Stats Card -->
                                    <div style="background-color: #f3f4f6; border-radius: 8px; padding: 20px; margin: 24px 0;">
                                        <table style="width: 100%; border-collapse: collapse;">
                                            <tr>
                                                <td style="padding: 8px 0; color: #6b7280; font-size: 14px;">Budget Limit</td>
                                                <td style="padding: 8px 0; text-align: right; font-weight: bold; color: #111827;">₹${budgetAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                                            </tr>
                                            <tr>
                                                <td style="padding: 8px 0; color: #6b7280; font-size: 14px;">Total Spent</td>
                                                <td style="padding: 8px 0; text-align: right; font-weight: bold; color: ${percentage >= 100 ? '#ef4444' : '#f59e0b'};">₹${totalSpent.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                                            </tr>
                                            <tr>
                                                <td style="padding: 8px 0; color: #6b7280; font-size: 14px;">Percentage Used</td>
                                                <td style="padding: 8px 0; text-align: right; font-weight: bold; color: ${percentage >= 100 ? '#ef4444' : '#f59e0b'};">${percentage.toFixed(1)}%</td>
                                            </tr>
                                            <tr style="border-top: 1px solid #d1d5db;">
                                                <td style="padding: 12px 0 4px 0; color: #374151; font-weight: 600;">Remaining</td>
                                                <td style="padding: 12px 0 4px 0; text-align: right; font-weight: bold; color: #10b981;">₹${Math.max(0, budgetAmount - totalSpent).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                                            </tr>
                                        </table>
                                    </div>
                                    
                                    <p style="font-size: 14px; color: #6b7280; text-align: center; margin-bottom: 0;">
                                        This is an automated alert from your <strong>AI Finance Platform</strong>.
                                    </p>
                                </div>
                                
                                <!-- Footer -->
                                <div style="background-color: #f9fafb; padding: 16px; text-align: center; border-top: 1px solid #e2e8f0;">
                                    <p style="color: #9ca3af; font-size: 12px; margin: 0;">
                                        &copy; ${new Date().getFullYear()} BudgetTracker. All rights reserved.
                                    </p>
                                </div>
                            </div>
                        `
                    });

                    await db.budget.update({
                        where: { id: budget.id },
                        data: { lastAlertSent: new Date() }
                    });
                }
            });
        }
        return { success: true, checked: budgets.length };
    }
);

// 6. Recurring Transactions Cron
export const processRecurringTransactions = inngest.createFunction(
    { id: "process-recurring-transactions" },
    { cron: "0 0 * * *" }, // Daily at midnight
    async ({ step }) => {
        const result = await step.run("process-recurring", async () => {
            const today = new Date();
            today.setHours(0, 0, 0, 0);

            const dueTransactions = await db.transaction.findMany({
                where: {
                    isRecurring: true,
                    status: "COMPLETED", // Only template/active ones
                    OR: [
                        { nextRecurringDate: { lte: today } },
                        { nextRecurringDate: null } // Should not happen for active recurring, but safety
                    ]
                }
            });

            const processed = [];

            for (const tx of dueTransactions) {
                if (!tx.nextRecurringDate) continue;

                // Create new transaction
                const newTx = await db.transaction.create({
                    data: {
                        amount: tx.amount,
                        description: tx.description,
                        date: new Date(), // Today
                        category: tx.category,
                        type: tx.type,
                        userId: tx.userId,
                        accountId: tx.accountId,
                        isRecurring: false, // New instance is NOT recurring itself
                        status: "COMPLETED"
                    }
                });

                // Update balance
                const balanceChange = tx.type === "EXPENSE" ? -Number(tx.amount) : Number(tx.amount);
                await db.account.update({
                    where: { id: tx.accountId },
                    data: { balance: { increment: balanceChange } }
                });

                // Calculate next date
                const nextDate = new Date(tx.nextRecurringDate);
                switch (tx.recurringInterval) {
                    case "DAILY": nextDate.setDate(nextDate.getDate() + 1); break;
                    case "WEEKLY": nextDate.setDate(nextDate.getDate() + 7); break;
                    case "MONTHLY": nextDate.setMonth(nextDate.getMonth() + 1); break;
                    case "YEARLY": nextDate.setFullYear(nextDate.getFullYear() + 1); break;
                }

                // Update original transaction's next date
                await db.transaction.update({
                    where: { id: tx.id },
                    data: {
                        nextRecurringDate: nextDate,
                        lastProcessed: new Date()
                    }
                });

                processed.push(newTx.id);
            }

            return processed;
        });

        return { success: true, processedCount: result.length };
    }
);

// 7. Generate Transaction from Receipt (NEW)
export const generateReceiptTransaction = inngest.createFunction(
    { id: "generate-receipt-transaction" },
    { event: "receipt.scanned" },
    async ({ event, step }) => {
        const { receiptData, userId, accountId } = event.data;

        // 1. Fetch Account (or Default)
        // We need a valid accountId to save the transaction
        const targetAccountId = await step.run("fetch-account", async () => {
            if (accountId) return accountId;

            const defaultAccount = await db.account.findFirst({
                where: { userId, isDefault: true }
            });

            if (defaultAccount) return defaultAccount.id;

            // Fallback: any account
            const anyAccount = await db.account.findFirst({
                where: { userId }
            });

            return anyAccount?.id;
        });

        if (!targetAccountId) throw new Error("No account found for user");

        // 2. Create Transaction
        const transaction = await step.run("create-transaction", async () => {
            return await db.$transaction(async (tx: any) => {
                const amount = receiptData.amount ? parseFloat(receiptData.amount.toString()) : 0;
                const type = "EXPENSE"; // Receipts are usually expenses

                // Create Transaction
                const newTx = await tx.transaction.create({
                    data: {
                        amount: amount,
                        description: receiptData.description || "Receipt Transaction",
                        date: new Date(receiptData.date || new Date()),
                        category: receiptData.category || "Uncategorized",
                        type,
                        userId,
                        accountId: targetAccountId,
                        status: "COMPLETED"
                    }
                });

                // Update Balance
                const balanceChange = -amount;
                await tx.account.update({
                    where: { id: targetAccountId },
                    data: { balance: { increment: balanceChange } }
                });

                return newTx;
            });
        });

        // 3. Log
        await step.run("log-receipt-creation", async () => {
            console.log(`[RECEIPT PROCESSED] User: ${userId} | TxId: ${transaction.id}`);
        });

        // 4. Send Email Notification (Optional/Nice to have)
        // The user didn't explicitly ask for this, but it confirms the flow
        // I'll skip to avoid noise, as they only asked for email on alerts

        return { success: true, transactionId: transaction.id };
    }
);
