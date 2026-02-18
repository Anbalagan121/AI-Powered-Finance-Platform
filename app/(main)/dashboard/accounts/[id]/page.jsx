import { getAccountWithTransactions } from "../../actions/accounts";
import TransactionTable from "@/components/TransactionTable";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { formatCurrency } from "@/lib/utils/currency";

export default async function AccountPage({ params }) {
    // Await params as required in Next.js 15+ (and 14 in some configs)
    const { id } = await params;

    // Fetch data using the corrected action
    const accountData = await getAccountWithTransactions(id);

    if (!accountData) {
        notFound();
    }

    const { transactions, ...account } = accountData;

    return (
        <div className="space-y-8 p-5">
            <div className="flex gap-4 items-end justify-between">
                <div>
                    <h1 className="text-5xl sm:text-6xl font-bold tracking-tight gradient-title capitalize">
                        {account.name}
                    </h1>
                    <p className="text-muted-foreground">
                        {account.type.toLowerCase()} Account
                    </p>
                </div>

                <div className="text-right pb-2">
                    <div className="text-xl sm:text-2xl font-bold">
                        {formatCurrency(parseFloat(account.balance))}
                    </div>
                    <p className="text-sm text-muted-foreground">
                        {transactions.length} Transactions
                    </p>
                </div>
            </div>

            <Suspense fallback={<div>Loading transactions...</div>}>
                <TransactionTable transactions={transactions} />
            </Suspense>
        </div>
    );
}
