import { DashboardAIInsights } from "@/app/(main)/dashboard/_components/ai-insights";

export default function InsightsPage() {
    return (
        <div className="container mx-auto py-10 px-4 max-w-4xl">
            <h1 className="text-3xl font-bold tracking-tight mb-6">AI Financial Insights</h1>
            <div className="max-w-xl mx-auto">
                <DashboardAIInsights />
            </div>
        </div>
    );
}
