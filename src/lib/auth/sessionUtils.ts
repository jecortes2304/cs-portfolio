import {getServerSession} from "next-auth";
import {UserRepository} from "@/lib/prisma/user.repository";
import {authOptions} from "@/lib/auth/auth";

const userRepository = new UserRepository();

export async function getAuthenticatedUser() {
    const session = await getServerSession(authOptions);
    if (!session?.user || Date.parse(session.expires) <= Date.now()) return null;
    const id = Number(session.user.id);
    if (!Number.isSafeInteger(id) || id <= 0) return null;
    return userRepository.findById(id);
}

export async function requireAuth() {
    const user = await getAuthenticatedUser();
    if (!user) {
        return {user: null, response: Response.json({success: false, message: "Unauthorized"}, {status: 401})};
    }
    return {user, response: null};
}
