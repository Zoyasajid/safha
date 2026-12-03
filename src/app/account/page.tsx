import type { Metadata } from "next";
import { privatePage } from "@/lib/seo";
import { AccountHome } from "@/components/account/account-views";

export const metadata: Metadata = privatePage("Account");

export default function AccountPage() {
  return <AccountHome />;
}
