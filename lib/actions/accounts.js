"use server";

import { readDb, writeDb } from "@/lib/prisma";
import { auth } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";

/* ---------------- SERIALIZER ---------------- */
const serializeTransaction = (obj) => ({
  ...obj,
  amount: obj.amount ? obj.amount.toNumber() : obj.amount,
  balance: obj.balance ? obj.balance.toNumber() : obj.balance,
});

/* ---------------- GET ACCOUNT + TRANSACTIONS ---------------- */
export async function getAccountWithTransactions(accountId) {
  try {
    const { userId } = await auth();
    if (!userId) throw new Error("Unauthorized");

    const user = await readDb.user.findUnique({
      where: { clerkUserId: userId },
    });
    if (!user) throw new Error("User not found");

    const account = await readDb.account.findUnique({
      where: { id: accountId },
      include: {
        transactions: {
          orderBy: { date: "desc" },
        },
        _count: {
          select: { transactions: true },
        },
      },
    });

    if (!account || account.userId !== user.id) return null;

    return {
      ...serializeTransaction(account),
      transactions: account.transactions.map(serializeTransaction),
    };
  } catch (error) {
    if (error.code === 'P1001' || error.message.includes("Can't reach database server")) {
      console.error("Database Connection Error:", error.message);
      return null;
    }
    console.error("Error fetching account:", error);
    return null;
  }
}

/* ---------------- DELETE TRANSACTIONS ---------------- */
export async function deleteTransactions({
  accountId,
  transactionIds,
}) {
  const { userId } = await auth();
  if (!userId) return { success: false, error: "Unauthorized" };

  try {
    if (!transactionIds.length) {
      return { success: false, error: "No transactions selected" };
    }

    const user = await readDb.user.findUnique({
      where: { clerkUserId: userId },
    });
    if (!user) throw new Error("User not found");

    const account = await readDb.account.findUnique({
      where: { id: accountId },
    });
    if (!account || account.userId !== user.id) {
      throw new Error("Invalid account access");
    }

    const transactions = await readDb.transaction.findMany({
      where: {
        id: { in: transactionIds },
        accountId,
      },
    });

    let balanceChange = 0;
    for (const t of transactions) {
      const amount = t.amount?.toNumber() ?? 0;
      balanceChange += t.type === "INCOME" ? -amount : amount;
    }

    await writeDb.$transaction([
      writeDb.transaction.deleteMany({
        where: {
          id: { in: transactionIds },
          accountId,
        },
      }),
      writeDb.account.update({
        where: { id: accountId },
        data: {
          balance: {
            increment: balanceChange,
          },
        },
      }),
    ]);

    revalidatePath("/dashboard");
    revalidatePath(`/accounts/${accountId}`);

    return { success: true, count: transactionIds.length };
  } catch (error) {
    return { success: false, error: error.message };
  }
}
