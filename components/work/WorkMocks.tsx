import type { ReactNode } from "react";

const TREE = [
  "......GGGG......",
  "....GGggggGG....",
  "...GgggGGgggG...",
  "..GggGggggGggG..",
  "..GggggGGggggG..",
  ".GggGggggggGggG.",
  ".GgggggGGgggggG.",
  "..GggGggggGggG..",
  "...GGggggggGG...",
  ".....GGggGG.....",
  ".......tt.......",
  ".......tt.......",
  "......tttt......",
  "..f.ssssssss.f..",
  ".ssssssssssssss.",
] as const;

const PIXEL_COLORS: Record<string, string> = {
  G: "#6e4729",
  g: "#8b5e3c",
  t: "#8b6b4a",
  s: "#cdbb9e",
  f: "#d8c3a5",
};

function WindowChrome({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="work-win">
      <div className="work-win-bar">
        <i />
        <i />
        <i />
        <span>{title}</span>
      </div>
      {children}
    </div>
  );
}

function KicoMock({ markerId }: { markerId: string }) {
  return (
    <WindowChrome title="kicopro.com">
      <div className="work-kico">
        <div className="work-kico-chat">
          <div className="work-bub work-bub-u">
            Customer orders online. We check stock, then ship or notify.
          </div>
          <div className="work-bub work-bub-a">
            Here is your process. Should I add a payment step?
          </div>
          <div className="work-bub work-bub-u">Ja, bitte mit Zahlung.</div>
          <div className="work-chat-in" />
        </div>
        <div className="work-kico-diag">
          <svg viewBox="0 0 180 150" aria-hidden="true">
            <defs>
              <marker
                id={markerId}
                viewBox="0 0 10 10"
                refX="9"
                refY="5"
                markerWidth="5"
                markerHeight="5"
                orient="auto"
              >
                <path className="mk-a" d="M0 0 10 5 0 10z" />
              </marker>
            </defs>
            <g
              className="mk-edge"
              strokeWidth="1.4"
              fill="none"
              markerEnd={`url(#${markerId})`}
            >
              <path d="M90 20v12" />
              <path d="M90 52v12" />
              <path d="M90 86v8" />
              <path d="M72 106H40v14" />
              <path d="M108 106h32v14" />
              <path d="M40 140v4" />
              <path d="M140 140v4" />
            </g>
            <circle className="mk-start" cx="90" cy="13" r="7" />
            <rect
              className="mk-node"
              x="58"
              y="32"
              width="64"
              height="20"
              rx="5"
              strokeWidth="1.4"
            />
            <rect
              className="mk-node"
              x="58"
              y="64"
              width="64"
              height="22"
              rx="5"
              strokeWidth="1.4"
            />
            <path
              className="mk-dec"
              d="M90 92 110 106 90 120 70 106z"
              strokeWidth="1.4"
            />
            <rect
              className="mk-node"
              x="16"
              y="120"
              width="48"
              height="20"
              rx="5"
              strokeWidth="1.4"
            />
            <rect
              className="mk-node"
              x="116"
              y="120"
              width="48"
              height="20"
              rx="5"
              strokeWidth="1.4"
            />
            <g className="mk-txt">
              <rect x="68" y="40" width="44" height="4" rx="2" />
              <rect x="66" y="73" width="48" height="4" rx="2" />
              <rect x="24" y="128" width="32" height="4" rx="2" />
              <rect x="124" y="128" width="32" height="4" rx="2" />
            </g>
          </svg>
        </div>
      </div>
    </WindowChrome>
  );
}

function PetroMock({ markerId }: { markerId: string }) {
  return (
    <WindowChrome title="Migration plan">
      <div className="work-petro">
        <svg viewBox="0 0 300 170" aria-hidden="true">
          <defs>
            <marker
              id={markerId}
              viewBox="0 0 10 10"
              refX="9"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto"
            >
              <path className="mk-b" d="M0 0 10 5 0 10z" />
            </marker>
          </defs>
          <rect
            className="mk-box"
            x="10"
            y="50"
            width="80"
            height="70"
            rx="10"
            strokeWidth="1.5"
          />
          <rect x="22" y="62" width="56" height="6" rx="3" fill="#eadfcf" />
          <rect x="22" y="74" width="44" height="6" rx="3" fill="#eadfcf" />
          <rect x="22" y="86" width="50" height="6" rx="3" fill="#eadfcf" />
          <rect
            className="mk-warn"
            x="22"
            y="102"
            width="56"
            height="6"
            rx="3"
            fill="#f3c6c6"
          />
          <text
            className="mk-lbl"
            x="50"
            y="138"
            fontSize="10"
            textAnchor="middle"
          >
            Old shared host
          </text>
          <text
            className="mk-warnlbl"
            x="50"
            y="42"
            fontSize="9"
            textAnchor="middle"
          >
            ~40 GB, almost full
          </text>
          <path
            className="mk-arrow"
            d="M94 85h34"
            strokeWidth="2"
            strokeDasharray="4 4"
            markerEnd={`url(#${markerId})`}
            fill="none"
          />
          <text
            className="mk-acc"
            x="111"
            y="76"
            fontSize="8.5"
            textAnchor="middle"
          >
            IMAP
          </text>
          <rect
            className="mk-mid"
            x="134"
            y="56"
            width="52"
            height="58"
            rx="10"
            strokeWidth="1.5"
          />
          <path
            className="mk-cloud"
            d="M150 92a8 8 0 0 1 1-16 11 11 0 0 1 21 3 6.5 6.5 0 0 1-1 13z"
            fill="#fff"
            strokeWidth="1.5"
          />
          <text
            className="mk-acc"
            x="160"
            y="107"
            fontSize="8.5"
            textAnchor="middle"
          >
            Cloudflare DNS
          </text>
          <path
            className="mk-arrow"
            d="M190 85h30"
            strokeWidth="2"
            markerEnd={`url(#${markerId})`}
            fill="none"
          />
          <rect
            className="mk-box mk-box-acc"
            x="226"
            y="44"
            width="66"
            height="82"
            rx="10"
            strokeWidth="1.5"
          />
          {[0, 1, 2].map((row) =>
            [0, 1].map((col) => (
              <rect
                key={`cell-${row}-${col}`}
                className="mk-cell"
                x={236 + col * 25}
                y={54 + row * 20}
                width="20"
                height="14"
                rx="3"
              />
            )),
          )}
          {[0, 1, 2].map((row) =>
            [0, 1].map((col) => (
              <circle
                key={`dot-${row}-${col}`}
                className="mk-dot"
                cx={246 + col * 25}
                cy={61 + row * 20}
                r="3"
              />
            )),
          )}
          <text
            className="mk-lbl"
            x="259"
            y="142"
            fontSize="9"
            textAnchor="middle"
          >
            Microsoft 365
          </text>
        </svg>
      </div>
    </WindowChrome>
  );
}

function TumbohTree() {
  const rects: ReactNode[] = [];
  TREE.forEach((row, y) => {
    for (let x = 0; x < row.length; x += 1) {
      const color = PIXEL_COLORS[row[x]];
      if (!color) continue;
      rects.push(
        <rect
          key={`${x}-${y}`}
          x={x}
          y={y}
          width="1.02"
          height="1.02"
          fill={color}
        />,
      );
    }
  });

  return (
    <svg
      className="work-pixel"
      viewBox="0 0 16 15"
      width="120"
      height="112"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {rects}
    </svg>
  );
}

function TumbohMock() {
  return (
    <WindowChrome title="TumBoh">
      <div className="work-tumboh-stage">
        <div className="work-tumboh-ui">
          <b>Hari ini</b>
          <br />
          <span className="work-ck">✓</span> Solat
          <br />
          <span className="work-ck">✓</span> Baca
          <br />
          <span className="work-ck">✓</span> Senaman
          <br />
          <b className="work-tb-perfect">Hari sempurna!</b>
        </div>
        <TumbohTree />
      </div>
    </WindowChrome>
  );
}

export function WorkMock({
  slug,
  instance = "default",
}: {
  slug: string;
  instance?: string;
}) {
  switch (slug) {
    case "kicopro":
      return <KicoMock markerId={`ka-${slug}-${instance}`} />;
    case "petroschiff":
      return <PetroMock markerId={`pa-${slug}-${instance}`} />;
    case "tumboh":
      return <TumbohMock />;
    default:
      return (
        <WindowChrome title="Project">
          <div className="grid h-full place-items-center text-sm text-soft">
            Placeholder visual
          </div>
        </WindowChrome>
      );
  }
}

export function FigmaPlaceholder() {
  return (
    <div className="work-wire" aria-hidden="true">
      <div className="work-wf-top">
        <div className="work-wire-b h-[34px] flex-1" />
      </div>
      <div className="work-wire-cols">
        <div className="work-wire-b" />
        <div className="work-wire-b work-wire-b-main" />
      </div>
      <div className="work-wire-b h-10" />
    </div>
  );
}
