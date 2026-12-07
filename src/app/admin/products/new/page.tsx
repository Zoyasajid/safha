import { AdminProductForm } from "@/components/admin/admin-product-form";
import { emptyProduct } from "@/lib/admin/products";
import { requireAdmin } from "@/lib/admin/auth";
import { db } from "@/lib/admin/cache";
import { redirect } from "next/navigation";

export default async function NewProductPage() {
  const auth = await requireAdmin();
  if (!auth.ok) redirect("/admin/login");
  const [categories, authors] = await Promise.all([
    db.categories(),
    db.authors(),
  ]);
  const now = new Date().toISOString();
  return (
    <AdminProductForm
      product={emptyProduct("new-product", now)}
      authors={authors}
      categories={categories}
    />
  );
}
