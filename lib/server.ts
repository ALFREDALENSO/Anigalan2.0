import "server-only";
import { createClient } from "@supabase/supabase-js";
import { createHmac, timingSafeEqual } from "crypto";

export const admin = () => createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });

export function signed(data: string, signature: string, secret?: string) {
  if (!secret) return false;
  const a = Buffer.from(createHmac("sha256", secret).update(data).digest("hex")), b = Buffer.from(signature);
  return a.length === b.length && timingSafeEqual(a, b);
}
export const razorpay = (path: string, body?: object) => fetch("https://api.razorpay.com/v1/" + path, {
  method: body ? "POST" : "GET", cache: "no-store", body: body && JSON.stringify(body),
  headers: { "Content-Type": "application/json", Authorization: "Basic " + Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString("base64") },
}).then(r => r.json());

export async function mail(o: any) {
  if (!process.env.RESEND_API_KEY) return;
  const text = `Order ${o.code}\n${o.items.map((i: any) => `${i.name} x ${i.qty}`).join("\n")}\nTotal ₹${o.total} (${o.paid ? "paid online" : "Cash on Delivery"})`;
  const send = (to: string, subject: string, body: string) => fetch("https://api.resend.com/emails", {
    method: "POST", headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: process.env.EMAIL_FROM || "onboarding@resend.dev", to, subject, text: body }),
  }).then(async r => { if (!r.ok) console.error(await r.text()); }).catch(console.error);
  if (process.env.ADMIN_EMAIL) await send(process.env.ADMIN_EMAIL, `New order ${o.code}`, `${text}\n${o.name}, ${o.phone}\n${o.address}, ${o.pincode}`);
  if (process.env.EMAIL_FROM) await send(o.email, `Your ANIGALAN order ${o.code}`, `Thank you for your order.\n\n${text}`);
}

// Asks Razorpay itself whether the money arrived; marks paid and emails only once
export async function confirm(rzpId: string) {
  const r = await razorpay(`orders/${encodeURIComponent(rzpId)}`);
  if (r.status !== "paid") return false;
  const { data, error } = await admin().from("orders").update({ paid: true }).eq("rzp_order_id", rzpId).eq("paid", false).select().maybeSingle();
  if (error) throw error;
  if (data) await mail(data);
  return true;
}
