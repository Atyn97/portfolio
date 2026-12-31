export type FlowDecision = {
  cond: string;
};

export type FlowModel = {
  pre: string[];
  decision: FlowDecision | null;
  yes: string[];
  no: string[];
  post: string[];
};

const ACTION_VERBS =
  /^(ship|notify|send|assign|add|reject|approve|accept|decline|deliver|process|refund|cancel|email|call|inform|alert|issue|create|update|save|return|forward|escalate|schedule|book|pay|charge|publish|deploy|archive|ask|invite|mark|record|store|pack|dispatch|reply|confirm|review|start|open|close|go|proceed|continue|generate|export|print|log|flag|hold|wait|retry|contact|offer|grant|deny|allow|block|show|display|redirect|release|place|prepare|check|verify|validate|sign|submit|complete|finish|move|transfer|upload|download|delete|remove|reset|apply|request|order|book|collect|pick|receive|register|login|log)\b/i;

function clean(s: string): string {
  return s.replace(/\s+/g, " ").replace(/^[\s,.;:]+|[\s,.;:!?]+$/g, "").trim();
}

function stripLead(s: string): string {
  return clean(
    s.replace(/^(?:and\s+then|then|and|next|after\s+that|afterwards)\b\s*/i, ""),
  );
}

/** Split "if <condition> <action>" into condition + yes-action. */
function splitIf(body: string): { cond: string; yes: string } {
  body = clean(body);
  const thenParts = body.split(/\bthen\b/i);
  if (thenParts.length > 1) {
    return {
      cond: clean(thenParts[0]).replace(/,$/, ""),
      yes: stripLead(thenParts.slice(1).join(" ")),
    };
  }

  const words = body.split(" ");
  for (let i = 1; i < words.length; i++) {
    const w = words[i].replace(/[^a-z']/gi, "");
    if (/^(is|are|was|were|not|be)$/i.test(words[i - 1])) continue;
    if (ACTION_VERBS.test(w) && !/^(stock|order)$/i.test(w)) {
      return {
        cond: clean(words.slice(0, i).join(" ")),
        yes: clean(words.slice(i).join(" ")),
      };
    }
  }

  return { cond: body, yes: "" };
}

const BRANCH_LIMIT = 5;

/**
 * Parse plain-language process text into ordered steps and an optional decision.
 * Steps after an "otherwise" branch rejoin on `post`.
 */
export function parseProcess(text: string): FlowModel | null {
  let s = clean(text || "");
  if (!s) return null;

  s = s.replace(/\s*(?:;|\.|→|->)\s*/g, ", ");
  s = s.replace(/\b(?:and then|then|after that|afterwards|next)\b,?/gi, ",");
  s = s.replace(/,?\s*\b(otherwise|else|if not|or else)\b,?/gi, ", otherwise ");
  s = s.replace(/,?\s*\b(?:finally|in the end|at the end)\b,?/gi, ", finally ");

  const parts = s.split(/\s*,\s*/).map(stripLead).filter(Boolean);
  const model: FlowModel = {
    pre: [],
    decision: null,
    yes: [],
    no: [],
    post: [],
  };

  let state: "pre" | "yes" | "no" | "post" = "pre";

  for (const p of parts) {
    const mIf = p.match(/^(?:if|when|whether)\s+(.+)$/i);
    const mElse = p.match(/^otherwise\s*(.*)$/i);
    const mFin = p.match(/^finally\s*(.*)$/i);

    if (mFin) {
      state = "post";
      if (mFin[1]) model.post.push(mFin[1]);
      continue;
    }

    if (mIf && !model.decision) {
      const sp = splitIf(mIf[1]);
      model.decision = { cond: sp.cond };
      if (sp.yes) model.yes.push(sp.yes);
      state = "yes";
      continue;
    }

    if (mElse && model.decision) {
      if (mElse[1]) {
        model.no.push(stripLead(mElse[1]));
        // Shared steps after the otherwise action rejoin after the decision.
        state = "post";
      } else {
        state = "no";
      }
      continue;
    }

    if (state === "yes") {
      model.yes.push(p);
      continue;
    }

    if (state === "no") {
      model.no.push(p);
      // Only the immediate otherwise step stays on the no branch.
      state = "post";
      continue;
    }

    if (state === "post") {
      model.post.push(p);
      continue;
    }

    model.pre.push(p);
  }

  if (model.decision && !model.yes.length && !model.no.length) {
    model.pre.push(model.decision.cond);
    model.decision = null;
  }

  const lim = (a: string[]) => a.slice(0, BRANCH_LIMIT);
  model.pre = lim(model.pre);
  model.yes = lim(model.yes);
  model.no = lim(model.no);
  model.post = lim(model.post);

  return model;
}

export function isEmptyModel(model: FlowModel | null): boolean {
  if (!model) return true;
  return (
    !model.pre.length && !model.decision && !model.post.length
  );
}

export function countSteps(model: FlowModel): number {
  return (
    model.pre.length +
    model.yes.length +
    model.no.length +
    model.post.length +
    (model.decision ? 1 : 0)
  );
}
