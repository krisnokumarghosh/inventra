import RevealText from "@/components/home/RevealText";

const KPIS = [
  { label: "Stock value", value: "৳4.82M", note: "FIFO, all warehouses", tone: "bg-teal-100" },
  { label: "Low-stock items", value: "14", note: "Reorder suggested", tone: "bg-goldenrod-100" },
  { label: "Expiring in 30 days", value: "9", note: "Batches to move first", tone: "bg-crimson-100" },
  { label: "Open purchase orders", value: "23", note: "5 partially received", tone: "bg-plum-100" },
];

const STOCK = [
  { sku: "BEV-0142", name: "Mango juice 1L", warehouse: "Dhaka", available: 1240, reserved: 180, status: "Healthy" },
  { sku: "GRC-0307", name: "Basmati rice 5kg", warehouse: "Chattogram", available: 62, reserved: 40, status: "Low stock" },
  { sku: "PHR-0088", name: "Hand sanitiser 500ml", warehouse: "Dhaka", available: 410, reserved: 0, status: "Near expiry" },
  { sku: "HOM-0219", name: "LED bulb 12W", warehouse: "Sylhet", available: 0, reserved: 0, status: "Out of stock" },
  { sku: "ELC-0054", name: "Extension cord 3m", warehouse: "Chattogram", available: 875, reserved: 25, status: "Dead stock" },
];

const STATUS_TONE: Record<string, string> = {
  Healthy: "bg-teal-100",
  "Low stock": "bg-goldenrod-200",
  "Near expiry": "bg-pumpkin-200",
  "Out of stock": "bg-crimson-200",
  "Dead stock": "bg-plum-200",
};

const AGING = [
  { bucket: "0–30 days", share: 46 },
  { bucket: "31–60 days", share: 24 },
  { bucket: "61–90 days", share: 15 },
  { bucket: "91–180 days", share: 10 },
  { bucket: "180+ days", share: 5 },
];

const head = "border-b border-ink py-3 pr-4 text-left text-base font-medium text-muted uppercase";
const cell = "border-b border-ink py-4 pr-4";

export default function Dashboard() {
  return (
    <section id="dashboard" className="px-6 py-30 max-md:px-4 max-md:py-16">
      <div className="grid grid-cols-12 items-start gap-x-4 gap-y-6">
        <RevealText
          as="h2"
          text="Your whole stock position on one screen."
          className="type-h2 col-span-5 m-0 font-normal max-md:col-span-12"
        />
        <RevealText
          text="See what is available, reserved, running low, or about to expire in every warehouse, and act before it becomes a loss."
          className="type-large col-span-5 col-start-8 m-0 max-md:col-span-12 max-md:col-start-1"
        />
      </div>

      <dl className="mt-20 mb-0 grid grid-cols-4 gap-4 max-lg:grid-cols-2 max-md:mt-10">
        {KPIS.map((kpi) => (
          <div key={kpi.label} className={`flex flex-col gap-6 p-6 max-md:p-4 ${kpi.tone}`}>
            <dt className="text-base font-medium uppercase">{kpi.label}</dt>
            <dd className="type-h2 m-0">{kpi.value}</dd>
            <dd className="m-0 text-[1.125rem] leading-tight">{kpi.note}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-4 grid grid-cols-12 gap-4">
        <div className="col-span-8 overflow-x-auto border border-ink p-6 max-lg:col-span-12 max-md:p-4">
          <table className="w-full border-collapse text-[1.125rem] leading-tight whitespace-nowrap">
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
                <tr key={row.sku}>
                  <th scope="row" className={`${cell} text-left font-normal`}>
                    <span className="block whitespace-normal">{row.name}</span>
                    <span className="block text-base text-muted">{row.sku}</span>
                  </th>
                  <td className={`${cell} max-md:hidden`}>{row.warehouse}</td>
                  <td className={cell}>{row.available.toLocaleString("en-US")}</td>
                  <td className={`${cell} max-md:hidden`}>{row.reserved}</td>
                  <td className={cell}>
                    <span className={`inline-block px-3 py-2 text-base leading-none ${STATUS_TONE[row.status]}`}>
                      {row.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="col-span-4 flex flex-col justify-between gap-8 bg-ink p-6 text-white max-lg:col-span-12 max-md:p-4">
          <h3 className="type-h4 m-0 font-normal">Stock aging</h3>
          <ul className="m-0 flex list-none flex-col gap-5 p-0">
            {AGING.map((row) => (
              <li key={row.bucket} className="text-[1.125rem] leading-none">
                <span className="mb-2 flex justify-between gap-4">
                  <span>{row.bucket}</span>
                  <span>{row.share}%</span>
                </span>
                <span aria-hidden="true" className="block h-3 bg-white/15">
                  <span className="block h-full bg-goldenrod" style={{ width: `${row.share}%` }} />
                </span>
              </li>
            ))}
          </ul>
          <p className="m-0 text-base text-muted-dark">Sample data for illustration.</p>
        </div>
      </div>
    </section>
  );
}
