import { redirect } from "next/navigation";
import { connectDB } from "@/lib/db";
import { getStaffSession } from "@/lib/auth";
import { MenuCategory, MenuItem } from "@/models";
import MenuManager from "@/components/admin/MenuManager";

export const dynamic = "force-dynamic";

export default async function MenuPage() {
  const session = await getStaffSession();
  if (!session) redirect("/admin/login");

  await connectDB();

  const [categories, items] = await Promise.all([
    MenuCategory.find({ restaurantId: session.restaurantId }).sort({ sortOrder: 1 }).lean(),
    MenuItem.find({ restaurantId: session.restaurantId }).sort({ sortOrder: 1 }).lean(),
  ]);

  const plainCategories = (categories as unknown as Record<string, unknown>[]).map((c) => ({
    _id: String(c._id),
    name: String(c.name ?? ""),
    displayOrder: Number(c.sortOrder ?? 0),
    isActive: Boolean(c.isActive ?? true),
  }));

  const plainItems = (items as unknown as Record<string, unknown>[]).map((m) => ({
    _id: String(m._id),
    name: String(m.name ?? ""),
    description: String(m.description ?? ""),
    basePrice: Number(m.price ?? 0),
    categoryId: String(m.categoryId),
    isAvailable: Boolean(m.isAvailable ?? true),
    isVegetarian: Boolean(m.isVeg ?? false),
    isVegan: Boolean(Array.isArray(m.dietaryTags) && m.dietaryTags.includes("Vegan")),
    imageUrl: (m.imageUrl as string) ?? undefined,
    dietaryTags: (m.dietaryTags as string[]) ?? [],
  }));

  return (
    <MenuManager
      categories={plainCategories}
      items={plainItems}
    />
  );
}
