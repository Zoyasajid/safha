import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { privatePage } from "@/lib/seo";
// import { AuthForm } from "@/components/account/auth-form";

export const metadata: Metadata = privatePage("Sign in");

// Customer sign-in is switched off for now (admin login at /admin/login is
// separate and unaffected). To bring it back, restore the line below and the
// import above, and uncomment the account links in the header and account page.
export default function LoginPage() {
  notFound();
  // return <AuthForm mode="login" />;
}
