import RevealText from "@/components/home/RevealText";
import ScrollText from "@/components/home/ScrollText";

const KPIS = [
  { label: "Stock value", value: "৳4.82M", note: "FIFO, all warehouses", tone: "bg-green text-white ring-1 ring-inset ring-white/10" },
  { label: "Low-stock items", value: "14", note: "Reorder suggested", tone: "bg-yellow text-on-accent" },
  { label: "Expiring in 30 days", value: "9", note: "Batches to move first", tone: "bg-sand text-ink border border-line/60" },
  { label: "Open purchase orders", value: "23", note: "5 partially received", tone: "bg-lime text-on-accent" },
];

const STOCK = [
  { sku: "BEV-0142", name: "Mango juice 1L", warehouse: "Dhaka", available: 1240, reserved: 180, status: "Healthy" },
  { sku: "GRC-0307", name: "Basmati rice 5kg", warehouse: "Chattogram", available: 62, reserved: 40, status: "Low stock" },
  { sku: "PHR-0088", name: "Hand sanitiser 500ml", warehouse: "Dhaka", available: 410, reserved: 0, status: "Near expiry" },
  { sku: "HOM-0219", name: "LED bulb 12W", warehouse: "Sylhet", available: 0, reserved: 0, status: "Out of stock" },
  { sku: "ELC-0054", name: "Extension cord 3m", warehouse: "Chattogram", available: 875, reserved: 25, status: "Dead stock" },
];

const STATUS_TONE: Record<string, string> = {
  Healthy: "bg-green-100 text-green",
  "Low stock": "bg-yellow text-on-accent",
  "Near expiry": "bg-yellow-100 text-ink",
  "Out of stock": "bg-danger-100 text-danger",
  "Dead stock": "bg-mist text-ink",
};

const AGING = [
  { bucket: "0–30 days", share: 46 },
  { bucket: "31–60 days", share: 24 },
  { bucket: "61–90 days", share: 15 },
  { bucket: "91–180 days", share: 10 },
  { bucket: "180+ days", share: 5 },
];

const head = "border-b border-line py-3 pr-4 text-left text-base font-medium text-muted";
const cell = "border-b border-line py-4 pr-4";

export default function Dashboard() {
  return (
    <section id="dashboard" className="scroll-mt-20 px-10 py-28 max-md:px-4 max-md:py-16">
      <div className="grid grid-cols-12 items-end gap-x-4 gap-y-6">
        <RevealText as="h2" text="Your whole stock position on *one screen*" className="type-h2 col-span-7 max-md:col-span-12" />
        <ScrollText
          text="See what is available, reserved, running low, or about to expire in every warehouse, and act before it becomes a loss."
          className="col-span-4 col-start-9 max-md:col-span-12 max-md:col-start-1"
        />
      </div>

      <dl className="mt-14 grid grid-cols-4 gap-4 max-lg:grid-cols-2 max-md:mt-10">
        {KPIS.map((kpi) => (
          <div key={kpi.label} className={`flex flex-col rounded-2xl p-6 shadow-xs transition-[transform,box-shadow] duration-300 ease-ld hover:-translate-y-1 hover:shadow-md max-md:p-4 ${kpi.tone}`}>
            <dt className="type-h4">{kpi.label}</dt>
            <dd className="type-h2 mt-14 tabular-nums max-md:mt-10">{kpi.value}</dd>
            <dd className="mt-2 text-base opacity-85">{kpi.note}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-4 grid grid-cols-12 gap-4">
        <div className="col-span-8 overflow-x-auto rounded-2xl border border-line bg-surface p-8 shadow-xs transition-colors duration-300 max-lg:col-span-12 max-md:p-4">
          <table className="w-full border-collapse leading-tight whitespace-nowrap">
            <caption className="type-h4 mb-4 text-left">Stock by product</caption>
            <thead>
              <tr>
                <th scope="col" className={head}>Product</th>
                <th scope="col" className={`${head} max-md:hidden`}>Warehouse</th>
                <th scope="col" className={head}>Available</th>
                <th scope="col" className={`${head} max-md:hidden`}>Reserved</th>
                <th scope="col" className={head}>Status</th>
              </tr>
            </thead>
            <tbody>
              {STOCK.map((row) => (
                <tr key={row.sku} className="transition-colors duration-200 hover:bg-green-50/60">
                  <th scope="row" className={`${cell} text-left font-bold`}>
                    <span className="block whitespace-normal">{row.name}</span>
                    <span className="block text-base font-medium text-muted">{row.sku}</span>
                  </th>
                  <td className={`${cell} max-md:hidden`}>{row.warehouse}</td>
                  <td className={`${cell} tabular-nums`}>{row.available.toLocaleString("en-US")}</td>
                  <td className={`${cell} tabular-nums max-md:hidden`}>{row.reserved}</td>
                  <td className={cell}>
                    <span className={`inline-block shape-pill px-4 py-2 text-base leading-none font-bold ${STATUS_TONE[row.status]}`}>
                      {row.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="col-span-4 flex flex-col justify-between gap-8 rounded-2xl bg-forest p-8 text-white ring-1 ring-inset ring-white/10 max-lg:col-span-12 max-md:p-4">
          <h3 className="type-h3">Stock aging</h3>
          <ul className="flex flex-col gap-5">
            {AGING.map((row) => (
              <li key={row.bucket} className="leading-none">
                <span className="mb-2 flex justify-between gap-4">
                  <span>{row.bucket}</span>
                  <span>{row.share}%</span>
                </span>
                <span aria-hidden="true" className="block h-3 overflow-hidden rounded-full bg-white/20">
                  <span className="block h-full rounded-full bg-yellow" style={{ width: `${row.share}%` }} />
                </span>
              </li>
            ))}
          </ul>
          <p className="text-base text-white/75">Sample data for illustration.</p>
        </div>
      </div>
    </section>
  );
}
