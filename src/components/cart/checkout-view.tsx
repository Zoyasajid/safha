"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Banknote,
  CreditCard,
  Lock,
  ShieldCheck,
  Tag,
  X,
} from "lucide-react";
import { BookCover } from "@/components/books/book-cover";
import { useBooks } from "@/components/providers";
import { DeliveryNote } from "@/components/cart/cart-view";
import { Container } from "@/components/ui/container";
import { useStore } from "@/context/store-context";
import {
  applyCoupon,
  formatPKR,
  getBookById,
  isKarachi,
  shippingForCity,
} from "@/lib/books";
import { CITIES, SITE } from "@/lib/constants";
import type { Address, OnlinePaymentMethod, PaymentMethod } from "@/types";

export function CheckoutView() {
  const { cart, cartSubtotal, user, placeOrder } = useStore();
  const books = useBooks();
  const router = useRouter();
  const [city, setCity] = useState("Karachi");
  // "Other city" in the list lets the customer type one that is not listed.
  const [typingCity, setTypingCity] = useState(false);
  const [fullName, setFullName] = useState(user?.name ?? "");
  const [phone, setPhone] = useState("");
  const [emergencyPhone, setEmergencyPhone] = useState("");
  const [email, setEmail] = useState(user?.email ?? "");
  const [line1, setLine1] = useState("");
  const [payment, setPayment] = useState<PaymentMethod>("cod");
  const [onlinePayment, setOnlinePayment] =
    useState<OnlinePaymentMethod>("jazzcash");
  const [code, setCode] = useState("");
  const [applied, setApplied] = useState<{
    discount: number;
    label: string;
  } | null>(null);
  const [couponError, setCouponError] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const shipping = shippingForCity(city, cartSubtotal);
  const discount = applied?.discount ?? 0;
  const total = Math.max(0, cartSubtotal + shipping - discount);

  const items = useMemo(
    () =>
      cart
        .map((i) => {
          const book = getBookById(books, i.bookId);
          return book ? { ...i, book } : null;
        })
        .filter(Boolean),
    [books, cart],
  );

  if (!cart.length) {
    return (
      <Container className="py-24 text-center">
        <h1 className="font-serif text-4xl">Your cart is empty</h1>
        <p className="mt-3 text-ink-muted">
          Add a book or two to your cart before checking out.
        </p>
        <Link href="/categories" className="btn-primary mx-auto mt-8 w-fit">
          Browse books
        </Link>
      </Container>
    );
  }

  function updateField(
    field: string,
    setValue: (value: string) => void,
    value: string,
  ) {
    setValue(value);
    setErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  }

  function onApplyCoupon() {
    if (!code.trim()) {
      setCouponError("Enter a coupon code.");
      return;
    }
    const result = applyCoupon(code, cartSubtotal);
    if ("error" in result) {
      setApplied(null);
      setCouponError(result.error);
      return;
    }
    setCouponError("");
    setApplied({ discount: result.discount, label: result.coupon.code });
  }

  async function onPlace(e: React.FormEvent) {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (
      !/^[\p{L}][\p{L} .'-]*$/u.test(fullName.trim()) ||
      fullName.trim().length < 2
    ) {
      nextErrors.fullName = "Enter your full name (letters only).";
    }
    if (!/^03\d{9}$/.test(phone)) {
      nextErrors.phone = "Enter an 11-digit mobile number, e.g. 03001234567.";
    }
    if (emergencyPhone && !/^03\d{9}$/.test(emergencyPhone)) {
      nextErrors.emergencyPhone =
        "Enter an 11-digit mobile number, e.g. 03001234567.";
    }
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      nextErrors.email = "Enter a valid email address.";
    }
    if (line1.trim().length < 5) {
      nextErrors.line1 = "Enter your complete address.";
    }
    if (!/^[\p{L}][\p{L} .'-]{1,59}$/u.test(city.trim())) {
      nextErrors.city = "Enter your city name.";
    }
    setErrors(nextErrors);
    const firstError = Object.keys(nextErrors)[0];
    if (firstError) {
      const field = document.getElementById(`checkout-${firstError}`);
      field?.scrollIntoView({ behavior: "smooth", block: "center" });
      field?.focus({ preventScroll: true });
      return;
    }

    const address: Address = {
      id: `addr-${Date.now()}`,
      label: "Checkout",
      fullName: fullName.trim(),
      phone,
      ...(emergencyPhone ? { emergencyPhone } : {}),
      line1: line1.trim(),
      area: "",
      city: city.trim(),
      province: isKarachi(city) ? "Sindh" : "Pakistan",
      postalCode: "",
      isDefault: false,
    };
    setSubmitting(true);
    setSubmitError("");
    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: cart,
          address,
          customerEmail: email,
          paymentMethod: payment,
          ...(payment === "online"
            ? { onlinePaymentMethod: onlinePayment }
            : {}),
          couponCode: applied?.label,
        }),
      });
      const result = (await response.json()) as {
        order?: {
          id: string;
          createdAt: string;
          subtotal: number;
          shipping: number;
          discount: number;
          total: number;
          coupon?: string;
          paymentStatus: "pending" | "unpaid" | "paid";
        };
        error?: string;
      };
      if (!response.ok || !result.order) {
        throw new Error(result.error ?? "Unable to save your order.");
      }

      const order = {
        ...result.order,
        items: cart,
        paymentMethod: payment,
        ...(payment === "online" ? { onlinePaymentMethod: onlinePayment } : {}),
        customerEmail: email,
        status: "Processing" as const,
        address,
      };
      placeOrder(order);
      router.push(`/account/orders/${order.id}`);
    } catch (error) {
      setSubmitError(
        error instanceof Error ? error.message : "Unable to save your order.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Container className="py-10 sm:py-12">
      <Link
        href="/cart"
        className="inline-flex items-center gap-1.5 text-sm text-ink-muted transition hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to cart
      </Link>
      <div className="mt-4 grid gap-10 lg:grid-cols-[1fr_380px]">
        <form
          id="checkout-form"
          onSubmit={onPlace}
          noValidate
          className="space-y-6"
        >
          <div>
            <h1 className="font-serif text-4xl">Checkout</h1>
            <p className="mt-2 text-sm text-ink-muted">
              Ships from Shahrah-e-Faisal, Karachi. {SITE.karachiDelivery}
            </p>
          </div>
          <fieldset className="rounded-2xl border border-line bg-white/70 p-6">
            <legend className="flex items-center gap-3 font-serif text-2xl">
              <StepNumber n={1} />
              Contact &amp; delivery
            </legend>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Input
                id="checkout-fullName"
                autoComplete="name"
                placeholder="e.g. Ayesha Khan"
                label="Full name"
                value={fullName}
                onChange={(value) =>
                  updateField("fullName", setFullName, value)
                }
                required
                minLength={2}
                error={errors.fullName}
              />
              <Input
                id="checkout-phone"
                label="Mobile number"
                type="tel"
                inputMode="numeric"
                autoComplete="tel"
                placeholder="03001234567"
                maxLength={11}
                value={phone}
                onChange={(value) =>
                  updateField("phone", setPhone, digitsOnly(value))
                }
                required
                hint="We'll call or WhatsApp this number to confirm delivery."
                error={errors.phone}
              />
              <Input
                id="checkout-emergencyPhone"
                label="Alternate number (optional)"
                type="tel"
                inputMode="numeric"
                autoComplete="tel"
                placeholder="03001234567"
                maxLength={11}
                value={emergencyPhone}
                onChange={(value) =>
                  updateField(
                    "emergencyPhone",
                    setEmergencyPhone,
                    digitsOnly(value),
                  )
                }
                error={errors.emergencyPhone}
              />
              <Input
                id="checkout-email"
                autoComplete="email"
                inputMode="email"
                placeholder="you@example.com"
                hint="Your order confirmation will be sent here."
                label="Email"
                value={email}
                onChange={(value) => updateField("email", setEmail, value)}
                required
                type="email"
                error={errors.email}
              />
              <Input
                id="checkout-line1"
                autoComplete="street-address"
                placeholder="House / flat no., street, area"
                label="Full address"
                value={line1}
                onChange={(value) => updateField("line1", setLine1, value)}
                required
                minLength={5}
                className="sm:col-span-2"
                error={errors.line1}
              />
              <label className="text-sm">
                <span className="mb-1.5 block font-medium">City</span>
                <select
                  className="select"
                  autoComplete="address-level2"
                  value={typingCity ? "__other" : city}
                  onChange={(e) => {
                    const other = e.target.value === "__other";
                    setTypingCity(other);
                    updateField("city", setCity, other ? "" : e.target.value);
                  }}
                >
                  {CITIES.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                  <option value="__other">Other city (type below)</option>
                </select>
                {typingCity ? (
                  <input
                    id="checkout-city"
                    className={`select mt-2 ${errors.city ? "!border-red-500 bg-red-50/40" : ""}`}
                    autoComplete="address-level2"
                    placeholder="Type your city"
                    maxLength={60}
                    value={city}
                    onChange={(e) =>
                      updateField("city", setCity, e.target.value)
                    }
                    aria-label="City name"
                    aria-invalid={Boolean(errors.city)}
                    autoFocus
                    required
                  />
                ) : null}
                {errors.city ? (
                  <span className="mt-1.5 block text-xs text-red-700">
                    {errors.city}
                  </span>
                ) : null}
                <span className="mt-1.5 block text-xs text-ink-muted">
                  {isKarachi(city)
                  ? "Karachi delivery: Rs. 250, plus Rs. 50 per Rs. 1,000 of books."
                  : "Delivery outside Karachi: Rs. 300, plus Rs. 50 per Rs. 1,000 of books."}
                </span>
              </label>
            </div>
          </fieldset>
          <fieldset className="rounded-2xl border border-line bg-white/70 p-6">
            <legend className="flex items-center gap-3 font-serif text-2xl">
              <StepNumber n={2} />
              Payment
            </legend>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <PaymentOption
                checked={payment === "cod"}
                onSelect={() => setPayment("cod")}
                icon={<Banknote className="h-5 w-5" />}
                title="Cash on delivery"
                description="Pay in cash when your parcel arrives."
              />
              <PaymentOption
                checked={payment === "online"}
                onSelect={() => setPayment("online")}
                icon={<CreditCard className="h-5 w-5" />}
                title="Online payment"
                description="JazzCash, EasyPaisa or Visa / Mastercard."
              />
            </div>
            {payment === "online" ? (
              <div className="mt-4 rounded-xl border border-gold/50 bg-cream p-4">
                <label className="text-sm">
                  <span className="mb-1.5 block font-medium">
                    Choose online payment option
                  </span>
                  <select
                    className="select"
                    value={onlinePayment}
                    onChange={(e) =>
                      setOnlinePayment(e.target.value as OnlinePaymentMethod)
                    }
                  >
                    <option value="jazzcash">JazzCash</option>
                    <option value="easypaisa">EasyPaisa</option>
                    <option value="card">Visa / Mastercard</option>
                  </select>
                </label>
                <p className="mt-3 text-xs leading-relaxed text-ink-muted">
                  Place your order first. Our team will message you on WhatsApp
                  with payment details and confirm your payment.
                </p>
              </div>
            ) : null}
          </fieldset>
          {Object.keys(errors).length ? (
            <p
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
            >
              Please fix the highlighted fields above to continue.
            </p>
          ) : null}
          {submitError ? (
            <p
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
            >
              {submitError}
            </p>
          ) : null}
          <div>
            <button
              type="submit"
              className="btn-primary w-full !py-4 text-base sm:w-auto sm:min-w-72"
              disabled={submitting}
            >
              <Lock className="h-4 w-4" />
              {submitting
                ? "Placing your order…"
                : `Place order · ${formatPKR(total)}`}
            </button>
            <p className="mt-3 flex items-center gap-2 text-xs text-ink-muted">
              <ShieldCheck className="h-3.5 w-3.5 text-gold" />
              Your details are only used to deliver your order. Easy returns
              within 7 days.
            </p>
          </div>
        </form>
        <aside className="h-fit rounded-2xl border border-line bg-white p-6 lg:sticky lg:top-24">
          <h2 className="font-serif text-2xl">
            Order summary{" "}
            <span className="text-base text-ink-muted">
              ({items.reduce((n, i) => n + (i?.quantity ?? 0), 0)})
            </span>
          </h2>
          <ul className="mt-4 max-h-72 space-y-3 overflow-y-auto pr-1 text-sm">
            {items.map((i) =>
              i ? (
                <li key={i.bookId} className="flex items-center gap-3">
                  <div className="relative w-11 shrink-0">
                    <BookCover book={i.book} />
                    <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-ink px-1 text-[10px] font-semibold text-cream">
                      {i.quantity}
                    </span>
                  </div>
                  <span className="min-w-0 flex-1 truncate">
                    {i.book.title}
                  </span>
                  <span className="shrink-0">
                    {formatPKR(i.book.price * i.quantity)}
                  </span>
                </li>
              ) : null,
            )}
          </ul>
          {applied ? (
            <div className="mt-4 flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
              <span className="flex items-center gap-2">
                <Tag className="h-4 w-4" />
                <strong>{applied.label}</strong> applied
              </span>
              <button
                type="button"
                aria-label="Remove coupon"
                className="rounded-full p-1 hover:bg-emerald-100"
                onClick={() => {
                  setApplied(null);
                  setCode("");
                }}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <div className="mt-4 flex gap-2">
              <input
                value={code}
                onChange={(e) => {
                  setCode(e.target.value.toUpperCase());
                  setCouponError("");
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    onApplyCoupon();
                  }
                }}
                placeholder="Coupon code"
                aria-label="Coupon code"
                className="select uppercase placeholder:normal-case"
              />
              <button
                type="button"
                className="btn-ghost !px-4"
                onClick={onApplyCoupon}
              >
                Apply
              </button>
            </div>
          )}
          {/* <p className="mt-2 text-xs text-ink-muted">
          Try SAFHA10, KARACHI15, or WELCOME200.
        </p> */}
          {couponError ? (
            <p className="mt-2 text-xs text-red-700">{couponError}</p>
          ) : null}
          <dl className="mt-4 space-y-2 text-sm">
            <Row label="Subtotal" value={formatPKR(cartSubtotal)} />
            <Row
              label="Shipping"
              value={formatPKR(shipping)}
            />
            {discount ? (
              <Row label="Discount" value={`−${formatPKR(discount)}`} />
            ) : null}
            <Row label="Total" value={formatPKR(total)} strong />
          </dl>
          <DeliveryNote subtotal={cartSubtotal} />
          <button
            type="submit"
            form="checkout-form"
            className="btn-primary mt-5 hidden w-full lg:flex"
            disabled={submitting}
          >
            <Lock className="h-4 w-4" />
            {submitting ? "Placing your order…" : "Place order"}
          </button>
        </aside>
      </div>
    </Container>
  );
}

function Row({
  label,
  value,
  strong,
}: {
  label: string;
  value: string;
  strong?: boolean;
}) {
  return (
    <div
      className={`flex justify-between ${strong ? "border-t border-line pt-3 text-base font-medium" : ""}`}
    >
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

function digitsOnly(value: string) {
  return value.replace(/\D/g, "");
}

function StepNumber({ n }: { n: number }) {
  return (
    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-ink font-sans text-sm font-semibold text-cream">
      {n}
    </span>
  );
}

function PaymentOption({
  checked,
  onSelect,
  icon,
  title,
  description,
}: {
  checked: boolean;
  onSelect: () => void;
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <label
      className={`flex items-start gap-3 rounded-xl border p-4 transition ${
        checked
          ? "border-gold bg-cream ring-1 ring-gold"
          : "border-line bg-white hover:border-gold/60"
      }`}
    >
      <input
        type="radio"
        name="pay"
        checked={checked}
        onChange={onSelect}
        className="mt-1 accent-[#C4A35A]"
      />
      <span className="flex-1">
        <span className="flex items-center gap-2 font-medium">
          <span className="text-gold">{icon}</span>
          {title}
        </span>
        <span className="mt-0.5 block text-sm text-ink-muted">
          {description}
        </span>
      </span>
    </label>
  );
}

function Input({
  id,
  label,
  value,
  onChange,
  required,
  className = "",
  type = "text",
  minLength,
  maxLength,
  placeholder,
  autoComplete,
  inputMode,
  hint,
  error,
}: {
  id?: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  required?: boolean;
  className?: string;
  type?: string;
  minLength?: number;
  maxLength?: number;
  placeholder?: string;
  autoComplete?: string;
  inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"];
  hint?: string;
  error?: string;
}) {
  const messageId = id ? `${id}-message` : undefined;
  return (
    <label className={`text-sm ${className}`}>
      <span className="mb-1.5 block font-medium">
        {label}
        {required ? <span className="text-red-700"> *</span> : null}
      </span>
      <input
        id={id}
        className={`select ${error ? "!border-red-500 bg-red-50/40" : ""}`}
        value={value}
        type={type}
        required={required}
        minLength={minLength}
        maxLength={maxLength}
        placeholder={placeholder}
        autoComplete={autoComplete}
        inputMode={inputMode}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || hint ? messageId : undefined}
        onChange={(e) => onChange(e.target.value)}
      />
      {error ? (
        <p id={messageId} className="mt-1 text-xs text-red-700">
          {error}
        </p>
      ) : hint ? (
        <p id={messageId} className="mt-1 text-xs text-ink-muted">
          {hint}
        </p>
      ) : null}
    </label>
  );
}
