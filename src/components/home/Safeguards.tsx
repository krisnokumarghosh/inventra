import RevealText from "@/components/home/RevealText";
import ScrollText from "@/components/home/ScrollText";
import Tilt from "@/components/ui/Tilt";

const SAFEGUARDS = [
  { title: "Tenant isolation", desc: "Each organization sees only its own data, enforced on the server.", tone: "bg-yellow text-on-accent", degrees: -4 },
  { title: "Role-based access", desc: "Permissions are checked on every action, not just hidden in the screen.", tone: "bg-green text-white ring-1 ring-inset ring-white/10", degrees: 3 },
  { title: "Audit trail", desc: "Critical stock and admin actions record who did what, and when.", tone: "bg-sand text-ink border border-line/60", degrees: -3 },
];

/** Three leaning colour cards. */
export default function Safeguards() {
  return (
    <section className="overflow-hidden px-10 py-28 max-md:px-4 max-md:py-16">
      <div className="flex items-end justify-between gap-6 max-md:flex-col max-md:items-start">
        <RevealText as="h2" text="What you can *count on*" className="type-h2" />
        <ScrollText text="Your stock data is your business. These three things protect it." className="max-w-sm" />
      </div>

      <div className="mt-20 grid grid-cols-3 gap-6 pb-6 max-md:mt-12 max-md:grid-cols-1 max-md:gap-8 max-md:px-2">
        {SAFEGUARDS.map(({ title, desc, tone, degrees }, i) => (
          <Tilt key={title} degrees={degrees} delay={i * 0.1} className={`flex min-h-88 flex-col justify-between gap-10 rounded-2xl p-7 shadow-md max-md:min-h-52 ${tone}`}>
            <div className="flex items-start justify-between gap-4">
              <h3 className="type-h3">{title}</h3>
              <span aria-hidden="true" className="type-h4 opacity-50 tabular-nums">
                0{i + 1}
              </span>
            </div>
            <p className="max-w-xs">{desc}</p>
          </Tilt>
        ))}
      </div>
    </section>
  );
}
