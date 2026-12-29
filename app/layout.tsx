import "./globals.css";
export const metadata = { title: "ANIGALAN", description: "Shop online at ANIGALAN" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return (<html lang="en"><body>
    <header><a href="/" className="logo">ANIGALAN</a><nav><a href="/#new">New arrivals</a><a href="/cart">Cart</a><a href="/track">Track order</a></nav></header>
    {children}
    <footer>© ANIGALAN</footer>
  </body></html>);
}
