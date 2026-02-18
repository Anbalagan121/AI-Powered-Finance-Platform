"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import {
    SignedIn,
    SignedOut,
    UserButton,
    SignInButton,
} from "@clerk/nextjs";
import { Button } from "@/components/ui/button";
import { LayoutDashboard, PenBox } from "lucide-react";

import { ModeToggle } from "@/components/theme-toggle";

const Header = () => {
    const clerkKey = typeof process !== "undefined" ? process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY : undefined;
    const enableClerk = !!clerkKey && clerkKey.startsWith("pk_") && !clerkKey.includes("...");

    return (
        <header className="fixed top-0 left-0 w-full bg-white/80 backdrop-blur-md z-50 border-b dark:bg-background/80 dark:border-border">
            <nav className="flex items-center justify-between px-6 py-3">
                {/* Logo */}
                <Link href="/">
                    <Image
                        src="/logo.png"
                        alt="logo"
                        width={200}
                        height={60}
                        className="h-12 w-auto object-contain"
                        priority
                    />
                </Link>

                {/* Right Section */}
                <div className="flex items-center gap-4">
                    <ModeToggle />
                    {enableClerk ? (
                        <>
                            <SignedIn>
                                <Link href="/dashboard">
                                    <Button variant="outline" className="flex items-center gap-2">
                                        <LayoutDashboard size={18} />
                                        <span className="hidden md:inline">Dashboard</span>
                                    </Button>
                                </Link>

                                <Link href="/transaction/create">
                                    <Button className="flex items-center gap-2">
                                        <PenBox size={18} />
                                        <span className="hidden md:inline">Add Transaction</span>
                                    </Button>
                                </Link>
                            </SignedIn>

                            <SignedOut>
                                <SignInButton mode="modal" forceRedirectUrl="/dashboard">
                                    <Button variant="outline">Login</Button>
                                </SignInButton>
                            </SignedOut>

                            <SignedIn>
                                <UserButton />
                            </SignedIn>
                        </>
                    ) : (
                        // Clerk disabled fallback: basic links/buttons that do not depend on Clerk
                        <>
                            <Link href="/dashboard">
                                <Button variant="outline" className="flex items-center gap-2">
                                    <LayoutDashboard size={18} />
                                    <span className="hidden md:inline">Dashboard</span>
                                </Button>
                            </Link>

                            <Link href="/transaction/create">
                                <Button className="flex items-center gap-2">
                                    <PenBox size={18} />
                                    <span className="hidden md:inline">Add Transaction</span>
                                </Button>
                            </Link>

                            <Link href="/sign-in">
                                <Button variant="outline">Login</Button>
                            </Link>
                        </>
                    )}
                </div>
            </nav>
        </header>
    );
};

export default Header;
