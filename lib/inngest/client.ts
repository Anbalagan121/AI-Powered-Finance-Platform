import { Inngest } from "inngest";
import { db } from "@/lib/prisma";

export const inngest = new Inngest({
    id: "my-finance-app",
    retryFunction: async (attempt: number) => ({
        delay: Math.pow(2, attempt) * 1000,
        maxRetries: 2,
    })
});
