import { getUserAccounts } from "@/app/(main)/dashboard/actions/accounts";
import { TransactionForm } from "../_components/transactionForm";
import { defaultCategories } from "@/lib/utils";

export const defaultCategoriesData = [
  { id: "housing", name: "Housing", type: "EXPENSE" },
  { id: "transportation", name: "Transportation", type: "EXPENSE" },
  { id: "food", name: "Food", type: "EXPENSE" },
  { id: "utilities", name: "Utilities", type: "EXPENSE" },
  { id: "healthcare", name: "Healthcare", type: "EXPENSE" },
  { id: "entertainment", name: "Entertainment", type: "EXPENSE" },
  { id: "shopping", name: "Shopping", type: "EXPENSE" },
  { id: "salary", name: "Salary", type: "INCOME" },
  { id: "freelance", name: "Freelance", type: "INCOME" },
  { id: "investments", name: "Investments", type: "INCOME" },
  { id: "other-income", name: "Other Income", type: "INCOME" },
  { id: "other-expense", name: "Other Expense", type: "EXPENSE" },
];

export default async function CreateTransactionPage() {
  const accounts = await getUserAccounts();

  return (
    <div className="max-w-screen-xl mx-auto px-5">
      <div className="flex justify-center items-center mb-8">
        <h1 className="text-5xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent pb-2">
          Add Transaction
        </h1>
      </div>

      <TransactionForm
        accounts={accounts}
        categories={defaultCategoriesData}
      />
    </div>
  );
}
