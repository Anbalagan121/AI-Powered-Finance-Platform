"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ReceiptScanner } from "@/app/(main)/transaction/_components/ReceiptScanner";
import { toast } from "sonner";

export default function ScanPage() {
    const handleScanComplete = (data) => {
        toast.success("Receipt scanned successfully!");
        // Identify if data needs to be passed to a form or just shown
        console.log("Scanned Data:", data);
        // Could redirect to transaction creation with query params
    };

    return (
        <div className="container mx-auto py-10 px-4 max-w-2xl">
            <h1 className="text-3xl font-bold tracking-tight mb-6">Receipt Scanner</h1>
            <Card>
                <CardHeader>
                    <CardTitle>Upload Receipt</CardTitle>
                </CardHeader>
                <CardContent>
                    <ReceiptScanner onScanComplete={handleScanComplete} />
                    <p className="text-sm text-muted-foreground mt-4 text-center">
                        Upload an image of your receipt to automatically extract details using AI.
                    </p>
                </CardContent>
            </Card>
        </div>
    );
}
