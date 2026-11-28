import React from "react";
import SessionGuard from "@/components/admin/SessionGuard";
import {redirect} from "next/navigation";
import DrawerNavigation from "@/components/admin/DrawerNavigation";
import {getAuthenticatedUser} from "@/lib/auth/sessionUtils";

export default async function AdminLayout({children, params}: {
    children: React.ReactNode;
    params: Promise<{locale: string}>;
}) {
    const {locale} = await params;
    if (!await getAuthenticatedUser()) redirect(`/${locale}/admin/auth`);
    return <SessionGuard><DrawerNavigation>{children}</DrawerNavigation></SessionGuard>;
}
