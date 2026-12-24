export function PlanArt({ kind }: { kind: "starter" | "growth" | "scale" }) {
  if (kind === "starter") {
    return (
      <svg viewBox="0 0 495 512" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <rect width="495" height="512" fill="#b5f6f8" />
        <circle cx="248" cy="256" r="172" fill="none" stroke="#1e1c1d" strokeWidth="2" strokeDasharray="6 9" />
        <path d="M247 132 372 196v136l-125 64-125-64V196l125-64Z" fill="#fff" stroke="#1e1c1d" strokeWidth="3" />
        <path d="m122 196 125 64 125-64M247 260v136" stroke="#1e1c1d" strokeWidth="3" />
        <rect x="196" y="292" width="102" height="26" fill="#00768e" />
        <circle cx="378" cy="364" r="38" fill="#eec01b" />
        <path d="M378 346v36M360 364h36" stroke="#1e1c1d" strokeWidth="5" />
        <circle cx="112" cy="160" r="16" fill="#1e1c1d" />
        <path d="M60 430h375" stroke="#1e1c1d" strokeWidth="2.5" opacity=".4" />
      </svg>
    );
  }
  if (kind === "growth") {
    return (
      <svg viewBox="0 0 495 512" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <rect width="495" height="512" fill="#f0dcf2" />
        <circle cx="247" cy="276" r="178" fill="#fff" opacity=".55" />
        <rect x="78" y="252" width="128" height="150" fill="#fff" stroke="#1e1c1d" strokeWidth="3" />
        <path d="m78 252 64-46 64 46" fill="#6c376a" stroke="#1e1c1d" strokeWidth="3" />
        <path d="M116 402v-64h52v64" fill="#6c376a" />
        <rect x="288" y="180" width="132" height="222" fill="#fff" stroke="#1e1c1d" strokeWidth="3" />
        <path d="m288 180 66-42 66 42" fill="#eec01b" stroke="#1e1c1d" strokeWidth="3" />
        <path d="M456 402V180M288 180" stroke="#1e1c1d" strokeWidth="3" />
        {[222, 272, 322, 372].map((y) => (
          <g key={y}>
            <rect x="314" y={y - 22} width="34" height="22" fill="#6c376a" opacity=".85" />
            <rect x="360" y={y - 22} width="34" height="22" fill="#6c376a" opacity=".55" />
          </g>
        ))}
        <path d="M206 302c34-24 60-24 82-8" stroke="#1e1c1d" strokeWidth="3" strokeDasharray="7 7" fill="none" />
        <path d="m276 280 16 14-20 8" stroke="#1e1c1d" strokeWidth="3" fill="none" />
        <circle cx="96" cy="148" r="30" fill="#f15832" />
        <path d="M84 148h24M96 136v24" stroke="#fff" strokeWidth="5" />
        <path d="M60 446h375" stroke="#1e1c1d" strokeWidth="2.5" opacity=".4" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 495 512" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="495" height="512" fill="#fbc6ad" />
      <circle cx="248" cy="268" r="170" fill="#fee5d6" />
      <circle cx="248" cy="268" r="128" fill="none" stroke="#1e1c1d" strokeWidth="2.5" />
      <ellipse cx="248" cy="268" rx="128" ry="52" fill="none" stroke="#1e1c1d" strokeWidth="2" />
      <path d="M248 140v256M136 200c48 22 176 22 224 0M136 336c48-22 176-22 224 0" stroke="#1e1c1d" strokeWidth="2" fill="none" />
      {[
        { x: 160, y: 190, c: "#eec01b" },
        { x: 340, y: 176, c: "#6c376a" },
        { x: 372, y: 334, c: "#00768e" },
        { x: 132, y: 350, c: "#ed1846" },
        { x: 252, y: 402, c: "#1e1c1d" },
      ].map((n, i) => (
        <g key={i}>
          <path d={`M248 268 ${n.x} ${n.y}`} stroke="#1e1c1d" strokeWidth="2" opacity=".45" />
          <circle cx={n.x} cy={n.y} r="24" fill={n.c} stroke="#1e1c1d" strokeWidth="3" />
          <path d={`M${n.x - 8} ${n.y}h16M${n.x} ${n.y - 8}v16`} stroke={n.c === "#eec01b" ? "#1e1c1d" : "#fff"} strokeWidth="3.5" />
        </g>
      ))}
      <rect x="196" y="232" width="104" height="72" rx="6" fill="#fff" stroke="#1e1c1d" strokeWidth="3" />
      <path d="M220 256h56M220 272h38M220 286h48" stroke="#1e1c1d" strokeWidth="4" />
      <path d="M60 456h375" stroke="#1e1c1d" strokeWidth="2.5" opacity=".4" />
    </svg>
  );
}
