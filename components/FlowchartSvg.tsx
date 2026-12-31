"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { buildFlow, type FlowLayout, type FlowNode } from "@/lib/flow-layout";
import type { FlowModel } from "@/lib/flow-parser";

const STEP = 0.28;

function top(n: FlowNode) {
  return n.y;
}
function bot(n: FlowNode) {
  return n.y + n.h;
}

function FlowchartDrawing({
  flow,
  markerId,
}: {
  flow: FlowLayout;
  markerId: string;
}) {
  const edges: ReactNode[] = [];
  const nodes: ReactNode[] = [];

  flow.edges.forEach((e, idx) => {
    if (e.merge) {
      const m = e.merge;
      const t = (m.to.order - 0.5) * STEP;
      m.from.forEach((f, fi) => {
        const d = `M${f.x} ${bot(f)} V${m.y} H${m.to.x}`;
        edges.push(
          <path
            key={`merge-${idx}-${fi}`}
            className="fc-edge fc-merge"
            d={d}
            fill="none"
            style={{ animationDelay: `${t}s` }}
          />,
        );
      });
      edges.push(
        <path
          key={`merge-down-${idx}`}
          className="fc-edge"
          d={`M${m.to.x} ${m.y} V${top(m.to) - 1}`}
          fill="none"
          markerEnd={`url(#${markerId})`}
          style={{ animationDelay: `${t + 0.1}s` }}
        />,
      );
      return;
    }

    const a = e.from;
    const b = e.to;
    const t = (b.order - 0.5) * STEP;

    if (e.side) {
      const sx = e.side === "left" ? a.x - a.w / 2 : a.x + a.w / 2;
      const sy = a.y + a.h / 2;
      const d2 = `M${sx} ${sy} H${b.x} V${top(b) - 1}`;
      const lx = (sx + b.x) / 2;
      edges.push(
        <path
          key={`edge-${idx}`}
          className="fc-edge"
          d={d2}
          fill="none"
          markerEnd={`url(#${markerId})`}
          style={{ animationDelay: `${t}s` }}
        />,
      );
      edges.push(
        <g
          key={`label-${idx}`}
          className="fc-label"
          style={{ animationDelay: `${t + 0.2}s` }}
        >
          <rect
            className="fc-label-bg"
            x={lx - 17}
            y={sy - 21}
            width={34}
            height={18}
            rx={9}
          />
          <text className="fc-label-tx" x={lx} y={sy - 8} textAnchor="middle">
            {e.label}
          </text>
        </g>,
      );
    } else {
      edges.push(
        <path
          key={`edge-${idx}`}
          className="fc-edge"
          d={`M${a.x} ${bot(a)} V${top(b) - 1}`}
          fill="none"
          markerEnd={`url(#${markerId})`}
          style={{ animationDelay: `${t}s` }}
        />,
      );
    }
  });

  flow.nodes.forEach((n) => {
    const t = n.order * STEP;
    const className = `fc-node fc-${n.type}${n.kind ? ` fc-${n.kind}` : ""}`;

    if (n.type === "pill") {
      nodes.push(
        <g
          key={`node-${n.order}`}
          className={className}
          style={{ animationDelay: `${t}s` }}
        >
          <rect
            className="fc-shape"
            x={n.x - n.w / 2}
            y={n.y}
            width={n.w}
            height={n.h}
            rx={n.h / 2}
          />
          <text
            className="fc-tx"
            x={n.x}
            y={n.y + n.h / 2 + 5}
            textAnchor="middle"
          >
            {n.label}
          </text>
        </g>,
      );
      return;
    }

    if (n.type === "rect") {
      const lines = n.lines ?? [n.label];
      const lh = 18;
      const total = lines.length * lh;
      const sy0 = n.y + n.h / 2 - total / 2 + 13;
      nodes.push(
        <g
          key={`node-${n.order}`}
          className={className}
          style={{ animationDelay: `${t}s` }}
        >
          <rect
            className="fc-shape"
            x={n.x - n.w / 2}
            y={n.y}
            width={n.w}
            height={n.h}
            rx={4}
          />
          {lines.map((l, i) => (
            <text
              key={i}
              className="fc-tx"
              x={n.x + 2}
              y={sy0 + i * lh}
              textAnchor="middle"
            >
              {l}
            </text>
          ))}
        </g>,
      );
      return;
    }

    const hw = n.w / 2;
    const cy = n.y + n.h / 2;
    const lines = n.lines ?? [n.label];
    const lh2 = 17;
    const tot = lines.length * lh2;
    const s0 = cy - tot / 2 + 12;
    nodes.push(
      <g
        key={`node-${n.order}`}
        className={className}
        style={{ animationDelay: `${t}s` }}
      >
        <path
          className="fc-shape"
          d={`M${n.x} ${n.y} L${n.x + hw} ${cy} L${n.x} ${n.y + n.h} L${n.x - hw} ${cy} Z`}
        />
        {lines.map((l, i) => (
          <text
            key={i}
            className="fc-tx"
            x={n.x}
            y={s0 + i * lh2}
            textAnchor="middle"
          >
            {l}
          </text>
        ))}
      </g>,
    );
  });

  return (
    <>
      {edges}
      {nodes}
    </>
  );
}

export default function FlowchartSvg({ model }: { model: FlowModel }) {
  const flow = buildFlow(model);
  const svgRef = useRef<SVGSVGElement>(null);
  const reactId = useId();
  const markerId = `ah-${reactId.replace(/:/g, "")}`;

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    svg.querySelectorAll<SVGPathElement>(".fc-edge").forEach((p) => {
      const len = p.getTotalLength ? p.getTotalLength() : 100;
      p.style.setProperty("--len", String(len));
    });
  }, [model, flow.w, flow.h, flow.nodes.length]);

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${flow.w} ${flow.h}`}
      width={Math.min(flow.w, 520)}
      role="img"
      aria-label="Generated flowchart"
      className="flowchart-svg"
    >
      <defs>
        <marker
          id={markerId}
          viewBox="0 0 10 10"
          refX={8.5}
          refY={5}
          markerWidth={14}
          markerHeight={14}
          markerUnits="userSpaceOnUse"
          orient="auto-start-reverse"
        >
          <path className="fc-arrow" d="M0 0 10 5 0 10z" />
        </marker>
      </defs>
      <FlowchartDrawing flow={flow} markerId={markerId} />
    </svg>
  );
}
