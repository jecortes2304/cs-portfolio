import {NextAuthOptions} from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import {UserRepository} from "@/lib/prisma/user.repository";
import {authSecret, decodeSessionToken, encodeSessionToken, SESSION_MAX_AGE} from "@/lib/auth/token";

const userRepository = new UserRepository();

export const authOptions: NextAuthOptions = {
    session: {strategy: "jwt", maxAge: SESSION_MAX_AGE},
    jwt: {maxAge: SESSION_MAX_AGE, encode: encodeSessionToken, decode: decodeSessionToken},
    providers: [
        CredentialsProvider({
            name: "Credentials",
            id: "domain-login",
            credentials: {
                username: {label: "Email or Username", type: "text"},
                password: {label: "Password", type: "password"},
            },
            async authorize(credentials) {
                const {success, user} = await userRepository.validateCred(credentials?.username, credentials?.password);
                if (!success || !user) return null;
                return {
                    id: String(user.id),
                    email: user.email,
                    name: `${user.name} ${user.lastname}`.trim(),
                    roleId: user.roleId ?? null,
                };
            },
        }),
    ],
    callbacks: {
        async jwt({token, user}) {
            if (user) {
                token.sub = user.id;
                token.email = user.email;
                token.name = user.name;
                token.roleId = user.roleId ?? null;
                token.expiresAt = Math.floor(Date.now() / 1000) + SESSION_MAX_AGE;
            }
            return token;
        },
        async session({session, token}) {
            if (!token.sub || typeof token.expiresAt !== "number") throw new Error("Invalid session");
            session.user.id = token.sub;
            session.user.email = token.email;
            session.user.name = token.name;
            session.user.roleId = token.roleId ?? null;
            session.expires = new Date(token.expiresAt * 1000).toISOString();
            return session;
        },
    },
    secret: authSecret,
    pages: {signIn: "/en/admin/auth"},
};
