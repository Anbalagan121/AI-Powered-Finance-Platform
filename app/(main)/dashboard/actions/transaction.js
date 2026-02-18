"use server";

import { auth } from "@clerk/nextjs";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/prisma";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { aj } from "@/lib/arcjet";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// Convert Prisma Decimal → Number
const serializeAmount = (obj) => ({
  ...obj,
  amount: obj.amount.toNumber(),
});

//////////////////////////////
// CREATE TRANSACTION
//////////////////////////////
export async function createTransaction(data, req) {
  try {
    const { userId } = auth();
    if (!userId) throw new Error("Unauthorized");

    // Arcjet Protection
    const decision = await aj.protect(req, { userId });
    if (decision.isDenied()) {
      throw new Error("Too many requests. Try again later.");
    }

    const user = await db.user.findUnique({
      where: { clerkUserId: userId },
    });

    if (!user) throw new Error("User Not Found");

    const account = await db.account.findFirst({
      where: {
        id: data.accountId,
        userId: user.id,
      },
    });

    if (!account) throw new Error("Account Not Found");

    const balanceChange =
      data.type === "EXPENSE" ? -data.amount : data.amount;

    const newBalance =
      account.balance.toNumber() + balanceChange;

    const newTransaction = await db.$transaction(async (tx) => {
      const transaction = await tx.transaction.create({
        data: {
          ...data,
          userId: user.id,
          nextRecurringDate:
            data.isRecurring && data.recurringInterval
              ? calculateNextRecurringDate(
                  new Date(),
                  data.recurringInterval
                )
              : null,
        },
      });

      await tx.account.update({
        where: { id: data.accountId },
        data: { balance: newBalance },
      });

      return transaction;
    });

    revalidatePath("/dashboard");
    revalidatePath(`/account/${data.accountId}`);

    return serializeAmount(newTransaction);

  } catch (error) {
    console.error(error);
    throw new Error(error.message);
  }
}

//////////////////////////////
// RECURRING DATE
//////////////////////////////
function calculateNextRecurringDate(startDate, interval) {
  const date = new Date(startDate);

  switch (interval) {
    case "DAILY":
      date.setDate(date.getDate() + 1);
      break;
    case "WEEKLY":
      date.setDate(date.getDate() + 7);
      break;
    case "MONTHLY":
      date.setMonth(date.getMonth() + 1);
      break;
    case "YEARLY":
      date.setFullYear(date.getFullYear() + 1);
      break;
  }

  return date;
}

//////////////////////////////
// RECEIPT SCANNER
//////////////////////////////
export async function scanReceipt(file) {
  try {
    const model = genAI.getGenerativeModel({
      model: "gemini-1.5-flash",
    });

    const arrayBuffer = await file.arrayBuffer();
    const base64String =
      Buffer.from(arrayBuffer).toString("base64");

    const prompt = `
Extract receipt details in JSON:
{
 "amount": number,
 "date": "ISO string",
 "description": "string",
 "merchantName": "string",
 "category": "string"
}
Return empty {} if not a receipt.
`;

    const result = await model.generateContent([
      prompt,
      {
        inlineData: {
          data: base64String,
          mimeType: file.type,
        },
      },
    ]);

    const text = result.response.text();

    const cleaned = text
      .replace(/```json|```/g, "")
      .trim();

    const data = JSON.parse(cleaned);

    return {
      amount: parseFloat(data.amount),
      date: new Date(data.date),
      description: data.description,
      category: data.category,
      merchantName: data.merchantName,
    };

  } catch (error) {
    console.error("Scan error:", error);
    throw new Error("Receipt scan failed");
  }
}

//////////////////////////////
// GET TRANSACTION
//////////////////////////////
export async function getTransaction(id) {
  const { userId } = auth();
  if (!userId) throw new Error("Unauthorized");

  const user = await db.user.findUnique({
    where: { clerkUserId: userId },
  });

  if (!user) throw new Error("User not found");

  const transaction = await db.transaction.findFirst({
    where: {
      id,
      userId: user.id,
    },
  });

  if (!transaction) throw new Error("Transaction not found");

  return serializeAmount(transaction);
}

//////////////////////////////
// UPDATE TRANSACTION
//////////////////////////////
export async function updateTransaction(id, data) {
  try {
    const { userId } = auth();
    if (!userId) throw new Error("Unauthorized");

    const user = await db.user.findUnique({
      where: { clerkUserId: userId },
    });

    if (!user) throw new Error("User not found");

    const originalTransaction =
      await db.transaction.findUnique({
        where: { id },
        include: { account: true },
      });

    if (!originalTransaction)
      throw new Error("Transaction not found");

    // Balance calculations
    const oldBalanceChange =
      originalTransaction.type === "EXPENSE"
        ? -originalTransaction.amount.toNumber()
        : originalTransaction.amount.toNumber();

    const newBalanceChange =
      data.type === "EXPENSE"
        ? -data.amount
        : data.amount;

    const netBalanceChange =
      newBalanceChange - oldBalanceChange;

    const updatedTransaction =
      await db.$transaction(async (tx) => {
        const updated = await tx.transaction.update({
          where: { id },
          data: {
            ...data,
            nextRecurringDate:
              data.isRecurring && data.recurringInterval
                ? calculateNextRecurringDate(
                    data.date || new Date(),
                    data.recurringInterval
                  )
                : null,
          },
        });

        await tx.account.update({
          where: { id: data.accountId },
          data: {
            balance: {
              increment: netBalanceChange,
            },
          },
        });

        return updated;
      });

    revalidatePath("/dashboard");
    revalidatePath(`/account/${data.accountId}`);

    return {
      success: true,
      data: serializeAmount(updatedTransaction),
    };

  } catch (error) {
    throw new Error(error.message);
  }
}
