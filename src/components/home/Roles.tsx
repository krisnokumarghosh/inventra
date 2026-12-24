import RevealText from "@/components/home/RevealText";

const ROLES = [
  { role: "Inventory manager", does: "Manages products, stock levels, adjustments, and reorder suggestions." },
  { role: "Warehouse manager", does: "Runs bins, receiving, transfers, picking, and dispatch." },
  { role: "Procurement officer", does: "Handles suppliers, requisitions, quotations, and purchase orders." },
  { role: "Sales manager", does: "Takes sales orders, reserves stock, and tracks fulfillment." },
  { role: "Finance officer", does: "Reviews FIFO and weighted average cost, COGS, payables, and profit." },
  { role: "Viewer / auditor", does: "Reads records and audit history without changing anything." },
];

const SAFEGUARDS = [
  { title: "Tenant isolation", desc: "Each organization sees only its own data, enforced on the server." },
  { title: "Role-based access", desc: "Permissions are checked on every action, not just hidden in the screen." },
  { title: "Audit trail", desc: "Critical stock and admin actions record who did what, and when." },
];

export default function Roles() {
  return (
    <section id="roles" className="px-6 py-30 max-md:px-4 max-md:py-16">
      <RevealText as="h2" text="The right access for every role." className="type-h2 m-0 mb-12 font-normal max-md:mb-8" />

      <ul className="m-0 list-none border-t border-ink p-0">
        {ROLES.map(({ role, does }) => (
          <li key={role} className="grid grid-cols-12 gap-x-4 gap-y-3 border-b border-ink py-8 max-md:py-6">
            <h3 className="type-h3 col-span-5 m-0 font-normal max-md:col-span-12">{role}</h3>
            <p className="type-large col-span-6 col-start-7 m-0 max-md:col-span-12 max-md:col-start-1">{does}</p>
          </li>
        ))}
      </ul>

      <div className="mt-4 grid grid-cols-3 gap-4 max-md:grid-cols-1">
        {SAFEGUARDS.map(({ title, desc }) => (
          <div key={title} className="flex flex-col gap-6 bg-ink p-8 text-white max-md:p-6">
            <h3 className="type-h4 m-0 font-normal">{title}</h3>
            <p className="m-0 text-[1.375rem] leading-[1.3]">{desc}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
