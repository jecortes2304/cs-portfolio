import {authOptions} from "@/lib/auth/auth";
import {authSecret, decodeSessionToken} from "@/lib/auth/token";
import NextAuth from "next-auth";
import {NextRequest} from "next/server";

async function handler(request: NextRequest, context: {params: Promise<{nextauth: string[]}>}): Promise<Response> {
    const response: Response = await NextAuth(request, context, authOptions);
    const cookies = response.headers.getSetCookie();
    const sessionCookies = cookies.filter(cookie => /^(?:__Secure-)?next-auth\.session-token(?:\.\d+)?=/.test(cookie));
    const encodedToken = sessionCookies
        .sort((a, b) => a.split("=")[0].localeCompare(b.split("=")[0], undefined, {numeric: true}))
        .map(cookie => cookie.slice(cookie.indexOf("=") + 1).split(";")[0])
        .join("");
    if (encodedToken && authSecret) {
        const token = await decodeSessionToken({token: encodedToken, secret: authSecret});
        if (token?.expiresAt) {
            const expires = new Date(token.expiresAt * 1000).toUTCString();
            response.headers.delete("set-cookie");
            for (const cookie of cookies) {
                response.headers.append("set-cookie", sessionCookies.includes(cookie)
                    ? cookie.replace(/Expires=[^;]+/i, `Expires=${expires}`)
                    : cookie);
            }
        }
    }
    return response;
}

export {handler as GET, handler as POST};
