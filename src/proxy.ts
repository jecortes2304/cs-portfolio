import createMiddleware from "next-intl/middleware";
import {getToken} from "next-auth/jwt";
import {NextRequest, NextResponse} from "next/server";
import {authSecret, decodeSessionToken} from "@/lib/auth/token";

const localize = createMiddleware({locales: ["en", "es"], defaultLocale: "en", localeDetection: true});

export default async function proxy(request: NextRequest) {
    const match = request.nextUrl.pathname.match(/^\/(en|es)\/admin(?:\/(.*))?$/);
    if (match && match[2] !== "auth") {
        const token = await getToken({req: request, secret: authSecret, decode: decodeSessionToken});
        if (!token?.sub) return NextResponse.redirect(new URL(`/${match[1]}/admin/auth`, request.url));
    }
    return localize(request);
}

export const config = {matcher: ["/", "/(en|es)/:path*"]};
