"use client";

import React, { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Check, X } from "lucide-react";
import { toast } from "sonner";
import useFetch from "@/hooks/use-fetch";
import { updateBudget } from "@/app/dashboard/actions/dashboard";

const BudgetProgress = ({ initialBudget, currentExpenses }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [newBudget, setNewBudget] = useState(
    initialBudget?.amount?.toString() || ""
  );

  const percentage = initialBudget
    ? Math.min(100, (currentExpenses / initialBudget.amount) * 100)
    : 0;

  const {
    loading: isLoading,
    fn: updateBudgetFn,
    data: updatedBudget,
    error,
  } = useFetch(updateBudget);

  const handleUpdateBudget = async () => {
    const amount = parseFloat(newBudget);
    if (isNaN(amount) || amount <= 0) {
      toast.error("Please enter a valid budget amount");
      return;
    }
    await updateBudgetFn(amount);
    setIsEditing(false);
  };

  useEffect(() => {
    if (error) {
      toast.error(error?.message || "Failed to update budget");
    }
  }, [error]);

  useEffect(() => {
    if (updatedBudget?.success) {
      toast.success("Budget updated successfully");
    }
  }, [updatedBudget]);

  const handleCancel = () => {
    setNewBudget(initialBudget?.amount?.toString() || "");
    setIsEditing(false);
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle>Monthly Budget (Default Account)</CardTitle>

        <div className="flex-1 text-right">
          {isEditing ? (
            <div className="flex items-center gap-2 mt-1 justify-end">
              <input
                type="number"
                value={newBudget}
                onChange={(e) => setNewBudget(e.target.value)}
                className="w-32 border rounded px-2 py-1"
                placeholder="Enter amount"
                autoFocus
              />
              <Button
                variant="ghost"
                size="icon"
                onClick={handleUpdateBudget}
                disabled={isLoading}
              >
                <Check className="h-4 w-4 text-green-500" />
              </Button>
              <Button variant="ghost" size="icon" onClick={handleCancel}>
                <X className="h-4 w-4 text-red-500" />
              </Button>
            </div>
          ) : (
            <CardDescription
              className="cursor-pointer"
              onClick={() => setIsEditing(true)}
            >
              {initialBudget
                ? `₹${currentExpenses.toFixed(2)} of ₹${initialBudget.amount.toFixed(
                    2
                  )} spent`
                : "No budget set"}
            </CardDescription>
          )}
        </div>
      </CardHeader>

      <CardContent>
        {initialBudget && (
          <div className="space-y-2">
            <Progress value={percentage} />
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default BudgetProgress;
