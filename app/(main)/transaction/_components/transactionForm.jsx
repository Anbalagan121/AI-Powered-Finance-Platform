"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod"; // Keep zod
import { CalendarIcon, Loader2, Globe } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
    Form,
    FormControl,
    FormDescription,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from "@/components/ui/form";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { createTransaction } from "@/app/(main)/dashboard/actions/transactions"; // Correct import path
import { ReceiptScanner } from "./ReceiptScanner"; // Correct import
import { toast } from "sonner";
import useFetch from "@/hooks/use-fetch";
import { useRouter } from "next/navigation";
import { getExchangeRates } from "@/lib/currency"; // Import currency fetcher

// Supported Currencies (Simplified List)
const currencies = [
    { code: "INR", symbol: "₹" },
    { code: "USD", symbol: "$" },
    { code: "EUR", symbol: "€" },
    { code: "GBP", symbol: "£" },
];

const formSchema = z.object({
    type: z.enum(["INCOME", "EXPENSE"]),
    amount: z.coerce.number().positive("Amount must be positive"),
    currency: z.string().default("INR"), // Added Currency
    description: z.string().min(1, "Description is required"),
    date: z.date(),
    accountId: z.string().min(1, "Account is required"),
    category: z.string().min(1, "Category is required"),
    isRecurring: z.boolean().default(false),
    recurringInterval: z.enum(["DAILY", "WEEKLY", "MONTHLY", "YEARLY"]).optional(),
}).refine((data) => {
    if (data.isRecurring && !data.recurringInterval) {
        return false;
    }
    return true;
}, {
    message: "Recurring interval is required for recurring transactions",
    path: ["recurringInterval"],
});

export function TransactionForm({ accounts, categories }) {
    const router = useRouter();
    const [exchangeRate, setExchangeRate] = useState(1);
    const [baseAmount, setBaseAmount] = useState(0);

    const form = useForm({
        resolver: zodResolver(formSchema),
        defaultValues: {
            type: "EXPENSE",
            amount: "",
            currency: "INR",
            description: "",
            date: new Date(),
            accountId: accounts.find((acc) => acc.isDefault)?.id || "",
            category: "",
            isRecurring: false,
        },
    });

    const {
        loading: transactionLoading,
        fn: transactionFn,
        data: transactionResult,
    } = useFetch(createTransaction);

    const amount = form.watch("amount");
    const currency = form.watch("currency");
    const type = form.watch("type");
    const isRecurring = form.watch("isRecurring");

    const filteredCategories = categories.filter((cat) => cat.type === type);

    // Fetch Rates when currency changes
    useEffect(() => {
        const fetchRate = async () => {
            if (currency === "INR") {
                setExchangeRate(1);
                return;
            }
            try {
                const result = await getExchangeRates(currency);
                if (result.success && result.rates["INR"]) {
                    setExchangeRate(result.rates["INR"]);
                }
            } catch (error) {
                console.error("Failed to fetch rate");
            }
        };
        fetchRate();
    }, [currency]);

    // Calculate Base Amount preview
    useEffect(() => {
        if (amount && exchangeRate) {
            setBaseAmount(Number(amount) * exchangeRate);
        }
    }, [amount, exchangeRate]);

    const onSubmit = async (data) => {
        const formData = {
            ...data,
            amount: Number(data.amount) * exchangeRate, // Convert to Base (INR) for storage as main amount
            originalAmount: Number(data.amount), // Store original
            exchangeRate: exchangeRate, // Store rate
            currency: data.currency
        };
        await transactionFn(formData);
    };

    useEffect(() => {
        if (transactionResult?.success && !transactionLoading) {
            toast.success("Transaction created successfully");
            form.reset();
            router.push("/dashboard");
        }
    }, [transactionResult, transactionLoading, form, router]);

    const accountId = form.watch("accountId");

    const handleScanComplete = (data) => {
        // If the backend already created the transaction, just redirect
        if (data.transaction) {
            toast.success("Receipt processed and transaction created!");
            router.push("/dashboard");
            return;
        }

        // Fallback: Populate form if no transaction created (e.g. legacy mode or future change)
        if (data.amount) form.setValue("amount", data.amount);
        if (data.date) form.setValue("date", new Date(data.date));
        if (data.description) form.setValue("description", data.description);
        if (data.category) {
            form.setValue("category", data.category);
        }
    };

    return (
        <div className="max-w-3xl mx-auto p-8 bg-white dark:bg-gray-900 rounded-2xl shadow-xl border border-gray-100 dark:border-gray-800">
            {/* Header Section */}
            <div className="text-center mb-8">
                <h2 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                    Add New Transaction
                </h2>
                <p className="text-muted-foreground mt-2">
                    Record your income or expenses to track your budget.
                </p>
            </div>

            <ReceiptScanner onScanComplete={handleScanComplete} accountId={accountId} />

            <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8 mt-6">

                    {/* Transaction Type Tabs */}
                    <FormField
                        control={form.control}
                        name="type"
                        render={({ field }) => (
                            <FormItem>
                                <FormControl>
                                    <div className="flex p-1 bg-gray-100 dark:bg-gray-800 rounded-lg">
                                        <button
                                            type="button"
                                            className={cn(
                                                "flex-1 py-2.5 text-sm font-medium rounded-md transition-all duration-200",
                                                field.value === "EXPENSE"
                                                    ? "bg-white dark:bg-gray-700 text-red-600 shadow-sm"
                                                    : "text-gray-500 hover:text-gray-700 dark:text-gray-400"
                                            )}
                                            onClick={() => field.onChange("EXPENSE")}
                                        >
                                            Expense
                                        </button>
                                        <button
                                            type="button"
                                            className={cn(
                                                "flex-1 py-2.5 text-sm font-medium rounded-md transition-all duration-200",
                                                field.value === "INCOME"
                                                    ? "bg-white dark:bg-gray-700 text-emerald-600 shadow-sm"
                                                    : "text-gray-500 hover:text-gray-700 dark:text-gray-400"
                                            )}
                                            onClick={() => field.onChange("INCOME")}
                                        >
                                            Income
                                        </button>
                                    </div>
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />

                    {/* Amount & Currency & Account */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        {/* Amount */}
                        <FormField
                            control={form.control}
                            name="amount"
                            render={({ field }) => (
                                <FormItem className="col-span-1 md:col-span-2">
                                    <FormLabel>Amount</FormLabel>
                                    <div className="flex gap-2">
                                        <FormControl>
                                            <div className="relative flex-1">
                                                <Input
                                                    type="number"
                                                    step="0.01"
                                                    placeholder="0.00"
                                                    className="pl-4 text-lg"
                                                    {...field}
                                                />
                                            </div>
                                        </FormControl>
                                        <FormField
                                            control={form.control}
                                            name="currency"
                                            render={({ field }) => (
                                                <FormItem className="w-28">
                                                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                                                        <FormControl>
                                                            <SelectTrigger>
                                                                <SelectValue placeholder="INR" />
                                                            </SelectTrigger>
                                                        </FormControl>
                                                        <SelectContent>
                                                            {currencies.map(c => (
                                                                <SelectItem key={c.code} value={c.code}>{c.code}</SelectItem>
                                                            ))}
                                                        </SelectContent>
                                                    </Select>
                                                </FormItem>
                                            )}
                                        />
                                    </div>
                                    <FormMessage />
                                    {/* Currency Conversion Preview */}
                                    {currency !== "INR" && amount > 0 && (
                                        <div className="mt-2 text-xs text-muted-foreground flex items-center gap-1">
                                            <Globe className="h-3 w-3" />
                                            <span>≈ ₹{baseAmount.toFixed(2)} (Exchange Rate: {exchangeRate})</span>
                                        </div>
                                    )}
                                </FormItem>
                            )}
                        />

                        {/* Account */}
                        <FormField
                            control={form.control}
                            name="accountId"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Account</FormLabel>
                                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                                        <FormControl>
                                            <SelectTrigger>
                                                <SelectValue placeholder="Select account" />
                                            </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                            {accounts.map((acc) => (
                                                <SelectItem key={acc.id} value={acc.id}>
                                                    {acc.name} (${parseFloat(acc.balance).toFixed(2)})
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                    </div>

                    {/* Category & Date */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <FormField
                            control={form.control}
                            name="category"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Category</FormLabel>
                                    <Select onValueChange={field.onChange} value={field.value}>
                                        <FormControl>
                                            <SelectTrigger>
                                                <SelectValue placeholder="Select category" />
                                            </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                            {filteredCategories.map((cat) => (
                                                <SelectItem key={cat.id} value={cat.name}>
                                                    {cat.name}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <FormField
                            control={form.control}
                            name="date"
                            render={({ field }) => (
                                <FormItem className="flex flex-col">
                                    <FormLabel className="mb-1">Date</FormLabel>
                                    <Popover>
                                        <PopoverTrigger asChild>
                                            <FormControl>
                                                <Button
                                                    variant={"outline"}
                                                    className={cn(
                                                        "w-full text-left font-normal pl-3",
                                                        !field.value && "text-muted-foreground"
                                                    )}
                                                >
                                                    {field.value ? (
                                                        format(field.value, "PPP")
                                                    ) : (
                                                        <span>Pick a date</span>
                                                    )}
                                                    <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                                                </Button>
                                            </FormControl>
                                        </PopoverTrigger>
                                        <PopoverContent className="w-auto p-0" align="start">
                                            <Calendar
                                                mode="single"
                                                selected={field.value}
                                                onSelect={field.onChange}
                                                disabled={(date) =>
                                                    date > new Date() || date < new Date("1900-01-01")
                                                }
                                                initialFocus
                                            />
                                        </PopoverContent>
                                    </Popover>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                    </div>

                    {/* Description */}
                    <FormField
                        control={form.control}
                        name="description"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Description</FormLabel>
                                <FormControl>
                                    <Input placeholder="What was this for?" {...field} />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />

                    {/* Recurring Options */}
                    <div className="p-4 bg-gray-50 dark:bg-gray-800/50 rounded-lg border border-gray-100 dark:border-gray-800 space-y-4">
                        <FormField
                            control={form.control}
                            name="isRecurring"
                            render={({ field }) => (
                                <FormItem className="flex flex-row items-center justify-between rounded-lg">
                                    <div className="space-y-0.5">
                                        <FormLabel className="text-base">Recurring Transaction</FormLabel>
                                        <FormDescription>
                                            Set up a recurring schedule for this transaction
                                        </FormDescription>
                                    </div>
                                    <FormControl>
                                        <Switch
                                            checked={field.value}
                                            onCheckedChange={field.onChange}
                                        />
                                    </FormControl>
                                </FormItem>
                            )}
                        />

                        {isRecurring && (
                            <FormField
                                control={form.control}
                                name="recurringInterval"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Interval</FormLabel>
                                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                                            <FormControl>
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Select interval" />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                <SelectItem value="DAILY">Daily</SelectItem>
                                                <SelectItem value="WEEKLY">Weekly</SelectItem>
                                                <SelectItem value="MONTHLY">Monthly</SelectItem>
                                                <SelectItem value="YEARLY">Yearly</SelectItem>
                                            </SelectContent>
                                        </Select>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        )}
                    </div>

                    {/* Actions */}
                    {/* Actions */}
                    <div className="flex items-center justify-end gap-4 pt-4">
                        <Button
                            type="button"
                            variant="outline"
                            className="w-full md:w-auto"
                            onClick={() => router.back()}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            className="w-full md:w-auto bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white shadow-md transition-all hover:shadow-lg"
                            disabled={transactionLoading}
                        >
                            {transactionLoading ? (
                                <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Processing...
                                </>
                            ) : (
                                "Create Transaction"
                            )}
                        </Button>
                    </div>
                </form>
            </Form>
        </div>
    );
}
