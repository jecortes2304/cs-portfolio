import {redirect} from "next/navigation";
import LoginForm from "@/components/admin/LoginForm";
import {getAuthenticatedUser} from "@/lib/auth/sessionUtils";

export default async function LoginPage({params}: {params: Promise<{locale: string}>}) {
    const {locale} = await params;
    if (await getAuthenticatedUser()) redirect(`/${locale}/admin/dashboard`);
    return <LoginForm />;
}
