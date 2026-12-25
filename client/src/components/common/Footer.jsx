import React from "react";
import Link from "next/link";
import { Container } from "@/components/ui/Container";
import { siteConfig } from "@/constants/site";

export const Footer = () => {
  return (
    <footer className="w-full border-t border-gray-200 bg-gray-50 py-8 dark:border-gray-800 dark:bg-zinc-950">
      <Container className="flex flex-col items-center justify-between gap-4 text-center sm:flex-row sm:text-left">
        <p className="text-sm text-gray-500 dark:text-gray-400">
          &copy; {siteConfig.copyrightYear} {siteConfig.name}. All rights reserved.
        </p>
        <div className="flex gap-6">
          {siteConfig.navLinks.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="text-xs text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-200"
            >
              {item.label}
            </Link>
          ))}
        </div>
      </Container>
    </footer>
  );
};
