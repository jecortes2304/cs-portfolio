import {decode, encode, JWTDecodeParams, JWTEncodeParams} from "next-auth/jwt";

export const SESSION_MAX_AGE = 24 * 60 * 60;
export const authSecret = process.env.NEXTAUTH_SECRET ?? process.env.JWT_SECRET;

export async function encodeSessionToken(params: JWTEncodeParams) {
    const expiresAt = params.token?.expiresAt;
    if (typeof expiresAt !== "number" || !Number.isFinite(expiresAt)) {
        throw new Error("Invalid session expiration");
    }
    return encode({...params, maxAge: Math.max(0, expiresAt - Math.floor(Date.now() / 1000))});
}

export async function decodeSessionToken(params: JWTDecodeParams) {
    const token = await decode(params);
    if (!token || typeof token.expiresAt !== "number" || !Number.isFinite(token.expiresAt)
        || token.expiresAt <= Math.floor(Date.now() / 1000)) {
        return null;
    }
    return token;
}
