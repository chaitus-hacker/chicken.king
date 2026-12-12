import type { Metadata, Viewport } from "next";
import "./globals.css";
import { CartProvider } from "@/lib/cart";
export const metadata: Metadata = {
  title: "Bismillah Fresh Chicken Center",
  description: "Fresh chicken delivery in Madinaguda, Hyderabad.",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, statusBarStyle: "default", title: "Bismillah Chicken" },
};
export const viewport: Viewport = { themeColor: "#9d1d28" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <CartProvider>{children}</CartProvider>
        <script dangerouslySetInnerHTML={{ __html: `if("serviceWorker" in navigator){window.addEventListener("load",()=>navigator.serviceWorker.register("/sw.js").catch(()=>{}))}` }} />
      </body>
    </html>
  );
}
