import type { Metadata } from "next";
import { privatePage } from "@/lib/seo";
import { AuthForm } from "@/components/account/auth-form";

export const metadata: Metadata = privatePage("Sign in");

export default function LoginPage() {
  return <AuthForm mode="login" />;
}
