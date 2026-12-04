import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { privatePage } from "@/lib/seo";
// import { AuthForm } from "@/components/account/auth-form";

export const metadata: Metadata = privatePage("Register");

// Customer registration is switched off for now; see app/login/page.tsx.
export default function RegisterPage() {
  notFound();
  // return <AuthForm mode="register" />;
}
