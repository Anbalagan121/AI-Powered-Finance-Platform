import { Suspense } from "react";
import dynamic from "next/dynamic";
import { notFound } from "next/navigation";
import { getAccountWithTransactions } from "@/lib/actions/accounts";
import { BarLoader } from "react-spinners";
import TransactionTable from "../_components/transaction-table";

// ✅ Dynamic import for chart (client-only)
const AccountChart = dynamic(
  () => import("../_components/account-chart"),
  { ssr: false }
);

export default async function AccountsPage({ params }) {
  const { id } = params;

  if (!id) notFound();

  const accountData = await getAccountWithTransactions(id);

  if (!accountData) notFound();

  return (
    <div className="space-y-8 px-5">
      {/* ================= ACCOUNT HEADER ================= */}
      <div>
        <h1 className="text-5xl font-bold gradient-title capitalize">
          {accountData.name}
        </h1>

        <p className="text-muted-foreground capitalize">
          {accountData.type} Account
        </p>

        <div className="text-xl font-bold">
          ₹{accountData.balance.toFixed(2)}
        </div>
      </div>

      {/* ================= CHART SECTION ================= */}
      <Suspense className="rounded-xl border bg-background p-5">
        <h2 className="mb-4 text-xl font-semibold">
          Transaction Overview
        </h2>

        <AccountChart transactions={accountData.transactions} />
      </Suspense>

      {/* ================= TABLE SECTION ================= */}
      <Suspense
        fallback={<BarLoader className="mt-4" width="100%" color="#9333ea" />}
      >
        <TransactionTable transactions={accountData.transactions} />
      </Suspense>
    </div>
  );
}
