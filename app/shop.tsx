"use client";
import { useState } from "react";
import { inr, off, Product } from "@/lib/db";

export default function Shop({ items }: { items: Product[] }) {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const [sort, setSort] = useState("new");
  const key = (p: Product) => p.category.trim().toLowerCase();
  const cats = [...new Map(items.filter(p => key(p)).map(p => [key(p), p.category.trim()]))];
  const shown = items.filter(p => (!cat || key(p) === cat) && p.name.toLowerCase().includes(q.toLowerCase()));
  if (sort !== "new") shown.sort((a, b) => sort === "low" ? a.price - b.price : b.price - a.price);
  return <section id="shop"><h2>Shop all</h2>
    <div className="row">
      <input type="search" placeholder="Search products" value={q} onChange={e => setQ(e.target.value)} />
      <select aria-label="Category" value={cat} onChange={e => setCat(e.target.value)}><option value="">All categories</option>{cats.map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
      <select aria-label="Sort" value={sort} onChange={e => setSort(e.target.value)}><option value="new">Newest</option><option value="low">Price: low to high</option><option value="high">Price: high to low</option></select>
    </div>
    {!shown.length && <p>No products match.</p>}
    <div className="grid">{shown.map(p => <a className="card" key={p.id} href={`/product/${p.slug}`}>
      {p.images[0] ? <img src={p.images[0]} alt={p.name} loading="lazy" /> : <div className="ph" />}
      <div>{p.name}</div><b>{inr(p.price)}</b>{off(p) > 0 && <><s>{inr(p.mrp)}</s><em>{off(p)}% off</em></>}</a>)}</div>
  </section>;
}
