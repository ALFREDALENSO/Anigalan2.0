"use client";
import { useEffect, useState, FormEvent } from "react";
import { db } from "@/lib/db";

export default function Reviews({ id }: { id: string }) {
  const [list, setList] = useState<any[]>([]);
  const [msg, setMsg] = useState("");
  const load = async () => setList((await db.from("reviews").select("*").eq("product_id", id).order("created_at", { ascending: false })).data ?? []);
  useEffect(() => { load(); }, [id]);
  async function send(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget, f = new FormData(form);
    if (!(await db.auth.getSession()).data.session) return setMsg("Log in under Account to write a review.");
    const { error } = await db.from("reviews").insert({ product_id: id, name: f.get("name"), rating: Number(f.get("rating")), body: f.get("body") });
    if (error) return setMsg(error.code === "23505" ? "You’ve already reviewed this." : "Only customers whose order was delivered can review this product.");
    form.reset(); setMsg("Thank you for your review."); load();
  }
  const avg = list.reduce((t, r) => t + r.rating, 0) / list.length;
  return <section><h2>Reviews</h2>
    <p>{list.length ? `★ ${avg.toFixed(1)} from ${list.length} review(s)` : "No reviews yet."}</p>
    {list.map(r => <div className="row" key={r.id}><span>{"★".repeat(r.rating)} <b>{r.name}</b> (Verified purchase)<br />{r.body}</span></div>)}
    <form onSubmit={send}><input name="name" placeholder="Your name" maxLength={60} required />
      <select name="rating" aria-label="Rating">{[5,4,3,2,1].map(n => <option key={n} value={n}>{n} stars</option>)}</select>
      <textarea name="body" maxLength={1000} placeholder="Your review" /><button>Post review</button><p role="status">{msg}</p></form>
  </section>;
}
