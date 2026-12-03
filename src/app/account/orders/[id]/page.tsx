import type { Metadata } from "next";
import { privatePage } from "@/lib/seo";
import { OrderDetail } from "@/components/account/account-views";

export const metadata: Metadata = privatePage("Order");

type Props = { params: Promise<{ id: string }> };

export default async function OrderPage({ params }: Props) {
  const { id } = await params;
  return <OrderDetail id={id} />;
}
