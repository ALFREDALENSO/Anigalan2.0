import { createClient } from "@supabase/supabase-js";
export const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
export type Product = { id: string; slug: string; name: string; description: string; category: string;
  mrp: number; price: number; stock: number; images: string[]; featured: boolean; visible: boolean };
export const inr = (n: number) => "₹" + Number(n).toLocaleString("en-IN");
export const off = (p: Product) => Math.round((1 - p.price / p.mrp) * 100);
