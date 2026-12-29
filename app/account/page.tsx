"use client";
import { useEffect, useState, FormEvent } from "react";
import { db, inr } from "@/lib/db";

export default function Account() {
  const [email, setEmail] = useState("");
  const [orders, setOrders] = useState<any[]>([]);
  const [msg, setMsg] = useState("");
  async function load() {
    const { data } = await db.auth.getSession();
    const user = data.session?.user;
    setEmail(user?.email ?? "");
    if (!user) return;
    const r = await db.from("orders").select("*").eq("user_id", user.id).order("created_at", { ascending: false });
    if (r.error) setMsg("Couldn’t load your orders.");
    setOrders(r.data ?? []);
  }
  useEffect(() => { load(); }, []);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const c = { email: String(f.get("email")), password: String(f.get("password")) };
    const signup = (e.nativeEvent as SubmitEvent).submitter?.getAttribute("value") === "new";
    const { data, error } = signup ? await db.auth.signUp(c) : await db.auth.signInWithPassword(c);
    setMsg(error ? error.message : signup && !data.session ? "Check your email to confirm your account." : "");
    load();
  }
  if (!email) return <main><h1>Your account</h1><form onSubmit={submit}>
    <input name="email" type="email" placeholder="Email" required />
    <input name="password" type="password" minLength={8} placeholder="Password (8+ characters)" required />
    <button value="in">Log in</button><button value="new" className="alt">Create account</button>
    <p role="status">{msg}</p></form></main>;
  return <main><h1>My orders</h1><p>{email} <button onClick={async () => { await db.auth.signOut(); setOrders([]); load(); }}>Log out</button></p>
    <p>{msg}</p>{!orders.length && <p>No orders yet. Orders placed while logged in appear here.</p>}
    {orders.map(o => <div className="row" key={o.id}><b>{o.code}</b>
      <span>{new Date(o.created_at).toLocaleDateString("en-IN")}. {o.items.map((i: any) => `${i.name} × ${i.qty}`).join(", ")}. {inr(o.total)} (delivery {inr(o.shipping)}). {o.status}. {o.tracking}</span></div>)}
  </main>;
}
