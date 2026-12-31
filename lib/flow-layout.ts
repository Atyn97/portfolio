import type { FlowModel } from "@/lib/flow-parser";

export type FlowNode = {
  order: number;
  type: "pill" | "rect" | "diamond";
  kind?: "start" | "end";
  label: string;
  lines?: string[];
  w: number;
  h: number;
  x: number;
  y: number;
};

export type FlowEdge =
  | {
      from: FlowNode;
      to: FlowNode;
      label?: string;
      side?: "left" | "right";
      order: number;
      merge?: undefined;
    }
  | {
      merge: {
        from: [FlowNode, FlowNode];
        y: number;
        to: FlowNode;
      };
      order: number;
      from?: undefined;
      to?: undefined;
      label?: undefined;
      side?: undefined;
    };

export type FlowLayout = {
  nodes: FlowNode[];
  edges: FlowEdge[];
  w: number;
  h: number;
};

function cap(s: string): string {
  const t = s.replace(/\s+/g, " ").replace(/^[\s,.;:]+|[\s,.;:!?]+$/g, "").trim();
  return t ? t.charAt(0).toUpperCase() + t.slice(1) : t;
}

function wrapText(s: string, max: number): string[] {
  const words = s.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    if (!cur) cur = w;
    else if (`${cur} ${w}`.length <= max) cur += ` ${w}`;
    else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  if (lines.length > 3) {
    const trimmed = lines.slice(0, 3);
    trimmed[2] = trimmed[2].replace(/.{0,2}$/, "") + "…";
    return trimmed;
  }
  return lines;
}

export function buildFlow(model: FlowModel): FlowLayout {
  const NW = 190;
  const NH = 52;
  const GAP = 44;
  const DW = 170;
  const DH = 92;
  const PW = 120;
  const PH = 38;

  const nodes: FlowNode[] = [];
  const edges: FlowEdge[] = [];
  let y = 10;
  let order = 0;

  function addNode(
    n: Omit<FlowNode, "order">,
  ): FlowNode {
    const node = { ...n, order: order++ };
    nodes.push(node);
    return node;
  }

  function pill(label: string, kind: "start" | "end"): FlowNode {
    const n = addNode({
      type: "pill",
      kind,
      label,
      w: PW,
      h: PH,
      x: 0,
      y,
    });
    y += PH + GAP;
    return n;
  }

  function rect(label: string, x = 0, width = NW): FlowNode {
    const lines = wrapText(cap(label), width === NW ? 24 : 22);
    const h = Math.max(NH, lines.length * 18 + 22);
    const n = addNode({
      type: "rect",
      label: cap(label),
      lines,
      w: width,
      h,
      x,
      y,
    });
    y += h + GAP;
    return n;
  }

  function link(
    a: FlowNode,
    b: FlowNode,
    label?: string,
    side?: "left" | "right",
  ) {
    edges.push({ from: a, to: b, label, side, order: b.order });
  }

  const start = pill("Start", "start");
  let prevBottom: FlowNode = start;

  for (const s of model.pre) {
    const n = rect(s);
    link(prevBottom, n);
    prevBottom = n;
  }

  let endNode: FlowNode | null = null;

  if (model.decision) {
    const dlines = wrapText(`${cap(model.decision.cond)}?`, 18);
    const d = addNode({
      type: "diamond",
      label: `${cap(model.decision.cond)}?`,
      lines: dlines,
      w: DW,
      h: Math.max(DH, dlines.length * 18 + 50),
      x: 0,
      y,
    });
    y += d.h + GAP + 6;
    link(prevBottom, d);

    const branchTop = y;
    const colOff = NW / 2 + 34;

    function branch(list: string[], side: "left" | "right") {
      const x = side === "left" ? -colOff : colOff;
      let yy = branchTop;
      const made: FlowNode[] = [];
      for (const s of list) {
        const lines = wrapText(cap(s), 22);
        const h = Math.max(NH, lines.length * 18 + 22);
        const n = addNode({
          type: "rect",
          label: cap(s),
          lines,
          w: NW - 10,
          h,
          x,
          y: yy,
        });
        made.push(n);
        yy += h + GAP;
      }
      return { nodes: made, bottom: yy };
    }

    const yesList = model.yes.length ? model.yes : ["Yes"];
    const noList = model.no.length ? model.no : ["No"];
    const L = branch(yesList, "left");
    const R = branch(noList, "right");

    link(d, L.nodes[0], "Yes", "left");
    link(d, R.nodes[0], "No", "right");
    for (let i = 1; i < L.nodes.length; i++) link(L.nodes[i - 1], L.nodes[i]);
    for (let j = 1; j < R.nodes.length; j++) link(R.nodes[j - 1], R.nodes[j]);

    const mergeY = Math.max(L.bottom, R.bottom) - GAP + 22;
    y = mergeY + 26;

    let next: FlowNode;
    if (model.post.length) {
      const lines = wrapText(cap(model.post[0]), 24);
      const h = Math.max(NH, lines.length * 18 + 22);
      next = addNode({
        type: "rect",
        label: cap(model.post[0]),
        lines,
        w: NW,
        h,
        x: 0,
        y,
      });
      y += h + GAP;
    } else {
      next = pill("End", "end");
      endNode = next;
    }

    edges.push({
      merge: {
        from: [L.nodes[L.nodes.length - 1], R.nodes[R.nodes.length - 1]],
        y: mergeY,
        to: next,
      },
      order: next.order,
    });

    prevBottom = next;
    for (const s of model.post.slice(1)) {
      const n = rect(s);
      link(prevBottom, n);
      prevBottom = n;
    }
    if (!endNode) {
      const e = pill("End", "end");
      link(prevBottom, e);
      prevBottom = e;
    }
  } else {
    for (const s of model.post) {
      const n = rect(s);
      link(prevBottom, n);
      prevBottom = n;
    }
    const en = pill("End", "end");
    link(prevBottom, en);
  }

  let minX = Infinity;
  let maxX = -Infinity;
  let maxY = 0;
  for (const n of nodes) {
    minX = Math.min(minX, n.x - n.w / 2);
    maxX = Math.max(maxX, n.x + n.w / 2);
    maxY = Math.max(maxY, n.y + n.h);
  }

  const pad = 16;
  const offX = -minX + pad;
  for (const n of nodes) n.x += offX;

  return { nodes, edges, w: maxX - minX + pad * 2, h: maxY + pad };
}
