import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import {
  Cormorant_Garamond,
  Noto_Nastaliq_Urdu,
  Outfit,
} from "next/font/google";
import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";
import { Providers } from "@/components/providers";
import { JsonLd } from "@/components/seo/json-ld";
import { getAuthors, getBooks } from "@/lib/catalog";
import { SITE } from "@/lib/constants";
import { DEFAULT_OG_IMAGE, isSiteIndexingEnabled, SITE_URL } from "@/lib/seo";
import "./globals.css";
import { WhatsAppButton } from "@/components/layout/whatsapp-button";

const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin"],
});

const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const nastaliq = Noto_Nastaliq_Urdu({
  variable: "--font-nastaliq",
  subsets: ["arabic"],
  weight: ["400", "700"],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Safha | Bookshop in Karachi | Urdu & English Books",
    template: "%s | Safha Bookshop Karachi",
  },
  description: SITE.description,
  applicationName: SITE.name,
  keywords: [
    "Safha",
    "bookshop Karachi",
    "book shop in Karachi",
    "Urdu books",
    "Urdu novels",
    "English books Pakistan",
    "buy books in Pakistan",
    "Umera Ahmed novels",
    "Nemrah Ahmed novels",
    "cash on delivery books",
  ],
  category: "books",
  openGraph: {
    siteName: SITE.name,
    title: "Safha | Bookshop in Karachi | Urdu & English Books",
    description: SITE.description,
    locale: "en_PK",
    type: "website",
    images: [DEFAULT_OG_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: "Safha | Bookshop in Karachi",
    description: SITE.description,
    images: [DEFAULT_OG_IMAGE.url],
  },
  robots: isSiteIndexingEnabled()
    ? {
        index: true,
        follow: true,
        googleBot: {
          index: true,
          follow: true,
          "max-image-preview": "large",
          "max-snippet": -1,
        },
      }
    : { index: false, follow: false },
  // Search Console / Bing Webmaster ownership, set in the hosting env.
  verification: {
    ...(process.env.GOOGLE_SITE_VERIFICATION
      ? { google: process.env.GOOGLE_SITE_VERIFICATION }
      : {}),
    ...(process.env.BING_SITE_VERIFICATION
      ? { other: { "msvalidate.01": process.env.BING_SITE_VERIFICATION } }
      : {}),
  },
  formatDetection: { telephone: false, email: false, address: false },
};

export const viewport: Viewport = {
  themeColor: "#f7f1e8",
};

const storeJsonLd = [
  {
    "@context": "https://schema.org",
    "@type": "BookStore",
    "@id": `${SITE_URL}/#store`,
    name: SITE.name,
    alternateName: SITE.nameUrdu,
    description: SITE.description,
    url: SITE_URL,
    logo: `${SITE_URL}/og-image.png`,
    image: `${SITE_URL}/og-image.png`,
    email: SITE.email,
    telephone: SITE.phone,
    priceRange: "Rs. 300 – Rs. 2,500",
    currenciesAccepted: "PKR",
    paymentAccepted: "Cash, JazzCash, EasyPaisa, Credit Card",
    address: {
      "@type": "PostalAddress",
      streetAddress: "Shahrah-e-Faisal",
      addressLocality: "Karachi",
      addressRegion: "Sindh",
      addressCountry: "PK",
    },
    areaServed: { "@type": "Country", name: "Pakistan" },
    openingHoursSpecification: {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: [
        "Monday",
        "Tuesday",
        "Wednesday",
        "Thursday",
        "Friday",
        "Saturday",
      ],
      opens: "10:00",
      closes: "19:00",
    },
    sameAs: [SITE.instagram, SITE.facebook],
  },
  {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${SITE_URL}/#website`,
    name: SITE.name,
    url: SITE_URL,
    inLanguage: ["en", "ur"],
    publisher: { "@id": `${SITE_URL}/#store` },
    potentialAction: {
      "@type": "SearchAction",
      target: `${SITE_URL}/search?q={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  },
];

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const isAdmin = (await headers()).get("x-admin-route") === "1";
  // The shop's books and authors, for the cart, wishlist and search on every
  // page. Both come from the server cache, not a Firestore read per visit.
  const [books, authors] = isAdmin
    ? [[], []]
    : await Promise.all([getBooks(), getAuthors().catch(() => [])]);
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${outfit.variable} ${cormorant.variable} ${nastaliq.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-cream font-sans text-ink">
        {!isAdmin && <JsonLd data={storeJsonLd} />}
        <Providers books={books} authors={authors}>
          {!isAdmin && <Header />}
          <main className="flex-1">{children}</main>
          {!isAdmin && <Footer />}
          {!isAdmin && <WhatsAppButton />}
        </Providers>
      </body>
    </html>
  );
}
