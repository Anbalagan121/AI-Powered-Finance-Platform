"use client";

import { useRef, useEffect } from "react";
import { Camera, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { scanReceiptAction } from "@/app/(main)/dashboard/actions/transactions";
import useFetch from "@/hooks/use-fetch";

export function ReceiptScanner({ onScanComplete, accountId }) {
    const fileInputRef = useRef(null);

    const {
        loading: scanReceiptLoading,
        fn: scanReceiptFn,
        data: scannedData,
    } = useFetch(scanReceiptAction);

    const handleFileChange = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (file.size > 5 * 1024 * 1024) {
            toast.error("File size should be less than 5MB");
            return;
        }

        const formData = new FormData();
        formData.append("file", file);
        if (accountId) {
            formData.append("accountId", accountId);
        }

        await scanReceiptFn(formData);
    };

    useEffect(() => {
        if (scannedData && !scanReceiptLoading) {
            onScanComplete(scannedData);
            // Only show toast here if NOT creating transaction (i.e. if backend didn't return transaction)
            if (!scannedData.transaction) {
                toast.success("Receipt scanned successfully");
            }
        }
    }, [scanReceiptLoading, scannedData, onScanComplete]);

    return (
        <div className="mb-4">
            <input
                type="file"
                ref={fileInputRef}
                className="hidden"
                accept="image/*"
                capture="environment"
                onChange={handleFileChange}
            />
            <Button
                type="button"
                variant="outline"
                className="w-full h-10 bg-gradient-to-br from-orange-500 to-yellow-500 animate-gradient hover:opacity-90 transition-opacity text-white hover:text-white border-0 shadow-sm"
                onClick={() => fileInputRef.current?.click()}
                disabled={scanReceiptLoading}
            >
                {scanReceiptLoading ? (
                    <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        <span>Scanning Receipt...</span>
                    </>
                ) : (
                    <>
                        <Camera className="mr-2 h-4 w-4" />
                        <span>Scan Receipt with AI</span>
                    </>
                )}
            </Button>
        </div>
    );
}
