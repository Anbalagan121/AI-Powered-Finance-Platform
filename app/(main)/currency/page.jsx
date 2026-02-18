
"use client";

import { useEffect, useState } from "react";
import {
    RefreshCcw,
    TrendingUp,
    ArrowRightLeft,
    Globe,
    DollarSign,
    Coins
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { getExchangeRates } from "@/lib/currency";
import { toast } from "sonner";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";

// Supported Currencies
const currencies = [
    { code: "INR", name: "Indian Rupee", flag: "🇮🇳" },
    { code: "USD", name: "US Dollar", flag: "🇺🇸" },
    { code: "EUR", name: "Euro", flag: "🇪🇺" },
    { code: "GBP", name: "British Pound", flag: "🇬🇧" },
    { code: "JPY", name: "Japanese Yen", flag: "🇯🇵" },
    { code: "AUD", name: "Australian Dollar", flag: "🇦🇺" },
    { code: "CAD", name: "Canadian Dollar", flag: "🇨🇦" },
    { code: "SGD", name: "Singapore Dollar", flag: "🇸🇬" },
    { code: "AED", name: "UAE Dirham", flag: "🇦🇪" },
];

export default function CurrencyPage({ searchParams }) {
    const [amount, setAmount] = useState(1);
    const [fromCurrency, setFromCurrency] = useState("USD");
    const [toCurrency, setToCurrency] = useState("INR");
    const [rates, setRates] = useState(null);
    const [loading, setLoading] = useState(true);
    const [convertedAmount, setConvertedAmount] = useState(null);

    // Fetch Rates on Load
    useEffect(() => {
        fetchRates();
    }, []);

    // Fetch Rates
    const fetchRates = async () => {
        setLoading(true);
        try {
            const result = await getExchangeRates("USD"); // Base USD for simplicity, or user preference
            if (result.success) {
                setRates(result.rates);
                toast.success("Exchange rates updated");
            } else {
                toast.error("Failed to fetch rates");
            }
        } catch (error) {
            console.error(error);
            toast.error("Network error");
        } finally {
            setLoading(false);
        }
    };

    // Calculate Conversion
    useEffect(() => {
        if (rates && amount) {
            const fromRate = rates[fromCurrency] || 1;
            const toRate = rates[toCurrency] || 1;

            // Formula: (Amount / FromRate) * ToRate (Assuming Base is USD)
            const result = (amount / fromRate) * toRate;
            setConvertedAmount(result);
        }
    }, [amount, fromCurrency, toCurrency, rates]);

    const handleSwap = () => {
        setFromCurrency(toCurrency);
        setToCurrency(fromCurrency);
    };

    return (
        <div className="container mx-auto py-10 px-4 space-y-8">
            <div className="flex justify-between items-center bg-gradient-to-r from-blue-600 to-indigo-600 p-6 rounded-2xl text-white shadow-lg">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight mb-2">Multi-Currency Hub</h1>
                    <p className="opacity-90">Live exchange rates & conversion tools</p>
                </div>
                <div className="bg-white/20 p-3 rounded-full backdrop-blur-sm">
                    <Globe className="h-8 w-8 text-white" />
                </div>
            </div>

            <div className="grid gap-8 md:grid-cols-2">
                {/* 1. Converter Tool */}
                <Card className="border-t-4 border-t-indigo-500 shadow-md">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <RefreshCcw className="h-5 w-5 text-indigo-500" />
                            Currency Converter
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-6">
                        {loading ? (
                            <div className="space-y-4">
                                <Skeleton className="h-10 w-full" />
                                <Skeleton className="h-10 w-full" />
                                <Skeleton className="h-24 w-full" />
                            </div>
                        ) : (
                            <>
                                <div className="space-y-2">
                                    <label className="text-sm font-medium text-gray-500">Amount</label>
                                    <div className="relative">
                                        <DollarSign className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                                        <Input
                                            type="number"
                                            value={amount}
                                            onChange={(e) => setAmount(Number(e.target.value))}
                                            className="pl-10 text-lg font-bold"
                                        />
                                    </div>
                                </div>

                                <div className="grid grid-cols-[1fr,auto,1fr] gap-4 items-end">
                                    {/* From */}
                                    <div className="space-y-2">
                                        <label className="text-sm font-medium text-gray-500">From</label>
                                        <Select value={fromCurrency} onValueChange={setFromCurrency}>
                                            <SelectTrigger className="font-bold">
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {currencies.map((c) => (
                                                    <SelectItem key={c.code} value={c.code}>
                                                        <span className="mr-2">{c.flag}</span> {c.code}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>

                                    {/* Swap Button */}
                                    <Button
                                        variant="outline"
                                        size="icon"
                                        className="rounded-full shadow-sm hover:bg-slate-100"
                                        onClick={handleSwap}
                                    >
                                        <ArrowRightLeft className="h-4 w-4 text-slate-600" />
                                    </Button>

                                    {/* To */}
                                    <div className="space-y-2">
                                        <label className="text-sm font-medium text-gray-500">To</label>
                                        <Select value={toCurrency} onValueChange={setToCurrency}>
                                            <SelectTrigger className="font-bold">
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {currencies.map((c) => (
                                                    <SelectItem key={c.code} value={c.code}>
                                                        <span className="mr-2">{c.flag}</span> {c.code}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                </div>

                                {/* Result Box */}
                                <div className="bg-slate-50 border border-slate-100 p-6 rounded-xl text-center space-y-1 mt-6">
                                    <p className="text-sm text-slate-500 font-medium">Converted Amount</p>
                                    <div className="text-4xl font-extrabold text-slate-800 tracking-tight">
                                        {currencies.find(c => c.code === toCurrency)?.flag} {convertedAmount?.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} <span className="text-xl text-slate-400">{toCurrency}</span>
                                    </div>
                                    <p className="text-xs text-slate-400 mt-2">
                                        1 {fromCurrency} = {(convertedAmount / amount).toFixed(4)} {toCurrency}
                                    </p>
                                </div>
                            </>
                        )}
                    </CardContent>
                </Card>

                {/* 2. Live Rates Card */}
                <Card className="border-t-4 border-t-emerald-500 shadow-md">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <TrendingUp className="h-5 w-5 text-emerald-500" />
                            Live Exchange Rates
                        </CardTitle>
                        <p className="text-sm text-muted-foreground">Base Currency: USD ($1.00)</p>
                    </CardHeader>
                    <CardContent>
                        {loading || !rates ? (
                            <div className="space-y-2">
                                <Skeleton className="h-12 w-full" />
                                <Skeleton className="h-12 w-full" />
                                <Skeleton className="h-12 w-full" />
                            </div>
                        ) : (
                            <div className="grid gap-3">
                                {currencies.filter(c => c.code !== "USD").map((currency) => (
                                    <div key={currency.code} className="flex items-center justify-between p-3 rounded-lg border hover:bg-slate-50 transition-colors">
                                        <div className="flex items-center gap-3">
                                            <span className="text-2xl">{currency.flag}</span>
                                            <div>
                                                <p className="font-bold text-slate-800">{currency.name}</p>
                                                <p className="text-xs text-slate-500">{currency.code}</p>
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <p className="font-mono font-bold text-slate-700">
                                                {rates[currency.code]?.toFixed(2)}
                                            </p>
                                            <p className="text-xs text-emerald-600 font-medium">
                                                Live Rate
                                            </p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                        <div className="mt-6 p-4 bg-blue-50 text-blue-700 rounded-lg text-sm flex gap-2 items-start">
                            <Coins className="h-5 w-5 shrink-0" />
                            <p>
                                <strong>Did you know?</strong> You can add transactions in any currency, and we'll automatically convert them to your base currency for reporting.
                            </p>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
