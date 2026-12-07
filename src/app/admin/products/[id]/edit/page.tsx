import { AdminProductForm } from "@/components/admin/admin-product-form";
import { requireAdmin } from "@/lib/admin/auth";
import { db } from "@/lib/admin/cache";
import { notFound, redirect } from "next/navigation";

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const auth = await requireAdmin();
  if (!auth.ok) redirect("/admin/login");
  const { id } = await params;
  const [products, authors, categories] = await Promise.all([
    db.products(),
    db.authors(),
    db.categories(),
  ]);
  const product = products.find((item) => item.id === id);
  if (!product) notFound();
  return (
    <AdminProductForm
      product={product}
      authors={authors}
      categories={categories}
    />
  );
}
