import { confirm, signed } from "@/lib/server";
export async function POST(req: Request) {
  const raw = await req.text();
  if (!signed(raw, req.headers.get("x-razorpay-signature") ?? "", process.env.RAZORPAY_WEBHOOK_SECRET)) return new Response("bad signature", { status: 400 });
  const e = JSON.parse(raw);
  if (e.event === "order.paid") await confirm(e.payload.order.entity.id);
  return new Response("ok");
}
