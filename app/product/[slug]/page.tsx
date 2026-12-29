import { notFound } from "next/navigation";
import Buy from "./buy";
import { db, inr, off, Product } from "@/lib/db";
export const dynamic = "force-dynamic";
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { data } = await db.from("products").select("*").eq("slug", slug).eq("visible", true).maybeSingle();
  if (!data) notFound();
  const p = data as Product;
  return (<main>
    <div className="gallery">{p.images.map(src => <img key={src} src={src} alt={p.name} />)}</div>
    <h1>{p.name}</h1>
    <p><b>{inr(p.price)}</b>{off(p) > 0 && <><s>{inr(p.mrp)}</s><em>{off(p)}% off</em></>}</p>
    <p>{p.stock > 0 ? "In stock" : "Sold out"}</p>
    <p style={{ whiteSpace: "pre-line" }}>{p.description}</p>
    {p.stock > 0 && <Buy id={p.id} />}
  </main>);
}
