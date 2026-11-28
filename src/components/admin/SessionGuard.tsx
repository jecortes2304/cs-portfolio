"use client";

import {useSession} from "next-auth/react";
import {useLocale} from "next-intl";
import {ReactNode, useEffect} from "react";

export default function SessionGuard({children}: {children: ReactNode}) {
    const {data: session, status} = useSession();
    const locale = useLocale();

    useEffect(() => {
        const leave = () => window.location.replace(`/${locale}/admin/auth`);
        if (status === "unauthenticated") {
            leave();
            return;
        }
        if (!session) return;
        const remaining = Date.parse(session.expires) - Date.now();
        if (remaining <= 0) {
            leave();
            return;
        }
        const timeout = window.setTimeout(leave, remaining);
        return () => window.clearTimeout(timeout);
    }, [locale, session, status]);

    if (status !== "authenticated" || !session || Date.parse(session.expires) <= Date.now()) return null;
    return children;
}
