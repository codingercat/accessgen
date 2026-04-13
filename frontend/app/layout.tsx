import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "@/components/layout/Providers";
import { Toaster } from "react-hot-toast";
export const metadata: Metadata = {
  title: "AccessGen",
  description: "Multi-provider accessibility content generation",
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <Providers>
          {children}
          <Toaster position="bottom-right" toastOptions={{
            style: { background:"var(--bg-elevated)", color:"var(--text)", border:"1px solid var(--border)", borderRadius:"8px", fontSize:"0.875rem" }
          }} />
        </Providers>
      </body>
    </html>
  );
}
