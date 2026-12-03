import type { Metadata } from "next";
import { privatePage } from "@/lib/seo";
import { AuthForm } from "@/components/account/auth-form";

export const metadata: Metadata = privatePage("Register");

export default function RegisterPage() {
  return <AuthForm mode="register" />;
}
