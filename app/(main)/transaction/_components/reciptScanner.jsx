"use client";

import React, { useRef } from "react";
import { Camera, Loader2 } from "lucide-react";

import { scanReceipt } from "../../dashboard/actions/transaction";
import useFetch from "@/hooks/useFetch";
import { Button } from "@/components/ui/button";

const ReceiptScanner = () => {
  const fileInputRef = useRef(null);

  const {
    loading: scanReceiptLoading,
    fn: scanReceiptFn,
    data: scannedData,
  } = useFetch(scanReceipt);

  // ✅ Handle scan
  const handleReceiptScan = async (file) => {
    await scanReceiptFn(file);
  };

  // ✅ Open file picker
  const openFilePicker = () => {
    fileInputRef.current?.click();
  };

  return (
    <div>

      {/* Hidden file input */}
      <input
        type="file"
        ref={fileInputRef}
        className="hidden"
        accept="image/*"
        capture="environment"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleReceiptScan(file);
        }}
      />

      {/* Scan Button */}
      <Button
        type="button"
        onClick={openFilePicker}
        className="w-full h-10 bg-gradient-to-br 
        from-orange-500 via-pink-500 to-purple-500
        hover:opacity-90 text-white"
        onClick={()=>fileInputRef.current?.click()}
        disabled={scanReceiptLoading}
      >
        {scanReceiptLoading ? (
          <>
            <Loader2 className="mr-2 animate-spin" />
            Scanning Receipt...
          </>
        ) : (
          <>
            <Camera className="mr-2" />
            Scan Receipt with AI
          </>
        )}
      </Button>

    </div>
  );
};

export default ReceiptScanner;
