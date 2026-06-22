import { Logo } from "./Logo";

const COLUMNS = [
  {
    title: "Shop",
    links: [
      { label: "Collar Tags", href: "#shop" },
      { label: "Keychains", href: "#shop" },
      { label: "Necklaces", href: "#shop" },
      { label: "Bracelets", href: "#shop" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About", href: "#about" },
      { label: "Reviews", href: "#reviews" },
      { label: "FAQ", href: "#faq" },
      { label: "Manage Order", href: "#" },
    ],
  },
  {
    title: "Support",
    links: [
      { label: "hello@tailtelier.com", href: "mailto:hello@tailtelier.com" },
      { label: "Shipping & Returns", href: "#" },
      { label: "Track Order", href: "#" },
      { label: "Contact", href: "#" },
    ],
  },
];

export function Footer() {
  return (
    <footer className="footer">
      <div className="container footer-grid">
        <div className="footer-brand">
          <a href="#top" className="brand">
            <Logo size={26} />
            <span className="brand-name">Tailtelier</span>
          </a>
          <p>
            Handcrafted pet keepsakes, engraved in solid metal and made to be
            carried forever.
          </p>
        </div>
        {COLUMNS.map((col) => (
          <div className="footer-col" key={col.title}>
            <h4>{col.title}</h4>
            <ul>
              {col.links.map((link) => (
                <li key={link.label}>
                  <a href={link.href}>{link.label}</a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="container footer-bottom">
        <span>© 2026 Tailtelier. Made by hand, with love.</span>
        <div className="footer-legal">
          <a href="#">Privacy</a>
          <a href="#">Terms</a>
        </div>
      </div>
    </footer>
  );
}
