import { seedTransactions, seedWithRetry } from "@actions/seed";
import { auth } from "@clerk/nextjs/server";

export async function GET() {
    try {
        const { userId } = await auth();
        if (!userId) {
            return Response.json(
                { success: false, error: "Unauthorized - Please log in first" },
                { status: 401 }
            );
        }
        const result = await seedWithRetry(userId);
        return Response.json(result);
    } catch (error) {
        console.error("Failed to seed after retries:", error);
        return Response.json(
            { success: false, error: error.message },
            { status: 500 }
        );
    }
}

