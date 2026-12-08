import type { Metadata, Viewport } from "next";
import Image from "next/image";
import Link from "next/link";
import { Header } from "@/components/header";
import { CatalogOverlays } from "@/components/catalog-overlays";
import "./globals.css";

export const viewport: Viewport = { themeColor: "#100e18", colorScheme: "dark" };

export const metadata: Metadata = {
  metadataBase: new URL("https://milocinema.com"),
  title: { default: "MiloCinema — Find your next film", template: "%s | MiloCinema" },
  description: "Discover movies and TV shows, watch trailers, and save titles to your list.",
  icons: { icon: [{ url: "/brand/favicon.ico" }, { url: "/brand/favicon.svg", type: "image/svg+xml" }], apple: "/brand/apple-touch-icon.png" },
  manifest: "/brand/site.webmanifest",
  openGraph: { siteName: "MiloCinema", images: [{ url: "/brand/social-preview.png", width: 1200, height: 630 }] },
  twitter: { card: "summary_large_image", images: ["/brand/social-preview.png"] },
};

export default function Layout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en">
    <body>
      <CatalogOverlays>
      <a className="skip-link" href="#main">Skip to content</a>
      <Header />
      <main id="main">{children}</main>
      <footer className="site-footer">
        <div className="shell footer-inner">
          <Link href="/" aria-label="MiloCinema home"><Image src="/brand/horizontal-dark.svg" width={145} height={35} alt="MiloCinema" /></Link>
          <div className="footer-copy">
            <p>An independent movie and TV discovery project.</p>
            <p className="footer-developer">Developed by <a href="https://miketanaquin.netlify.app/" target="_blank" rel="noopener">Mike Tanaquin</a></p>
          </div>
          <Link href="/credits">Credits</Link>
        </div>
      </footer>
      </CatalogOverlays>
    </body>
  </html>;
}
