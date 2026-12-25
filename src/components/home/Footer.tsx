import { Link } from "@heroui/react";
import { GetStartedLink, LoginLink } from "@/components/home/AccountLinks";
import Newsletter from "@/components/home/Newsletter";
import Socials from "@/components/home/Socials";
import Wordmark from "@/components/ui/Wordmark";

const COLUMNS = [
  {
    heading: "Modules",
    links: [
      { label: "Inventory & stock ledger", href: "/#modules" },
      { label: "Procurement & suppliers", href: "/#modules" },
      { label: "Sales & fulfillment", href: "/#modules" },
      { label: "Warehouses & transfers", href: "/#modules" },
      { label: "Finance & valuation", href: "/#modules" },
      { label: "Intelligence & reports", href: "/#modules" },
    ],
  },
  {
    heading: "Who it’s for",
    links: [
      { label: "Retailers", href: "/#modules" },
      { label: "Distributors", href: "/#modules" },
      { label: "Wholesalers", href: "/#modules" },
      { label: "Multi-warehouse teams", href: "/#modules" },
      { label: "Finance & audit", href: "/#roles" },
    ],
  },
  {
    heading: "Company",
    links: [
      { label: "Dashboard", href: "/#dashboard" },
      { label: "How it works", href: "/#workflow" },
      { label: "Plans & pricing", href: "/#plans" },
      { label: "Customers", href: "/#customers" },
      { label: "Contact us", href: "/#demo" },
    ],
  },
  {
    heading: "Resources",
    links: [
      { label: "Help center", href: "#top" },
      { label: "API documentation", href: "#top" },
      { label: "Security", href: "/#roles" },
      { label: "System status", href: "#top" },
    ],
  },
];

const linkClass = "h-auto w-fit rounded-sm text-base font-medium text-ink no-underline transition-colors duration-200 hover:text-green hover:underline";

export default function Footer() {
  return (
    <footer className="px-10 pt-20 pb-8 max-md:px-4 max-md:pt-12">
      <div className="flex items-end justify-between gap-10 max-lg:flex-col max-lg:items-start">
        <Wordmark className="h-28 text-green max-lg:h-auto max-lg:w-full" />
        <div>
          <p className="mb-4 text-base">Follow us:</p>
          <Socials />
        </div>
      </div>

      <div className="mt-16 flex justify-between gap-x-10 gap-y-12 max-lg:flex-col max-md:mt-12">
        <div className="grid grid-cols-4 gap-x-12 gap-y-10 max-md:grid-cols-2 max-md:gap-x-4">
          {COLUMNS.map(({ heading, links }) => (
            <div key={heading}>
              <h2 className="mb-4 font-bold">{heading}</h2>
              <ul className="flex flex-col gap-2">
                {links.map((link) => (
                  <li key={link.label}>
                    <Link href={link.href} className={linkClass}>
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="flex w-full max-w-sm flex-col gap-8">
          <div className="flex flex-wrap gap-3">
            <GetStartedLink tone="dark" />
            <LoginLink tone="yellow" />
          </div>
          <Newsletter />
        </div>
      </div>

      <div className="mt-20 flex flex-wrap items-center justify-between gap-4 border-t border-green pt-8 text-base max-md:mt-12">
        <span>© 2026 Inventra. All rights reserved.</span>
        <div className="flex flex-wrap gap-x-6 gap-y-2">
          {["Privacy policy", "Terms of service", "Cookie settings"].map((label) => (
            <Link key={label} href="#top" className={linkClass}>
              {label}
            </Link>
          ))}
        </div>
      </div>
    </footer>
  );
}
