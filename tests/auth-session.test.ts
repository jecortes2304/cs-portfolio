import assert from "node:assert/strict";
import {test} from "node:test";
import {encode} from "next-auth/jwt";
import {decodeSessionToken, encodeSessionToken, SESSION_MAX_AGE} from "@/lib/auth/token";

const secret = "test-only-session-secret";

test("sessions expire exactly 24 hours after login without renewal", async () => {
    const originalNow = Date.now;
    const issuedAt = Math.floor(originalNow() / 1000);
    const expiresAt = issuedAt + SESSION_MAX_AGE;
    try {
        Date.now = () => issuedAt * 1000;
        const first = await encodeSessionToken({secret, token: {sub: "1", expiresAt}});
        assert.equal((await decodeSessionToken({secret, token: first}))?.exp, expiresAt);
        Date.now = () => (issuedAt + 12 * 3600) * 1000;
        const decoded = await decodeSessionToken({secret, token: first});
        assert.ok(decoded);
        const renewed = await encodeSessionToken({secret, token: decoded});
        assert.equal((await decodeSessionToken({secret, token: renewed}))?.exp, expiresAt);
        Date.now = () => (expiresAt - 1) * 1000;
        assert.ok(await decodeSessionToken({secret, token: renewed}));
        Date.now = () => expiresAt * 1000;
        assert.equal(await decodeSessionToken({secret, token: renewed}), null);
    } finally {
        Date.now = originalNow;
    }
});

test("legacy sessions and tampered tokens cannot authenticate", async () => {
    const legacy = await encode({secret, token: {sub: "1"}});
    assert.equal(await decodeSessionToken({secret, token: legacy}), null);
    const valid = await encodeSessionToken({secret, token: {sub: "1", expiresAt: Math.floor(Date.now() / 1000) + SESSION_MAX_AGE}});
    await assert.rejects(decodeSessionToken({secret: "wrong-secret", token: valid}));
    await assert.rejects(decodeSessionToken({secret, token: "invalid-cookie"}));
});
