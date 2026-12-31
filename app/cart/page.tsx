"use client";
import { useEffect, useState, FormEvent } from "react";
import { db, inr, Product } from "@/lib/db";
type Item = { id: string; qty: number };

export default function Cart() {
  const [cart, setCart] = useState<Item[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [s, setS] = useState({ shipping_fee: 0, free_above: 0, cod_enabled: true });
  const [ready, setReady] = useState(false);
  const [msg, setMsg] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => { (async () => {
    const saved: Item[] = JSON.parse(localStorage.getItem("cart") || "[]");
    const [a, b] = await Promise.all([db.from("products").select("*").eq("visible", true).in("id", saved.map(x => x.id)), db.from("settings").select("*").single()]);
    if (a.error || b.error) return setMsg("Couldn’t load your cart. Please refresh.");
    setProducts(a.data as Product[]); setS(b.data);
    setCart(saved.filter(x => a.data.some(p => p.id === x.id))); setReady(true);
  })(); }, []);

  function qty(id: string, n: number) {
    const next = cart.map(x => x.id === id ? { ...x, qty: Math.min(10, n) } : x).filter(x => x.qty > 0);
    setCart(next); localStorage.setItem("cart", JSON.stringify(next));
  }
  const find = (id: string) => products.find(p => p.id === id)!;
  const sub = cart.reduce((t, x) => t + find(x.id).price * x.qty, 0);
  const fee = s.free_above > 0 && sub >= s.free_above ? 0 : Number(s.shipping_fee);

  async function pay(order: string) {
    setMsg("Opening payment…");
    const post = (url: string, body: object) => fetch(url, { method: "POST", body: JSON.stringify(body) }).then(r => r.json());
    try {
      const w = window as any;
      if (!w.Razorpay) await new Promise((res, rej) => { const el = document.createElement("script"); el.src = "https://checkout.razorpay.com/v1/checkout.js"; el.onload = res; el.onerror = rej; document.body.appendChild(el); });
      const o = await post("/api/pay", { code: order });
      if (o.error) return setMsg(o.error);
      new w.Razorpay({ ...o, name: "ANIGALAN", handler: async (r: object) => {
        setMsg("Checking payment…");
        const v = await post("/api/verify", r);
        setMsg(v.paid ? "Payment received. Thank you!" : "Payment is being confirmed. Check Track order shortly.");
      } }).open();
      setMsg("Payment pending.");
    } catch { setMsg("Couldn’t open payment. Please try again."); }
  }

  async function order(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setMsg("");
    const online = (e.nativeEvent as SubmitEvent).submitter?.getAttribute("value") === "online";
    const c = Object.fromEntries(new FormData(e.currentTarget));
    const { data, error } = await db.rpc("place_order", { c, cart });
    setBusy(false);
    if (error) return setMsg(error.message);
    localStorage.removeItem("cart"); setCode(data);
    if (online) pay(data);
    else { setMsg("Pay in cash on delivery."); fetch("/api/notify", { method: "POST", body: JSON.stringify({ code: data }) }); }
  }

  if (code) return <main><h1>Order placed</h1><p>Your order ID is <b>{code}</b>. Save it to track your order.</p><p role="status">{msg}</p>
    {!/cash|received|confirmed/.test(msg) && <button onClick={() => pay(code)}>Pay now</button>}</main>;
  if (!ready) return <main><p>{msg || "Loading your cart…"}</p></main>;
  if (!cart.length) return <main><h1>Your cart is empty</h1><a className="btn" href="/">Shop now</a></main>;
  return (<main><h1>Your cart</h1>
    {cart.map(x => <div className="row" key={x.id}><b style={{ flex: 1 }}>{find(x.id).name}</b>
      <button onClick={() => qty(x.id, x.qty - 1)} aria-label="Less">−</button>{x.qty}
      <button onClick={() => qty(x.id, x.qty + 1)} aria-label="More">+</button><span>{inr(find(x.id).price * x.qty)}</span></div>)}
    <p>Subtotal {inr(sub)}<br />Shipping {inr(fee)}<br /><b>Total {inr(sub + fee)}</b></p>
    {s.cod_enabled ? <form onSubmit={order}>
      <input name="name" placeholder="Full name" required />
      <input name="phone" type="tel" pattern="[6-9][0-9]{9}" placeholder="10-digit mobile number" required />
      <input name="email" type="email" placeholder="Email" required />
      <textarea name="address" minLength={10} placeholder="House number, street, city, state" required />
      <input name="pincode" pattern="[1-9][0-9]{5}" placeholder="PIN code" required />
      <input name="note" placeholder="Delivery instructions (optional)" />
      <button disabled={busy}>Place order (Cash on Delivery)</button>
      {process.env.NEXT_PUBLIC_ONLINE_PAY === "1" && <button className="alt" value="online" disabled={busy}>Pay online (UPI, cards, net banking)</button>}<p role="alert">{msg}</p>
    </form> : <p>Ordering is paused right now.</p>}
  </main>);
}
