"use client";

import React, { useState, useMemo, useEffect } from "react";
import { format } from "date-fns";
import {
    ArrowUpDown,
    Trash2,
    Clock,
    ChevronLeft,
    ChevronRight,
    Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";

import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";

import {
    AlertDialog,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";

import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

import { formatCurrency } from "@/lib/utils/currency";
import { deleteTransactions } from "@/app/(main)/dashboard/actions/accounts";

// Category color mapping with subtle Tailwind colors
const CATEGORY_COLORS = {
    food: "bg-orange-100 text-orange-800 border-orange-200",
    rent: "bg-blue-100 text-blue-800 border-blue-200",
    salary: "bg-green-100 text-green-800 border-green-200",
    shopping: "bg-purple-100 text-purple-800 border-purple-200",
    transport: "bg-yellow-100 text-yellow-800 border-yellow-200",
    entertainment: "bg-pink-100 text-pink-800 border-pink-200",
    utilities: "bg-cyan-100 text-cyan-800 border-cyan-200",
    healthcare: "bg-red-100 text-red-800 border-red-200",
    education: "bg-indigo-100 text-indigo-800 border-indigo-200",
    other: "bg-gray-100 text-gray-800 border-gray-200",
};

// Pagination configuration
const ITEMS_PER_PAGE = 10;

// Get category color class
const getCategoryColor = (category) => {
    const normalizedCategory = category?.toLowerCase() || "other";
    return CATEGORY_COLORS[normalizedCategory] || CATEGORY_COLORS.other;
};

export default function TransactionTable({ transactions }) {
    const router = useRouter();

    // State management
    const [searchTerm, setSearchTerm] = useState("");
    const [categoryFilter, setCategoryFilter] = useState("all");
    const [recurringFilter, setRecurringFilter] = useState("all");
    const [sortConfig, setSortConfig] = useState({
        key: "date",
        direction: "desc",
    });
    const [selectedRows, setSelectedRows] = useState(new Set());
    const [localTransactions, setLocalTransactions] = useState(transactions || []);
    const [currentPage, setCurrentPage] = useState(1);

    // Dialog and Loading States
    const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);

    // Update local transactions when prop changes
    useEffect(() => {
        setLocalTransactions(transactions || []);
        setSelectedRows(new Set());
        setCurrentPage(1); // Reset to first page when transactions change
    }, [transactions]);

    // Extract unique categories for filter dropdown
    const categories = useMemo(() => {
        const uniqueCategories = new Set(
            localTransactions.map((tx) => tx.category).filter(Boolean)
        );
        return Array.from(uniqueCategories).sort();
    }, [localTransactions]);

    // Sorting handler
    const handleSort = (key) => {
        setSortConfig((prevConfig) => ({
            key,
            direction:
                prevConfig.key === key && prevConfig.direction === "asc"
                    ? "desc"
                    : "asc",
        }));
        setCurrentPage(1); // Reset to first page when sorting changes
    };

    // Filtered and sorted transactions using useMemo
    const filteredAndSortedTransactions = useMemo(() => {
        let result = [...localTransactions];

        // Apply search filter
        if (searchTerm.trim()) {
            const lowerSearch = searchTerm.toLowerCase();
            result = result.filter(
                (tx) =>
                    tx.description?.toLowerCase().includes(lowerSearch) ||
                    tx.category?.toLowerCase().includes(lowerSearch)
            );
        }

        // Apply category filter
        if (categoryFilter !== "all") {
            result = result.filter(
                (tx) => tx.category?.toLowerCase() === categoryFilter.toLowerCase()
            );
        }

        // Apply recurring filter
        if (recurringFilter === "recurring") {
            result = result.filter((tx) => tx.isRecurring === true);
        } else if (recurringFilter === "non-recurring") {
            result = result.filter((tx) => !tx.isRecurring);
        }

        // Apply sorting
        result.sort((a, b) => {
            let aValue = a[sortConfig.key];
            let bValue = b[sortConfig.key];

            // Handle date sorting
            if (sortConfig.key === "date") {
                aValue = new Date(aValue).getTime();
                bValue = new Date(bValue).getTime();
            }

            // Handle string sorting (category)
            if (typeof aValue === "string") {
                aValue = aValue.toLowerCase();
                bValue = bValue.toLowerCase();
            }

            if (aValue < bValue) {
                return sortConfig.direction === "asc" ? -1 : 1;
            }
            if (aValue > bValue) {
                return sortConfig.direction === "asc" ? 1 : -1;
            }
            return 0;
        });

        return result;
    }, [localTransactions, searchTerm, categoryFilter, recurringFilter, sortConfig]);

    // Reset to first page when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, categoryFilter, recurringFilter]);

    // Pagination calculations
    const totalPages = Math.ceil(filteredAndSortedTransactions.length / ITEMS_PER_PAGE);
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    const endIndex = startIndex + ITEMS_PER_PAGE;
    const currentPageTransactions = filteredAndSortedTransactions.slice(startIndex, endIndex);

    // Checkbox handlers - only for current page
    const handleSelectAll = (checked) => {
        const newSelected = new Set(selectedRows);
        if (checked) {
            currentPageTransactions.forEach((tx) => newSelected.add(tx.id));
        } else {
            currentPageTransactions.forEach((tx) => newSelected.delete(tx.id));
        }
        setSelectedRows(newSelected);
    };

    const handleSelectRow = (id, checked) => {
        const newSelected = new Set(selectedRows);
        if (checked) {
            newSelected.add(id);
        } else {
            newSelected.delete(id);
        }
        setSelectedRows(newSelected);
    };

    // Bulk Delete Logic
    const handleBulkDelete = async () => {
        if (selectedRows.size === 0) return;

        setIsDeleting(true);
        try {
            const transactionIds = Array.from(selectedRows);
            const result = await deleteTransactions(transactionIds);

            if (result.success) {
                toast.success(`Successfully deleted ${result.count} transaction${result.count !== 1 ? "s" : ""}`);
                setSelectedRows(new Set());
                setIsDeleteDialogOpen(false); // Close dialog only on success
                router.refresh();
            } else {
                toast.error(result.error || "Failed to delete transactions");
            }
        } catch (error) {
            console.error("Delete error:", error);
            toast.error("An unexpected error occurred. Please try again.");
        } finally {
            setIsDeleting(false);
        }
    };

    const goToPage = (page) => {
        if (page >= 1 && page <= totalPages) {
            setCurrentPage(page);
        }
    };

    if (!localTransactions || localTransactions.length === 0) {
        return (
            <div className="p-4 text-center text-muted-foreground">
                No Transactions Found
            </div>
        );
    }

    // Indeterminate state for select all checkbox
    const allCurrentPageSelected =
        currentPageTransactions.length > 0 &&
        currentPageTransactions.every((tx) => selectedRows.has(tx.id));

    const someCurrentPageSelected =
        currentPageTransactions.some((tx) => selectedRows.has(tx.id)) &&
        !allCurrentPageSelected;

    return (
        <div className="space-y-4">
            {/* Filters Bar */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center flex-1">
                    <Input
                        placeholder="Search transactions..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="sm:max-w-xs"
                    />

                    <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                        <SelectTrigger className="sm:w-[180px]">
                            <SelectValue placeholder="All Categories" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All Categories</SelectItem>
                            {categories.map((category) => (
                                <SelectItem key={category} value={category.toLowerCase()}>
                                    {category}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>

                    <Select value={recurringFilter} onValueChange={setRecurringFilter}>
                        <SelectTrigger className="sm:w-[180px]">
                            <SelectValue placeholder="All Transactions" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All</SelectItem>
                            <SelectItem value="recurring">Recurring</SelectItem>
                            <SelectItem value="non-recurring">Non-Recurring</SelectItem>
                        </SelectContent>
                    </Select>
                </div>

                {/* Delete Button */}
                {selectedRows.size > 0 && (
                    <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => setIsDeleteDialogOpen(true)}
                        className="gap-2"
                    >
                        <Trash2 className="h-4 w-4" />
                        Delete ({selectedRows.size})
                    </Button>
                )}
            </div>

            {/* Transaction Table */}
            <div className="rounded-md border bg-white">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead className="w-[40px]">
                                <Checkbox
                                    checked={allCurrentPageSelected}
                                    onCheckedChange={handleSelectAll}
                                    aria-label="Select all"
                                    ref={(el) => {
                                        if (el) {
                                            el.indeterminate = someCurrentPageSelected;
                                        }
                                    }}
                                />
                            </TableHead>
                            <TableHead
                                className="cursor-pointer select-none"
                                onClick={() => handleSort("date")}
                            >
                                <div className="flex items-center gap-1">
                                    Date
                                    <ArrowUpDown className="h-4 w-4" />
                                </div>
                            </TableHead>
                            <TableHead>Description</TableHead>
                            <TableHead
                                className="cursor-pointer select-none"
                                onClick={() => handleSort("category")}
                            >
                                <div className="flex items-center gap-1">
                                    Category
                                    <ArrowUpDown className="h-4 w-4" />
                                </div>
                            </TableHead>
                            <TableHead className="text-right">Amount</TableHead>
                            <TableHead>Recurring</TableHead>
                            <TableHead className="text-right">Status</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {currentPageTransactions.length === 0 ? (
                            <TableRow>
                                <TableCell
                                    colSpan={7}
                                    className="text-center text-muted-foreground h-24"
                                >
                                    No transactions match your filters
                                </TableCell>
                            </TableRow>
                        ) : (
                            currentPageTransactions.map((transaction) => (
                                <TableRow key={transaction.id}>
                                    <TableCell>
                                        <Checkbox
                                            checked={selectedRows.has(transaction.id)}
                                            onCheckedChange={(checked) =>
                                                handleSelectRow(transaction.id, checked)
                                            }
                                        />
                                    </TableCell>
                                    <TableCell className="whitespace-nowrap">
                                        {format(new Date(transaction.date), "PP")}
                                    </TableCell>
                                    <TableCell className="font-medium">
                                        {transaction.description}
                                    </TableCell>
                                    <TableCell>
                                        <Badge
                                            variant="outline"
                                            className={`capitalize border ${getCategoryColor(
                                                transaction.category
                                            )}`}
                                        >
                                            {transaction.category}
                                        </Badge>
                                    </TableCell>
                                    <TableCell
                                        className={`text-right font-medium ${transaction.type === "EXPENSE"
                                                ? "text-red-500"
                                                : "text-green-500"
                                            }`}
                                    >
                                        {transaction.type === "EXPENSE" ? "-" : "+"}
                                        {formatCurrency(Math.abs(transaction.amount)).replace(
                                            "₹",
                                            ""
                                        )}
                                    </TableCell>
                                    <TableCell>
                                        {transaction.isRecurring ? (
                                            <Badge
                                                variant="secondary"
                                                className="gap-1 bg-blue-100 text-blue-800 border-blue-200"
                                            >
                                                <Clock className="h-3 w-3" />
                                                Recurring
                                            </Badge>
                                        ) : (
                                            <Badge variant="outline" className="gap-1 text-gray-600">
                                                <Clock className="h-3 w-3" />
                                                One-time
                                            </Badge>
                                        )}
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <Badge
                                            variant={
                                                transaction.status === "COMPLETED"
                                                    ? "default"
                                                    : transaction.status === "PENDING"
                                                        ? "outline"
                                                        : "destructive"
                                            }
                                            className="capitalize"
                                        >
                                            {transaction.status?.toLowerCase() || "pending"}
                                        </Badge>
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>

            {/* Pagination Controls */}
            {totalPages > 1 && (
                <div className="flex items-center justify-between">
                    <div className="text-sm text-muted-foreground">
                        Showing {startIndex + 1} to{" "}
                        {Math.min(endIndex, filteredAndSortedTransactions.length)} of{" "}
                        {filteredAndSortedTransactions.length} transactions
                    </div>

                    <div className="flex items-center gap-2">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => goToPage(currentPage - 1)}
                            disabled={currentPage === 1}
                        >
                            <ChevronLeft className="h-4 w-4 mr-1" />
                            Previous
                        </Button>
                        <div className="flex items-center gap-1">
                            {Array.from({ length: totalPages }, (_, i) => i + 1)
                                .filter(
                                    (p) =>
                                        p === 1 ||
                                        p === totalPages ||
                                        (p >= currentPage - 1 && p <= currentPage + 1)
                                )
                                .map((p, i, arr) => (
                                    <React.Fragment key={p}>
                                        {i > 0 && arr[i - 1] !== p - 1 && (
                                            <span className="text-muted-foreground">...</span>
                                        )}
                                        <Button
                                            variant={currentPage === p ? "default" : "outline"}
                                            size="sm"
                                            onClick={() => goToPage(p)}
                                            className="w-9"
                                        >
                                            {p}
                                        </Button>
                                    </React.Fragment>
                                ))}
                        </div>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => goToPage(currentPage + 1)}
                            disabled={currentPage === totalPages}
                        >
                            Next
                            <ChevronRight className="h-4 w-4 ml-1" />
                        </Button>
                    </div>
                </div>
            )}

            {/* Delete Confirmation Dialog */}
            <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Delete Transactions</AlertDialogTitle>
                        <AlertDialogDescription>
                            Are you sure you want to delete {selectedRows.size} selected transaction{selectedRows.size !== 1 ? "s" : ""}? This action cannot be undone.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
                        <Button
                            variant="destructive"
                            onClick={handleBulkDelete}
                            disabled={isDeleting}
                        >
                            {isDeleting ? (
                                <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Deleting...
                                </>
                            ) : (
                                "Confirm Delete"
                            )}
                        </Button>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
}
