import { confirm, signed } from "@/lib/server";
export async function POST(req: Request) {
  const b = await req.json();
  if (!signed(`${b.razorpay_order_id}|${b.razorpay_payment_id}`, String(b.razorpay_signature), process.env.RAZORPAY_KEY_SECRET))
    return Response.json({ paid: false }, { status: 400 });
  return Response.json({ paid: await confirm(b.razorpay_order_id) });
}
