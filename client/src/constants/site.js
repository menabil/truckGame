/**
 * Global site configuration and metadata constants
 */
export const siteConfig = {
  name: "Truck Game",
  description: "A physics-based hill climb truck game built with Next.js and Matter.js.",
  url: process.env.SITE_URL || "http://localhost:3000",
  copyrightYear: 2026,
  ogImage: "https://example.com/og.jpg",
  navLinks: [
    { label: "Home", href: "/" },
    { label: "About", href: "/about" },
  ],
  links: {
    github: "https://github.com",
  },
};
