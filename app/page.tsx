import Shop from "./shop";
import { db, inr, off, Product } from "@/lib/db";
export const dynamic = "force-dynamic";

function Section({ id, title, items }: { id: string; title: string; items: Product[] }) {
  if (!items.length) return null;
  return (<section id={id}><h2>{title}</h2><div className="grid">{items.map(p => (
    <a className="card" key={p.id} href={`/product/${p.slug}`}>
      {p.images[0] ? <img src={p.images[0]} alt={p.name} loading="lazy" /> : <div className="ph" />}
      <div>{p.name}</div><b>{inr(p.price)}</b>
      {off(p) > 0 && <><s>{inr(p.mrp)}</s><em>{off(p)}% off</em></>}
    </a>))}</div></section>);
}

export default async function Home() {
  const { data, error } = await db.from("products").select("*").eq("visible", true).order("created_at", { ascending: false });
  const all = (data ?? []) as Product[];
  return (<main>
    <div className="hero"><h1>Something lovely, picked for you</h1><a className="btn" href="#new">Shop now</a></div>
    {error && <p>Products couldn’t be loaded. Please refresh.</p>}
    {!error && !all.length && <p id="new">New products are on the way.</p>}
    <Section id="new" title="New arrivals" items={all.slice(0, 8)} />
    <Section id="featured" title="Featured" items={all.filter(p => p.featured)} />
    {all.length > 0 && <Shop items={all} />}
  </main>);
}
