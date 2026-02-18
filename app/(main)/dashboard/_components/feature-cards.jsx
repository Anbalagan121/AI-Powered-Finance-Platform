"use client";

import { Card, CardContent } from "@/components/ui/card";
import {
    BarChart3,
    Receipt,
    PieChart,
    Wallet,
    Globe,
    Sparkles,
    ArrowRight
} from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

const features = [
    {
        title: "Advanced Analytics",
        icon: BarChart3,
        href: "/analytics",
        description: "Visualize income trends & spending patterns.",
        color: "text-blue-600 dark:text-blue-400",
        bg: "bg-blue-100 dark:bg-blue-900/40",
        border: "hover:border-blue-400/50",
        shadow: "hover:shadow-blue-500/20",
        gradient: "from-blue-50 to-indigo-50 dark:from-blue-900/10 dark:to-indigo-900/10",
    },
    {
        title: "Receipt Scanner",
        icon: Receipt,
        href: "/scan",
        description: "AI-powered data extraction from receipts.",
        color: "text-orange-600 dark:text-orange-400",
        bg: "bg-orange-100 dark:bg-orange-900/40",
        border: "hover:border-orange-400/50",
        shadow: "hover:shadow-orange-500/20",
        gradient: "from-orange-50 to-amber-50 dark:from-orange-900/10 dark:to-amber-900/10",
    },
    {
        title: "Budget Planning",
        icon: PieChart,
        href: "/budget",
        description: "Set smart limits & receive alerts.",
        color: "text-purple-600 dark:text-purple-400",
        bg: "bg-purple-100 dark:bg-purple-900/40",
        border: "hover:border-purple-400/50",
        shadow: "hover:shadow-purple-500/20",
        gradient: "from-purple-50 to-fuchsia-50 dark:from-purple-900/10 dark:to-fuchsia-900/10",
    },
    {
        title: "Multi-Account",
        icon: Wallet,
        href: "/accounts",
        description: "Manage all your bank accounts in one place.",
        color: "text-emerald-600 dark:text-emerald-400",
        bg: "bg-emerald-100 dark:bg-emerald-900/40",
        border: "hover:border-emerald-400/50",
        shadow: "hover:shadow-emerald-500/20",
        gradient: "from-emerald-50 to-teal-50 dark:from-emerald-900/10 dark:to-teal-900/10",
    },
    {
        title: "Multi-Currency",
        icon: Globe,
        href: "/currency",
        description: "Real-time exchange rates & conversion.",
        color: "text-cyan-600 dark:text-cyan-400",
        bg: "bg-cyan-100 dark:bg-cyan-900/40",
        border: "hover:border-cyan-400/50",
        shadow: "hover:shadow-cyan-500/20",
        gradient: "from-cyan-50 to-sky-50 dark:from-cyan-900/10 dark:to-sky-900/10",
    },
    {
        title: "Auto Insights",
        icon: Sparkles,
        href: "/insights",
        description: "Get AI-driven financial advice.",
        color: "text-pink-600 dark:text-pink-400",
        bg: "bg-pink-100 dark:bg-pink-900/40",
        border: "hover:border-pink-400/50",
        shadow: "hover:shadow-pink-500/20",
        gradient: "from-pink-50 to-rose-50 dark:from-pink-900/10 dark:to-rose-900/10",
    }
];

export function FeatureCards() {
    return (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => (
                <Link
                    key={feature.title}
                    href={feature.href}
                    className="block group"
                >
                    <Card
                        className={cn(
                            "relative h-full overflow-hidden transition-all duration-300 ease-out border",
                            "hover:-translate-y-2 hover:shadow-xl",
                            feature.border,
                            feature.shadow
                        )}
                    >
                        {/* Gradient Background Effect on Hover */}
                        <div
                            className={cn(
                                "absolute inset-0 bg-gradient-to-br opacity-0 transition-opacity duration-500 group-hover:opacity-100",
                                feature.gradient
                            )}
                        />

                        <CardContent className="relative flex flex-col items-start p-6 gap-4">
                            {/* Icon with Color Background */}
                            <div className={cn(
                                "p-3.5 rounded-2xl transition-transform duration-300 group-hover:scale-110",
                                feature.bg
                            )}>
                                <feature.icon className={cn("h-6 w-6", feature.color)} />
                            </div>

                            {/* Text Content */}
                            <div className="space-y-2">
                                <h3 className="font-bold text-lg leading-none tracking-tight text-slate-900 dark:text-slate-100">
                                    {feature.title}
                                </h3>
                                <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                                    {feature.description}
                                </p>
                            </div>

                            {/* Arrow Indicator (Opacity-based) */}
                            <div className="absolute top-6 right-6 opacity-0 -translate-x-2 transition-all duration-300 group-hover:opacity-100 group-hover:translate-x-0">
                                <ArrowRight className={cn("h-5 w-5", feature.color)} />
                            </div>
                        </CardContent>
                    </Card>
                </Link>
            ))}
        </div>
    );
}
