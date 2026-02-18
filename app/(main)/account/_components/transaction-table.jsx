"use client";

import React from "react";
import { format } from "date-fns";
import { Clock, MoreHorizontal } from "lucide-react";
import { useRouter } from "next/navigation";

import {
  Table,
  TableBody,
  TableCell,
  TableCaption,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";

import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";

import { Button } from "@/components/ui/button";

import { categoryColors } from "../../../../components/data/categories";

const RECURRING_INTERVALS = {
  DAILY: "Daily",
  WEEKLY: "Weekly",
  MONTHLY: "Monthly",
  YEARLY: "Yearly",
};

const TransactionTable = ({ transactions }) => {
  const router = useRouter();
  const filteredAndSortedTransactions = transactions;

  return (
    <div className="space-y-4">
      <div className="rounded-md border">
        <Table>
          <TableCaption>Your recent transactions.</TableCaption>

          <TableHeader>
            <TableRow>
              <TableHead className="w-[40px]">
                <Checkbox />
              </TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Description</TableHead>
              <TableHead>Category</TableHead>
              <TableHead className="text-right">Amount</TableHead>
              <TableHead>Recurring</TableHead>
              <TableHead className="w-[40px]" />
            </TableRow>
          </TableHeader>

          <TableBody>
            {filteredAndSortedTransactions.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={7}
                  className="text-center text-muted-foreground"
                >
                  No Transaction Found
                </TableCell>
              </TableRow>
            ) : (
              filteredAndSortedTransactions.map((tx) => (
                <TableRow key={tx.id}>
                  <TableCell>
                    <Checkbox />
                  </TableCell>

                  <TableCell>
                    {format(new Date(tx.date), "PP")}
                  </TableCell>

                  <TableCell>{tx.description}</TableCell>

                  <TableCell className="capitalize">
                    <span
                      className="px-2 py-1 rounded text-white text-xs"
                      style={{
                        backgroundColor: categoryColors[tx.category],
                      }}
                    >
                      {tx.category}
                    </span>
                  </TableCell>

                  <TableCell
                    className="text-right font-medium"
                    style={{
                      color: tx.type === "EXPENSE" ? "red" : "green",
                    }}
                  >
                    {tx.type === "EXPENSE" ? "-" : "+"} ₹
                    {tx.amount.toFixed(2)}
                  </TableCell>

                  <TableCell>
                    {tx.isRecurring ? (
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Badge variant="outline" className="gap-1">
                            <Clock className="h-3 w-3" />
                            {
                              RECURRING_INTERVALS[
                                tx.recurringInterval
                              ]
                            }
                          </Badge>
                        </TooltipTrigger>

                        <TooltipContent>
                          Next Date:
                          <div className="text-sm font-medium">
                            {format(
                              new Date(tx.nextRecurringDate),
                              "PP"
                            )}
                          </div>
                        </TooltipContent>
                      </Tooltip>
                    ) : (
                      <Badge variant="outline" className="gap-1">
                        <Clock className="h-3 w-3" />
                        One-time
                      </Badge>
                    )}
                  </TableCell>

                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" className="h-8 w-8 p-0">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>

                      <DropdownMenuContent align="end">
                        <DropdownMenuLabel
                          onClick={() =>
                            router.push(
                              `/transactions/create?edit=${tx.id}`
                            )
                          }
                        >
                          Edit
                        </DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem className="text-red-500">
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
};

export default TransactionTable;
