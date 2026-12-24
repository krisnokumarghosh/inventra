import type { ReactNode } from "react";

function StockArt() {
  return (
    <svg viewBox="0 0 600 520" fill="none" aria-hidden="true">
      <rect x="64" y="78" width="472" height="372" rx="8" stroke="#fff" strokeOpacity=".4" strokeWidth="2" />
      <path d="M64 170h472M64 262h472M64 354h472M221 78v372M379 78v372" stroke="#fff" strokeOpacity=".35" strokeWidth="2" />
      <rect x="88" y="102" width="110" height="46" rx="3" fill="#fff" opacity=".92" />
      <rect x="88" y="102" width="16" height="46" fill="#eec01b" />
      <path d="M232 108h120M232 124h82M232 140h100" stroke="#fff" strokeWidth="6" strokeLinecap="square" opacity=".75" />
      <rect x="398" y="100" width="114" height="50" rx="3" fill="#055e74" stroke="#fff" strokeWidth="2" />
      <path d="M424 125h62M455 110v30" stroke="#fff" strokeWidth="4" />
      <circle cx="146" cy="216" r="42" fill="#eec01b" />
      <path d="M146 190v52M120 216h52" stroke="#1e1c1d" strokeWidth="6" />
      <rect x="240" y="184" width="112" height="56" rx="3" fill="#fff" opacity=".15" stroke="#fff" strokeWidth="2" />
      <path d="M262 204h68M262 220h44" stroke="#fff" strokeWidth="5" opacity=".8" />
      <rect x="404" y="186" width="104" height="48" rx="24" fill="#fff" />
      <path d="M430 210h52M456 194v32" stroke="#00768e" strokeWidth="4" />
      <rect x="92" y="288" width="102" height="48" rx="3" fill="#fff" opacity=".16" stroke="#fff" strokeWidth="2" />
      <path d="m96 296 47 26 47-26M143 322v28" stroke="#fff" strokeWidth="3" opacity=".8" />
      <rect x="238" y="282" width="120" height="60" rx="4" fill="#fff" />
      <path d="M266 304h64M266 320h42" stroke="#1e1c1d" strokeWidth="5" />
      <circle cx="452" cy="310" r="34" fill="#f15832" />
      <path d="M436 310h32M452 294v32" stroke="#fff" strokeWidth="5" />
      <rect x="92" y="380" width="120" height="46" rx="3" fill="#fff" opacity=".2" />
      <rect x="236" y="380" width="122" height="46" rx="3" fill="#fff" opacity=".2" />
      <rect x="382" y="378" width="130" height="50" rx="25" fill="#eec01b" />
      <path d="M414 402h66" stroke="#1e1c1d" strokeWidth="5" />
      <path d="M64 474h472" stroke="#fff" strokeWidth="2" strokeDasharray="6 8" opacity=".5" />
      <circle cx="40" cy="48" r="22" fill="#fff" />
      <path d="M32 48h16M40 40v16" stroke="#00768e" strokeWidth="3.5" />
    </svg>
  );
}

function ProcurementArt() {
  return (
    <svg viewBox="0 0 600 520" fill="none" aria-hidden="true">
      <rect x="56" y="62" width="252" height="340" rx="6" fill="#fff" opacity=".94" />
      <path d="M84 108h132" stroke="#6c376a" strokeWidth="10" />
      <path d="M84 146h196M84 174h196M84 202h128" stroke="#6c376a" strokeOpacity=".45" strokeWidth="4" />
      <path d="M84 240h196M84 262h196" stroke="#6c376a" strokeOpacity=".2" strokeWidth="2" />
      {[292, 328, 364].map((y, i) => (
        <g key={i}>
          <circle cx="96" cy={y} r="10" fill={i < 2 ? "#eec01b" : "#fff"} stroke="#6c376a" strokeWidth="2.5" />
          {i < 2 && <path d={`m91 ${y} 4 4 7-8`} stroke="#1e1c1d" strokeWidth="2.5" />}
          <path d={`M120 ${y}h${i === 2 ? 100 : 140}`} stroke="#6c376a" strokeOpacity=".55" strokeWidth="5" />
        </g>
      ))}
      <path d="M330 396c46 0 54-42 94-42s58 30 100 18" stroke="#fff" strokeWidth="3" strokeDasharray="8 9" opacity=".8" />
      <rect x="342" y="300" width="146" height="80" rx="5" fill="#fff" />
      <path d="M342 336h146" stroke="#6c376a" strokeOpacity=".25" strokeWidth="3" />
      <rect x="488" y="318" width="66" height="62" rx="5" fill="#f15832" />
      <path d="M504 334h26v30h-26z" fill="#fff" opacity=".85" />
      <circle cx="378" cy="392" r="20" fill="#1e1c1d" stroke="#fff" strokeWidth="4" />
      <circle cx="378" cy="392" r="6" fill="#fff" />
      <circle cx="514" cy="392" r="20" fill="#1e1c1d" stroke="#fff" strokeWidth="4" />
      <circle cx="514" cy="392" r="6" fill="#fff" />
      <rect x="404" y="120" width="136" height="116" rx="58" fill="#eec01b" />
      <path d="M446 178h52M472 152v52" stroke="#1e1c1d" strokeWidth="7" />
      <circle cx="470" cy="72" r="16" fill="#fff" opacity=".3" />
      <circle cx="530" cy="266" r="10" fill="#fff" opacity=".55" />
    </svg>
  );
}

function FulfillmentArt() {
  return (
    <svg viewBox="0 0 600 520" fill="none" aria-hidden="true">
      <path d="M300 54 500 144v176L300 410 100 320V144L300 54Z" fill="#fff" opacity=".13" stroke="#fff" strokeWidth="3" />
      <path d="M100 144l200 90 200-90M300 234v176" stroke="#fff" strokeWidth="3" />
      <path d="M300 54v90M200 98l200 90" stroke="#fff" strokeWidth="3" opacity=".5" />
      <rect x="236" y="188" width="128" height="30" fill="#fff" opacity=".9" />
      <path d="M268 232h64" stroke="#fff" strokeWidth="5" />
      <circle cx="496" cy="130" r="46" fill="#eec01b" />
      <path d="m477 130 13 13 26-29" stroke="#1e1c1d" strokeWidth="7" fill="none" />
      <rect x="40" y="84" width="144" height="58" rx="6" fill="#fff" />
      <path d="M62 103h72M62 120h44" stroke="#ed1846" strokeWidth="6" />
      <rect x="428" y="392" width="136" height="58" rx="6" fill="#fff" />
      <path d="M450 411h68M450 428h40" stroke="#ed1846" strokeWidth="6" />
      <path d="M70 260h76c18 0 28 10 28 28v58" stroke="#fff" strokeWidth="3" strokeDasharray="8 9" opacity=".8" />
      <circle cx="174" cy="356" r="10" fill="#fff" />
      <circle cx="82" cy="416" r="26" fill="#fff" opacity=".25" stroke="#fff" strokeWidth="3" />
      <path d="M82 402v28M68 416h28" stroke="#fff" strokeWidth="3" />
    </svg>
  );
}

function WarehouseArt() {
  return (
    <svg viewBox="0 0 600 520" fill="none" aria-hidden="true" aria-label="Two warehouses connected by a transfer arrow">
      <path d="M54 228 158 160l104 68v178H54V228Z" fill="#1e1c1d" opacity=".14" stroke="#1e1c1d" strokeWidth="4" />
      <path d="M84 264h148v142H84V264Z" fill="#1e1c1d" opacity=".1" />
      <rect x="108" y="312" width="48" height="52" fill="#1e1c1d" />
      <path d="M132 312v52M108 338h48" stroke="#f8ea90" strokeWidth="3" />
      <rect x="172" y="320" width="36" height="44" fill="#1e1c1d" opacity=".55" />
      <rect x="320" y="190" width="112" height="64" fill="#fff" stroke="#1e1c1d" strokeWidth="4" />
      <rect x="452" y="190" width="112" height="64" fill="#fff" stroke="#1e1c1d" strokeWidth="4" />
      <rect x="320" y="272" width="112" height="64" fill="#fff" stroke="#1e1c1d" strokeWidth="4" />
      <rect x="452" y="272" width="112" height="64" fill="#fff" stroke="#1e1c1d" strokeWidth="4" />
      <path d="M348 222h56M348 304h56M480 222h56M480 304h56" stroke="#1e1c1d" strokeWidth="4" opacity=".55" />
      <path d="M284 160c34-34 76-34 110-6" stroke="#1e1c1d" strokeWidth="4" fill="none" />
      <path d="m372 172 26-20-30-8" stroke="#1e1c1d" strokeWidth="4" fill="none" />
      <rect x="330" y="382" width="196" height="58" rx="29" fill="#1e1c1d" />
      <path d="M362 411h78M440 397l16 14-16 14" stroke="#fff" strokeWidth="4" fill="none" />
      <path d="M54 456h510" stroke="#1e1c1d" strokeWidth="3" strokeDasharray="7 9" opacity=".5" />
      <circle cx="300" cy="88" r="24" fill="#1e1c1d" />
      <path d="M290 88h20M300 78v20" stroke="#eec01b" strokeWidth="3.5" />
    </svg>
  );
}

function FinanceArt() {
  return (
    <svg viewBox="0 0 600 520" fill="none" aria-hidden="true">
      <rect x="70" y="64" width="460" height="392" rx="12" fill="#fff" opacity=".14" stroke="#fff" strokeWidth="2.5" />
      <path d="M70 232h460" stroke="#fff" strokeWidth="2" opacity=".4" />
      <path d="M110 396h380" stroke="#fff" strokeWidth="3" />
      <rect x="116" y="316" width="42" height="80" fill="#fff" opacity=".55" />
      <rect x="178" y="274" width="42" height="122" fill="#fff" opacity=".7" />
      <rect x="240" y="338" width="42" height="58" fill="#fff" opacity=".45" />
      <rect x="302" y="232" width="42" height="164" fill="#fff" />
      <rect x="364" y="188" width="42" height="208" fill="#eec01b" />
      <path d="m118 278 72-46 66 26 68-74" stroke="#fff" strokeWidth="6" fill="none" />
      <circle cx="118" cy="278" r="8" fill="#fff" />
      <circle cx="190" cy="232" r="8" fill="#fff" />
      <circle cx="256" cy="258" r="8" fill="#fff" />
      <circle cx="324" cy="184" r="10" fill="#eec01b" stroke="#f15832" strokeWidth="4" />
      <ellipse cx="130" cy="130" rx="52" ry="20" fill="#eec01b" />
      <ellipse cx="130" cy="112" rx="52" ry="20" fill="#eec01b" stroke="#f15832" strokeWidth="3" />
      <path d="M124 104h12M130 96v24M124 122c4 4 14 3 14-3 0-7-14-4-14-9 0-4 10-5 14-1" stroke="#1e1c1d" strokeWidth="2.5" fill="none" />
      <rect x="386" y="96" width="106" height="72" rx="6" fill="#fff" />
      <path d="M406 120h66M406 136h44M406 150h56" stroke="#f15832" strokeWidth="5" />
      <circle cx="452" cy="334" r="30" fill="none" stroke="#fff" strokeWidth="3" opacity=".5" />
      <path d="M452 304v60M422 334h60" stroke="#fff" strokeWidth="3" opacity=".5" />
    </svg>
  );
}

function IntelligenceArt() {
  return (
    <svg viewBox="0 0 600 520" fill="none" aria-hidden="true">
      <rect x="64" y="72" width="420" height="320" rx="10" fill="#fff" opacity=".55" stroke="#1e1c1d" strokeWidth="3" />
      <path d="M64 136h420" stroke="#1e1c1d" strokeWidth="3" />
      <circle cx="92" cy="104" r="6" fill="#1e1c1d" />
      <circle cx="112" cy="104" r="6" fill="#1e1c1d" opacity=".4" />
      <circle cx="132" cy="104" r="6" fill="#1e1c1d" opacity=".4" />
      <rect x="96" y="176" width="44" height="176" rx="3" fill="#00768e" />
      <rect x="158" y="232" width="44" height="120" rx="3" fill="#00768e" opacity=".6" />
      <rect x="220" y="204" width="44" height="148" rx="3" fill="#00768e" opacity=".8" />
      <rect x="282" y="262" width="44" height="90" rx="3" fill="#00768e" opacity=".45" />
      <rect x="344" y="160" width="44" height="192" rx="3" fill="#f15832" />
      <path d="M110 216h16M172 252h16M234 228h16M296 286h16M358 194h16" stroke="#fff" strokeWidth="5" />
      <path d="M100 320c72-40 128 14 184-46 24-26 44-48 116-84" stroke="#1e1c1d" strokeWidth="4" strokeDasharray="8 8" fill="none" />
      <circle cx="404" cy="188" r="10" fill="#1e1c1d" />
      <circle cx="440" cy="380" r="72" fill="#fff" stroke="#1e1c1d" strokeWidth="8" />
      <path d="m492 432 54 52" stroke="#1e1c1d" strokeWidth="12" strokeLinecap="square" />
      <path d="M410 380h62M441 348v64" stroke="#ed1846" strokeWidth="8" />
      <rect x="468" y="96" width="96" height="50" rx="25" fill="#1e1c1d" />
      <path d="M496 121h40" stroke="#fff" strokeWidth="6" />
      <circle cx="68" cy="462" r="18" fill="#f15832" />
      <path d="M60 462h16M68 454v16" stroke="#fff" strokeWidth="3" />
    </svg>
  );
}

export const MODULE_ART: Record<string, ReactNode> = {
  stock: <StockArt />,
  procurement: <ProcurementArt />,
  fulfillment: <FulfillmentArt />,
  warehouse: <WarehouseArt />,
  finance: <FinanceArt />,
  intelligence: <IntelligenceArt />,
};
