"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { updateBudget } from "@/app/(main)/dashboard/actions/budget";

export function UpdateBudgetForm({ currentAmount }) {
    const [amount, setAmount] = useState(currentAmount?.toString() || "");
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            const result = await updateBudget(parseFloat(amount));
            if (result.success) {
                toast.success("Budget updated successfully");
            } else {
                toast.error(result.error || "Failed to update budget");
            }
        } catch (error) {
            toast.error("An error occurred");
        }
        setLoading(false);
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
                <Label htmlFor="budgetAPI">Monthly Limit (₹)</Label>
                <Input
                    id="budgetAPI"
                    type="number"
                    step="0.01"
                    placeholder="Enter amount (e.g. 5000)"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    required
                />
            </div>
            <Button type="submit" disabled={loading} className="w-full">
                {loading ? "Saving..." : "Save Budget"}
            </Button>
        </form>
    );
}
