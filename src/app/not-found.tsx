import Link from "next/link";

export default function NotFound() {
  return <div className="shell interior"><h1>Page not found</h1><p className="page-intro">We couldn’t find the page you requested.</p><Link className="button primary" href="/">Back to Home</Link></div>;
}
