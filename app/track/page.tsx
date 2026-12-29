"use client";
import { useState, FormEvent } from "react";
import { db, inr } from "@/lib/db";
export default function Track() {
  const [msg, setMsg] = useState("");
  async function find(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const { data, error } = await db.rpc("track_order", { p_code: f.get("code"), p_phone: f.get("phone") });
    setMsg(error ? "Couldn’t check right now. Try again." : !data ? "No order matches these details." : `${data.status}. Total ${inr(data.total)}. ${data.tracking ? "Courier tracking: " + data.tracking : ""}`);
  }
  return <main><h1>Track your order</h1><form onSubmit={find}><input name="code" placeholder="Order ID" required /><input name="phone" type="tel" placeholder="Mobile number" required /><button>Track order</button><p role="status">{msg}</p></form></main>;
}
