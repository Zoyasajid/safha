import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { ContactForm } from "@/components/layout/contact-form";

export const metadata: Metadata = pageMetadata({
  title: "Contact Us",
  description:
    "Contact Safha bookshop on Shahrah-e-Faisal, Karachi. Call or WhatsApp +92 312 0258090 or email us about orders and book requests.",
  path: "/contact",
});

export default function ContactPage() {
  return <ContactForm />;
}
