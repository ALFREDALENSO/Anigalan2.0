"use client";
export default function Buy({ id }: { id: string }) {
  function add() {
    const cart: { id: string; qty: number }[] = JSON.parse(localStorage.getItem("cart") || "[]");
    const item = cart.find(x => x.id === id);
    if (item) item.qty = Math.min(10, item.qty + 1); else cart.push({ id, qty: 1 });
    localStorage.setItem("cart", JSON.stringify(cart));
    location.href = "/cart";
  }
  return <div className="buybar"><button onClick={add}>Add to cart</button></div>;
}
