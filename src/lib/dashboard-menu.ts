import {
  ArrowLeftRight,
  BadgeDollarSign,
  Boxes,
  Calculator,
  ChartColumn,
  ClipboardList,
  CreditCard,
  FileText,
  Handshake,
  History,
  ListChecks,
  Lock,
  Package,
  PackageCheck,
  RefreshCw,
  Scale,
  Settings,
  ShoppingCart,
  SlidersHorizontal,
  TrendingUp,
  Truck,
  Undo2,
  Users,
  Wallet,
  Warehouse,
  type LucideIcon,
} from "lucide-react";
import type { MemberRole } from "@/generated/prisma/enums";

export const ROLE_LABELS: Record<MemberRole, string> = {
  OWNER: "Owner",
  ADMIN: "Admin",
  INVENTORY_MANAGER: "Inventory manager",
  WAREHOUSE_MANAGER: "Warehouse manager",
  PROCUREMENT_OFFICER: "Procurement officer",
  SALES_MANAGER: "Sales manager",
  FINANCE_OFFICER: "Finance officer",
  VIEWER: "Viewer",
};

/** Each role has its own folder in app/(dash)/dashboard, and so its own address. */
const ROLE_FOLDERS: Record<MemberRole, string> = {
  OWNER: "owner",
  ADMIN: "admin",
  INVENTORY_MANAGER: "inventory-manager",
  WAREHOUSE_MANAGER: "warehouse-manager",
  PROCUREMENT_OFFICER: "procurement-officer",
  SALES_MANAGER: "sales-manager",
  FINANCE_OFFICER: "finance-officer",
  VIEWER: "viewer",
};

/** The role's home page, or one of its sections: "/dashboard/owner/products". */
export function dashboardPath(role: MemberRole, slug?: string) {
  const home = `/dashboard/${ROLE_FOLDERS[role]}`;
  return slug ? `${home}/${slug}` : home;
}

export type MenuItem = {
  /** Last part of the address: "products" opens /dashboard/owner/products for an owner. */
  slug: string;
  label: string;
  description: string;
  icon: LucideIcon;
  roles: MemberRole[];
};

type MenuGroup = { label: string; items: MenuItem[] };

/** They can open every working area. A viewer may only look, so check the role again before any change. */
const EVERY_AREA: MemberRole[] = ["OWNER", "ADMIN", "VIEWER"];

/** The one list of who can open what. The sidebar and the pages both read it, so they cannot disagree. */
const MENU: MenuGroup[] = [
  {
    label: "Inventory",
    items: [
      {
        slug: "products",
        label: "Products",
        description: "Items, categories, prices and units.",
        icon: Package,
        roles: [...EVERY_AREA, "INVENTORY_MANAGER", "WAREHOUSE_MANAGER", "PROCUREMENT_OFFICER", "SALES_MANAGER", "FINANCE_OFFICER"],
      },
      {
        slug: "stock",
        label: "Stock",
        description: "What you have, and in which warehouse.",
        icon: Boxes,
        roles: [...EVERY_AREA, "INVENTORY_MANAGER", "WAREHOUSE_MANAGER", "PROCUREMENT_OFFICER", "SALES_MANAGER", "FINANCE_OFFICER"],
      },
      {
        slug: "adjustments",
        label: "Adjustments",
        description: "Stock counts, corrections and damaged items.",
        icon: SlidersHorizontal,
        roles: [...EVERY_AREA, "INVENTORY_MANAGER"],
      },
      {
        slug: "reorder",
        label: "Reorder",
        description: "Items that are running low.",
        icon: RefreshCw,
        roles: [...EVERY_AREA, "INVENTORY_MANAGER", "PROCUREMENT_OFFICER"],
      },
      {
        slug: "counts",
        label: "Cycle counts",
        description: "Count what is really on the shelves.",
        icon: ListChecks,
        roles: [...EVERY_AREA, "INVENTORY_MANAGER", "WAREHOUSE_MANAGER"],
      },
      {
        slug: "insights",
        label: "Insights",
        description: "Fast, slow and aging stock.",
        icon: TrendingUp,
        roles: [...EVERY_AREA, "INVENTORY_MANAGER", "PROCUREMENT_OFFICER", "FINANCE_OFFICER"],
      },
    ],
  },
  {
    label: "Warehouse",
    items: [
      {
        slug: "warehouses",
        label: "Warehouses",
        description: "The places where you keep your stock.",
        icon: Warehouse,
        roles: [...EVERY_AREA, "INVENTORY_MANAGER", "WAREHOUSE_MANAGER"],
      },
      {
        slug: "transfers",
        label: "Transfers",
        description: "Stock moving between warehouses.",
        icon: ArrowLeftRight,
        roles: [...EVERY_AREA, "INVENTORY_MANAGER", "WAREHOUSE_MANAGER"],
      },
      {
        slug: "receiving",
        label: "Receiving",
        description: "Deliveries coming in from suppliers.",
        icon: PackageCheck,
        roles: [...EVERY_AREA, "WAREHOUSE_MANAGER", "PROCUREMENT_OFFICER"],
      },
      {
        slug: "dispatch",
        label: "Dispatch",
        description: "Orders to pick, pack and send.",
        icon: Truck,
        roles: [...EVERY_AREA, "WAREHOUSE_MANAGER", "SALES_MANAGER"],
      },
    ],
  },
  {
    label: "Purchasing",
    items: [
      {
        slug: "suppliers",
        label: "Suppliers",
        description: "The businesses you buy from.",
        icon: Handshake,
        roles: [...EVERY_AREA, "PROCUREMENT_OFFICER", "FINANCE_OFFICER"],
      },
      {
        slug: "requisitions",
        label: "Purchase requests",
        description: "What your team has asked to buy.",
        icon: ClipboardList,
        roles: [...EVERY_AREA, "PROCUREMENT_OFFICER"],
      },
      {
        slug: "quotations",
        label: "Quotations",
        description: "Supplier prices, side by side.",
        icon: Scale,
        roles: [...EVERY_AREA, "PROCUREMENT_OFFICER"],
      },
      {
        slug: "purchase-orders",
        label: "Purchase orders",
        description: "Orders placed with your suppliers.",
        icon: FileText,
        roles: [...EVERY_AREA, "PROCUREMENT_OFFICER", "FINANCE_OFFICER"],
      },
    ],
  },
  {
    label: "Sales",
    items: [
      {
        slug: "sales-orders",
        label: "Sales orders",
        description: "Orders from your customers.",
        icon: ShoppingCart,
        roles: [...EVERY_AREA, "SALES_MANAGER", "FINANCE_OFFICER"],
      },
      {
        slug: "reservations",
        label: "Reservations",
        description: "Stock held for an order.",
        icon: Lock,
        roles: [...EVERY_AREA, "SALES_MANAGER"],
      },
      {
        slug: "returns",
        label: "Returns",
        description: "Goods coming back, and going back.",
        icon: Undo2,
        roles: [...EVERY_AREA, "SALES_MANAGER", "WAREHOUSE_MANAGER", "PROCUREMENT_OFFICER"],
      },
    ],
  },
  {
    label: "Finance",
    items: [
      {
        slug: "valuation",
        label: "Stock value",
        description: "What your stock is worth.",
        icon: BadgeDollarSign,
        roles: [...EVERY_AREA, "FINANCE_OFFICER"],
      },
      {
        slug: "profit",
        label: "Costs and profit",
        description: "Cost of goods sold and gross profit.",
        icon: Calculator,
        roles: [...EVERY_AREA, "FINANCE_OFFICER"],
      },
      {
        slug: "payments",
        label: "Supplier payments",
        description: "What you have paid, and what you still owe.",
        icon: Wallet,
        roles: [...EVERY_AREA, "FINANCE_OFFICER"],
      },
      {
        slug: "reports",
        label: "Reports",
        description: "Stock, purchase, sales and finance reports.",
        icon: ChartColumn,
        roles: [...EVERY_AREA, "FINANCE_OFFICER"],
      },
    ],
  },
  {
    label: "Organization",
    items: [
      {
        slug: "members",
        label: "Members",
        description: "Your team and their roles.",
        icon: Users,
        roles: ["OWNER", "ADMIN"],
      },
      {
        slug: "audit",
        label: "Audit history",
        description: "Who changed what, and when.",
        icon: History,
        roles: EVERY_AREA,
      },
      {
        slug: "billing",
        label: "Billing",
        description: "Your plan and invoices.",
        icon: CreditCard,
        roles: ["OWNER"],
      },
      {
        slug: "settings",
        label: "Settings",
        description: "Name, brand color, currency and time zone.",
        icon: Settings,
        roles: ["OWNER", "ADMIN"],
      },
    ],
  },
];

/** The groups a role can open, without the sections a custom role hides. Groups with nothing in them are left out. */
export function menuFor(role: MemberRole, hidden: readonly string[] = []) {
  return MENU.map((group) => ({ ...group, items: group.items.filter((item) => item.roles.includes(role) && !hidden.includes(item.slug)) })).filter(
    (group) => group.items.length > 0,
  );
}

/** The name of the group a section belongs to, such as "Inventory" for "products". */
export const groupOf = (slug: string) => MENU.find((group) => group.items.some((item) => item.slug === slug))?.label;

export function findMenuItem(slug: string) {
  return MENU.flatMap((group) => group.items).find((item) => item.slug === slug);
}
