import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { Container } from "@/components/ui/container";
import { SITE } from "@/lib/constants";
import { formatPKR, shippingForCity } from "@/lib/books";

export const metadata: Metadata = pageMetadata({
  title: "Shipping & Delivery Charges",
  description:
    "Safha delivery charges: from Rs. 250 in Karachi and Rs. 300 across Pakistan. Same-day delivery in Karachi and 2–5 days nationwide.",
  path: "/shipping",
});

export default function ShippingPage() {
  return (
    <Container className="max-w-3xl py-14">
      <h1 className="font-serif text-4xl">Shipping</h1>
      <div className="prose-safha mt-6 space-y-4 text-sm leading-relaxed text-ink-muted">
        <p>
          Safha ships from Shahrah-e-Faisal, Karachi. All prices are in
          Pakistani Rupees (PKR).
        </p>
        <h2 className="font-serif text-2xl text-ink">Delivery charges</h2>
        <p>
          Delivery is charged by the value of the books in your order, in
          slabs of Rs. 1,000:
        </p>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[360px] text-left text-sm">
            <thead>
              <tr className="border-b border-line text-ink">
                <th className="py-2 pr-4 font-medium">Order value</th>
                <th className="py-2 pr-4 font-medium">Karachi</th>
                <th className="py-2 font-medium">Other cities</th>
              </tr>
            </thead>
            <tbody>
              {[
                ["Under Rs. 1,000", 0],
                ["Rs. 1,000 – 1,999", 1000],
                ["Rs. 2,000 – 2,999", 2000],
                ["Rs. 3,000 – 3,999", 3000],
              ].map(([label, amount]) => (
                <tr key={label} className="border-b border-line/60">
                  <td className="py-2 pr-4">{label}</td>
                  <td className="py-2 pr-4">
                    {formatPKR(shippingForCity("Karachi", Number(amount)))}
                  </td>
                  <td className="py-2">
                    {formatPKR(shippingForCity("Lahore", Number(amount)))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          Every further Rs. 1,000 adds Rs. 50. {SITE.karachiDelivery}.{" "}
          {SITE.pakistanDelivery}.
        </p>
        <h2 className="font-serif text-2xl text-ink">Cash on Delivery</h2>
        <p>
          COD is available in Karachi, Lahore, Islamabad, and most major cities.
          Please keep the exact amount ready in PKR.
        </p>
      </div>
    </Container>
  );
}
