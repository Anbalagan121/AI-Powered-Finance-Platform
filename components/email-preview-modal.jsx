"use client";

import {
    Dialog,
    DialogContent,
    DialogTitle,
} from "@/components/ui/dialog";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";
import { Button } from "@/components/ui/button";
import { X, Mail, AlertTriangle, AlertOctagon } from "lucide-react";
import { useEffect, useState } from "react";
import { markAlertAsRead } from "@/app/(main)/dashboard/actions/alert";
import { toast } from "sonner";

export default function EmailPreviewModal({ alert, user, onClose }) {
    const [isOpen, setIsOpen] = useState(false);

    useEffect(() => {
        if (alert) {
            setIsOpen(true);
        }
    }, [alert]);

    const handleClose = async () => {
        setIsOpen(false);
        if (alert && !alert.isRead) {
            try {
                await markAlertAsRead(alert.id);
            } catch (error) {
                console.error("Failed to mark alert as read", error);
            }
        }
        if (onClose) onClose();
    };

    if (!alert) return null;

    const isCritical = alert.type === "CRITICAL";
    const subject = isCritical
        ? "🚨 URGENT: Budget Limit Reached"
        : "⚠️ Alert: 80% of Budget Used";

    return (
        <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
            <DialogContent className="max-w-3xl p-0 gap-0 overflow-hidden border shadow-2xl bg-white sm:rounded-xl my-4">
                <VisuallyHidden>
                    <DialogTitle>Email Preview</DialogTitle>
                </VisuallyHidden>
                {/* Fake Browser/Window Chrome */}
                <div className="bg-slate-100 border-b border-slate-200 px-4 py-3 flex items-center justify-between select-none">
                    <div className="flex space-x-2">
                        <div className="w-3 h-3 rounded-full bg-red-400/80 border border-red-500/50"></div>
                        <div className="w-3 h-3 rounded-full bg-yellow-400/80 border border-yellow-500/50"></div>
                        <div className="w-3 h-3 rounded-full bg-green-400/80 border border-green-500/50"></div>
                    </div>
                    <div className="text-xs text-slate-500 font-medium flex items-center gap-1.5 opacity-80">
                        <Mail className="w-3 h-3" />
                        BudgetTracker Mail - {subject}
                    </div>
                    <div className="w-10"></div> {/* Spacer for center alignment */}
                </div>

                {/* Email Header */}
                <div className="bg-white px-6 sm:px-8 py-6 border-b border-slate-100">
                    <div className="flex justify-between items-start gap-4">
                        <div className="flex-1 space-y-4">
                            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 leading-tight">
                                {subject}
                            </h1>

                            <div className="flex items-start gap-3">
                                <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold text-lg shrink-0">
                                    BT
                                </div>
                                <div className="space-y-1 min-w-0">
                                    <div className="flex flex-wrap items-baseline gap-x-2">
                                        <span className="font-semibold text-slate-900">BudgetTracker App</span>
                                        <span className="text-slate-500 text-sm">&lt;alerts@budgettracker.app&gt;</span>
                                    </div>
                                    <div className="text-sm text-slate-500 truncate">
                                        To: <span className="text-slate-700 font-medium">{user?.email || user?.name || "User"}</span>
                                    </div>
                                    <div className="text-xs text-slate-400">
                                        {new Date(alert.createdAt).toLocaleString(undefined, {
                                            dateStyle: "full",
                                            timeStyle: "medium"
                                        })}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Email Body */}
                <div className="px-6 sm:px-10 py-8 bg-white min-h-[300px] text-slate-800 space-y-6 font-normal">
                    <p className="text-lg">Hello {user?.name || "User"},</p>

                    <p className="text-base leading-relaxed">
                        {isCritical
                            ? "This is an automated notification to inform you that you have reached or exceeded your monthly budget limit for this month."
                            : "This is an automated notification to inform you that you have utilized over 80% of your allocated monthly budget."}
                    </p>

                    {/* Alert Box */}
                    <div className={`
              rounded-lg p-6 sm:p-8 border-l-4 my-8 shadow-sm
              ${isCritical ? "bg-red-50 border-red-500 text-red-900" : "bg-amber-50 border-amber-500 text-amber-900"}
            `}>
                        <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
                            {isCritical ? <AlertOctagon className="w-5 h-5" /> : <AlertTriangle className="w-5 h-5" />}
                            Status: {isCritical ? "Over Budget" : "Budget Warning"}
                        </h3>

                        <div className="space-y-3 font-mono text-sm sm:text-base bg-white/50 p-4 rounded border border-black/5">
                            <div className="flex justify-between items-center border-b border-black/5 pb-2">
                                <span className="opacity-70">Total Spending:</span>
                                <span className="font-bold text-lg">₹{parseFloat(alert.spending).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                            </div>
                            <div className="flex justify-between items-center pt-2">
                                <span className="opacity-70">Budget Limit:</span>
                                <span className="font-medium">₹{parseFloat(alert.budgetLimit).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                            </div>
                        </div>
                    </div>

                    <p className="text-base leading-relaxed">
                        Please review your recent transactions and adjust your spending habits to stay on track. You can view detailed analytics on your dashboard.
                    </p>

                    <div className="pt-8 text-slate-600 border-t border-slate-100 mt-8">
                        <p>Regards,</p>
                        <p className="font-bold text-slate-900 mt-1">BudgetTracker Team</p>
                        <p className="text-xs text-slate-400 mt-4">This is a system generated email. Please do not reply.</p>
                    </div>
                </div>

                {/* Footer Actions */}
                <div className="bg-slate-50 p-4 border-t border-slate-200 flex justify-end gap-3">
                    <Button onClick={handleClose} size="lg" className="w-full sm:w-auto font-medium shadow-md">
                        Close Email
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
}
