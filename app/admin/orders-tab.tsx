"use client";
import { useEffect, useState, FormEvent } from "react";
import { db, inr } from "@/lib/db";
const statuses = ["Order Placed","Order Confirmed","Processing","Packed","Shipped","Out for Delivery","Delivered","Cancelled"];
export default function Orders({ onChange }: { onChange: () => void }) {
  const [orders, setOrders] = useState<any[]>([]);
  const [s, setS] = useState<any>(null);
  const [msg, setMsg] = useState("Loading…");
  async function load() {
    const { data: ok } = await db.rpc("is_admin");
    if (!ok) return setMsg("Sign in at /admin first.");
    setOrders((await db.from("orders").select("*").order("created_at", { ascending: false })).data ?? []);
    setS((await db.from("settings").select("*").single()).data); setMsg("");
  }
  useEffect(() => { load(); }, []);
  async function update(e: FormEvent<HTMLFormElement>, id: string) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const { error } = await db.rpc("set_status", { p_id: id, p_status: f.get("status"), p_tracking: f.get("tracking") });
    await load(); onChange(); setMsg(error ? error.message : "Saved.");
  }
  async function saveSettings(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const { error } = await db.from("settings").update({ shipping_fee: Number(f.get("fee")), free_above: Number(f.get("free")), cod_enabled: f.has("cod") }).eq("id", 1);
    setMsg(error ? error.message : "Saved.");
  }
  return <section><h2>Orders</h2><p role="status">{msg}</p>
    {s && <form onSubmit={saveSettings}><label>Shipping charge ₹<input name="fee" type="number" min="0" defaultValue={s.shipping_fee} /></label>
      <label>Free shipping above ₹ (0 = never)<input name="free" type="number" min="0" defaultValue={s.free_above} /></label>
      <label><input name="cod" type="checkbox" defaultChecked={s.cod_enabled} /> Cash on Delivery on</label><button>Save settings</button></form>}
    {orders.map(o => <form className="row" key={o.id} onSubmit={e => update(e, o.id)}>
      <b>{o.code}</b><em>{o.paid ? "PAID ONLINE" : o.method === "Online" ? "NOT PAID, do not ship" : "Cash on Delivery"}</em><span>{o.name}, {o.phone}, {o.address}, {o.pincode}. {o.items.map((i: any) => `${i.name} × ${i.qty}`).join(", ")}. {inr(o.total)}. {o.note}</span>
      <select name="status" defaultValue={o.status}>{statuses.map(x => <option key={x}>{x}</option>)}</select>
      <input name="tracking" placeholder="Tracking number" defaultValue={o.tracking ?? ""} /><button>Update</button></form>)}
  </section>;
}
