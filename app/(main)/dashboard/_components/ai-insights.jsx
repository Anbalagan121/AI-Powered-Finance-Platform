"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Sparkles, Loader2, RefreshCw, TrendingUp, Activity, CheckCircle } from "lucide-react";
import { generateInsights } from "@/app/(main)/dashboard/actions/dashboard";
import { toast } from "sonner";

export function DashboardAIInsights() {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(false);

    const handleGetInsights = async () => {
        setLoading(true);
        try {
            const res = await generateInsights();
            if (res.success) {
                setData(res.data);
            } else {
                toast.error(res.error || "Failed to generate insights");
            }
        } catch (e) {
            toast.error("An error occurred");
        }
        setLoading(false);
    };

    // Auto-fetch if no data
    // useEffect(() => { if(!data) handleGetInsights(); }, []); 

    return (
        <Card className="border-2 border-indigo-100 dark:border-indigo-900 overflow-hidden shadow-sm hover:shadow-md transition-shadow">
            <CardHeader className="bg-gradient-to-r from-indigo-50 to-purple-50 dark:from-indigo-950 dark:to-purple-950 pb-4 border-b">
                <div className="flex flex-row items-center justify-between space-y-0">
                    <CardTitle className="text-lg font-bold flex items-center gap-2 text-indigo-700 dark:text-indigo-300">
                        <Sparkles className="h-5 w-5 text-indigo-500 animate-pulse" />
                        AI Financial Insights
                    </CardTitle>
                    <Button
                        onClick={handleGetInsights}
                        variant="outline"
                        size="sm"
                        className="bg-white/50 backdrop-blur-sm dark:bg-gray-800/50 text-indigo-600 hover:bg-white hover:text-indigo-700 border-indigo-200"
                        disabled={loading}
                    >
                        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4 mr-2" />}
                        {loading ? "Analyzing..." : (data ? "Update" : "Generate")}
                    </Button>
                </div>
            </CardHeader>
            <CardContent className="pt-6 bg-white dark:bg-black/20">
                {loading ? (
                    <div className="flex flex-col items-center justify-center py-12 text-muted-foreground space-y-4">
                        <div className="relative">
                            <div className="absolute inset-0 bg-indigo-500 blur-xl opacity-20 animate-pulse rounded-full"></div>
                            <Loader2 className="h-10 w-10 animate-spin text-indigo-500 relative z-10" />
                        </div>
                        <p className="text-sm font-medium animate-pulse">Analyzing your spending habits...</p>
                    </div>
                ) : !data ? (
                    <div className="text-center py-10 text-muted-foreground">
                        <Sparkles className="h-12 w-12 mx-auto text-indigo-200 mb-4" />
                        <p className="mb-4 text-sm">Click generate to receive personalized spending insights and advice.</p>
                        <Button onClick={handleGetInsights} variant="secondary" className="bg-indigo-50 text-indigo-600 hover:bg-indigo-100">
                            Generate Insights
                        </Button>
                    </div>
                ) : (
                    <div className="space-y-6">
                        {/* Summary Section */}
                        <div className="p-4 rounded-lg bg-indigo-50/50 dark:bg-indigo-900/10 border border-indigo-100 dark:border-indigo-800">
                            <h4 className="flex items-center gap-2 font-semibold text-indigo-900 dark:text-indigo-200 mb-2">
                                <Activity className="h-4 w-4" />
                                Summary
                            </h4>
                            <p className="text-sm text-indigo-700 dark:text-indigo-300 leading-relaxed">{data.summary}</p>
                        </div>

                        {/* Insights List */}
                        {data.insights && data.insights.length > 0 && (
                            <div>
                                <h4 className="flex items-center gap-2 font-semibold text-gray-800 dark:text-gray-200 mb-3">
                                    <TrendingUp className="h-4 w-4 text-emerald-500" />
                                    Key Observations
                                </h4>
                                <ul className="space-y-2.5">
                                    {data.insights.map((insight, idx) => (
                                        <li key={idx} className="flex items-start gap-2.5 text-sm text-gray-600 dark:text-gray-300 p-2 rounded hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                                            <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-emerald-500 flex-shrink-0 shadow-[0_0_8px_rgba(16,185,129,0.4)]" />
                                            <span className="leading-snug">{insight}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}

                        {/* Advice Section */}
                        {data.advice && (
                            <div className="p-4 rounded-lg bg-emerald-50/50 dark:bg-emerald-900/10 border border-emerald-100 dark:border-emerald-800">
                                <h4 className="flex items-center gap-2 font-semibold text-emerald-900 dark:text-emerald-200 mb-2">
                                    <CheckCircle className="h-4 w-4" />
                                    Recommended Actions
                                </h4>
                                <p className="text-sm text-emerald-800 dark:text-emerald-300 leading-relaxed italic">
                                    "{data.advice}"
                                </p>
                            </div>
                        )}

                        <div className="text-xs text-center text-muted-foreground mt-4 pt-4 border-t">
                            Insights generated by AI • {new Date().toLocaleTimeString()}
                        </div>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
