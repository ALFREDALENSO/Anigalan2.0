import { admin, mail } from "@/lib/server";
export async function POST(req: Request) {
  const { code } = await req.json();
  const { data } = await admin().from("orders").update({ notified: true }).eq("code", String(code)).eq("notified", false).eq("method", "COD").select().maybeSingle();
  if (data) await mail(data);
  return Response.json({});
}
