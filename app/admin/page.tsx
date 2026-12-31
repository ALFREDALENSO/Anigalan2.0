"use client";
import { useEffect, useState, FormEvent } from "react";
import Orders from "./orders-tab";
import { db, inr, Product } from "@/lib/db";

export default function Admin() {
  const [ok, setOk] = useState(false);
  const [items, setItems] = useState<Product[]>([]);
  const [edit, setEdit] = useState<Product | null>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState("products");
  const [fresh, setFresh] = useState(0);
  const count = async () => setFresh((await db.from("orders").select("id", { count: "exact", head: true }).eq("status", "Order Placed")).count ?? 0);
  useEffect(() => { if (!ok) return; count(); const t = setInterval(count, 60000); return () => clearInterval(t); }, [ok]);

  async function load() {
    const { data: admin } = await db.rpc("is_admin");
    setOk(!!admin);
    if (admin) setItems(((await db.from("products").select("*").order("created_at", { ascending: false })).data ?? []) as Product[]);
    return !!admin;
  }
  useEffect(() => { load(); }, []);

  async function login(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const { error } = await db.auth.signInWithPassword({ email: String(f.get("email")), password: String(f.get("password")) });
    if (error) return setMsg(error.message);
    setMsg((await load()) ? "" : "This account is not an admin.");
  }

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget, f = new FormData(form);
    const mrp = Number(f.get("mrp")), price = Number(f.get("price")), name = String(f.get("name")).trim();
    if (price > mrp) return setMsg("Selling price can’t be higher than the original price.");
    setBusy(true); setMsg("Saving…");
    try {
      const urls: string[] = [];
      for (const file of files) {
        const path = `${crypto.randomUUID()}.${file.name.split(".").pop()}`;
        const { error } = await db.storage.from("products").upload(path, file);
        if (error) throw error;
        urls.push(db.storage.from("products").getPublicUrl(path).data.publicUrl);
      }
      const row = { name, mrp, price, stock: Number(f.get("stock")), category: String(f.get("category")),
        description: String(f.get("description")), featured: f.has("featured"),
        images: urls.length ? urls : edit?.images ?? [] };
      const slug = `${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${crypto.randomUUID().slice(0, 6)}`;
      const { error } = edit ? await db.from("products").update(row).eq("id", edit.id)
        : await db.from("products").insert({ ...row, slug });
      if (error) throw error;
      form.reset(); setFiles([]); setEdit(null); setMsg("Product saved."); await load();
    } catch (err) { setMsg((err as { message: string }).message); }
    setBusy(false);
  }

  async function change(p: Product, remove = false) {
    if (remove && !window.confirm(`Delete ${p.name}?`)) return;
    const q = db.from("products");
    const { error } = remove ? await q.delete().eq("id", p.id) : await q.update({ visible: !p.visible }).eq("id", p.id);
    setMsg(error ? error.message : ""); load();
  }

  if (!ok) return (<main><h1>Admin sign in</h1><form onSubmit={login}>
    <input name="email" type="email" placeholder="Email" required />
    <input name="password" type="password" placeholder="Password" required />
    <button>Sign in</button><p>{msg}</p></form></main>);

  const menu = <div className="row">
    <button className={tab === "products" ? "" : "alt"} onClick={() => setTab("products")}>Products</button>
    <button className={tab === "orders" ? "" : "alt"} onClick={() => setTab("orders")}>Orders{fresh > 0 && ` (${fresh} new)`}</button>
    <button className="alt" onClick={async () => { await db.auth.signOut(); setOk(false); }}>Log out</button></div>;
  if (tab === "orders") return <main>{menu}<Orders onChange={count} /></main>;

  return (<main>{menu}
    <h1>{edit ? "Edit product" : "Add product"}</h1>
    <form key={edit?.id ?? "new"} onSubmit={save}>
      <input name="name" placeholder="Product name" defaultValue={edit?.name} required />
      <textarea name="description" placeholder="Description and specifications" rows={4} defaultValue={edit?.description} />
      <input name="category" placeholder="Category" defaultValue={edit?.category} />
      <input name="mrp" type="number" min="1" step="0.01" placeholder="Original price ₹" defaultValue={edit?.mrp} required />
      <input name="price" type="number" min="1" step="0.01" placeholder="Selling price ₹" defaultValue={edit?.price} required />
      <input name="stock" type="number" min="0" placeholder="Stock quantity" defaultValue={edit?.stock} required />
      <label><input name="featured" type="checkbox" defaultChecked={edit?.featured} /> Featured</label>
      <label>Photos (new photos replace old ones)<input type="file" accept="image/*" multiple onChange={e => setFiles(Array.from(e.target.files ?? []))} /></label>
      <div className="gallery">{files.map(f => <img key={f.name} src={URL.createObjectURL(f)} alt={f.name} style={{ width: 90 }} />)}</div>
      <button disabled={busy}>Save product</button>
      {edit && <button type="button" className="alt" onClick={() => setEdit(null)}>Cancel</button>}
      <p role="status">{msg}</p>
    </form>
    {items.map(p => (<div className="row" key={p.id}>
      <b style={{ flex: 1 }}>{p.name}</b><span>{inr(p.price)}, stock {p.stock}</span>
      <button onClick={() => { setEdit(p); setFiles([]); scrollTo(0, 0); }}>Edit</button>
      <button className="alt" onClick={() => change(p)}>{p.visible ? "Hide" : "Show"}</button>
      <button onClick={() => change(p, true)}>Delete</button>
    </div>))}
  </main>);
}
