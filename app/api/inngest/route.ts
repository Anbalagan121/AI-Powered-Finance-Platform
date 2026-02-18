import { serve } from "inngest/next";
import { inngest } from "@/lib/inngest/client";
import {
    userOnboarding,
    processTransaction,
    categorizeExpense,
    generateMonthlyReportFunction,
    budgetAlert,
    processRecurringTransactions,
    generateReceiptTransaction
} from "@/lib/inngest/functions";

export const { GET, POST, PUT } = serve({
    client: inngest,
    functions: [
        userOnboarding,
        processTransaction,
        categorizeExpense,
        generateMonthlyReportFunction,
        budgetAlert,
        processRecurringTransactions,
        generateReceiptTransaction
    ],
});
