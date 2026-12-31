import { admin, razorpay } from "@/lib/server";
export async function POST(req: Request) {
  const { code } = await req.json();
  const db = admin();
  const { data: o } = await db.from("orders").select("*").eq("code", String(code)).maybeSingle();
  if (!o || o.paid || o.status === "Cancelled") return Response.json({ error: "This order can’t be paid." }, { status: 400 });
  let id = o.rzp_order_id;
  if (!id) {
    const r = await razorpay("orders", { amount: Math.round(Number(o.total) * 100), currency: "INR", receipt: o.code });
    if (!r.id) return Response.json({ error: "Couldn’t start payment. Try again." }, { status: 502 });
    id = r.id;
    const { error } = await db.from("orders").update({ rzp_order_id: id, method: "Online" }).eq("id", o.id);
    if (error) return Response.json({ error: "Couldn’t start payment. Try again." }, { status: 500 });
  }
  return Response.json({ key: process.env.RAZORPAY_KEY_ID, order_id: id, prefill: { name: o.name, email: o.email, contact: o.phone } });
}
