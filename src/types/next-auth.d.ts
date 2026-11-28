import {DefaultSession} from "next-auth";

 declare module "next-auth" {
    interface User {
        roleId?: number | null;
    }
    interface Session {
        user: DefaultSession["user"] & {id: string; roleId: number | null};
    }
}

declare module "next-auth/jwt" {
    interface JWT {
        roleId?: number | null;
        expiresAt?: number;
    }
}
