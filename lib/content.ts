import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";

const WORK_DIR = path.join(process.cwd(), "content", "work");

export const MILESTONE_STATUSES = [
  "live",
  "beta",
  "done",
  "in-development",
  "not-released",
] as const;

export type MilestoneStatus = (typeof MILESTONE_STATUSES)[number];

export type WorkMilestone = {
  label: string;
  status: MilestoneStatus;
  note?: string;
};

export type WorkImage = {
  src: string;
  alt: string;
  caption?: string;
};

export type WorkComparison = {
  title: string;
  description?: string;
  figma: { src: string; alt: string };
  live: { src: string; alt: string };
};

export type WorkPrototype = {
  src: string;
  poster?: string;
  title?: string;
  note?: string;
};

export type WorkFrontmatter = {
  title: string;
  summary: string;
  role: string;
  client?: string;
  period: string;
  status?: string;
  stack: string[];
  order: number;
  tags: string[];
  results?: string[];
  link?: {
    href: string;
    label: string;
  };
  /** When true, Figma compare can show once comparisons exist (KICoPro). */
  figma: boolean;
  cover?: { src: string; alt: string };
  screenshots?: WorkImage[];
  figmaFrames?: Array<{ src: string; alt: string }>;
  comparisons?: WorkComparison[];
  prototype?: WorkPrototype;
  milestones?: WorkMilestone[];
};

export type WorkMeta = WorkFrontmatter & {
  slug: string;
};

export type WorkCase = WorkMeta & {
  content: string;
};

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

function isMilestoneStatus(value: unknown): value is MilestoneStatus {
  return (
    typeof value === "string" &&
    (MILESTONE_STATUSES as readonly string[]).includes(value)
  );
}

function parseWorkImage(
  value: unknown,
  slug: string,
  field: string,
  index: number,
  allowCaption: boolean,
): WorkImage {
  if (typeof value !== "object" || value === null) {
    throw new Error(`Invalid ${field}[${index}] in content/work/${slug}.mdx`);
  }
  const item = value as Record<string, unknown>;
  if (typeof item.src !== "string" || !item.src.trim()) {
    throw new Error(`Missing ${field}[${index}].src in content/work/${slug}.mdx`);
  }
  if (typeof item.alt !== "string" || !item.alt.trim()) {
    throw new Error(`Missing ${field}[${index}].alt in content/work/${slug}.mdx`);
  }
  if (
    allowCaption &&
    item.caption !== undefined &&
    typeof item.caption !== "string"
  ) {
    throw new Error(
      `Invalid ${field}[${index}].caption in content/work/${slug}.mdx`,
    );
  }
  if (!allowCaption && item.caption !== undefined) {
    throw new Error(
      `Unexpected caption on ${field}[${index}] in content/work/${slug}.mdx`,
    );
  }

  return {
    src: item.src,
    alt: item.alt,
    caption:
      allowCaption && typeof item.caption === "string"
        ? item.caption
        : undefined,
  };
}

function parseImageList(
  value: unknown,
  slug: string,
  field: string,
  allowCaption: boolean,
): WorkImage[] | undefined {
  if (value === undefined) return undefined;
  if (!Array.isArray(value)) {
    throw new Error(`Invalid ${field} in content/work/${slug}.mdx`);
  }
  return value.map((item, index) =>
    parseWorkImage(item, slug, field, index, allowCaption),
  );
}

function parseCover(
  value: unknown,
  slug: string,
): { src: string; alt: string } | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== "object" || value === null) {
    throw new Error(`Invalid cover in content/work/${slug}.mdx`);
  }
  const item = value as Record<string, unknown>;
  if (typeof item.src !== "string" || !item.src.trim()) {
    throw new Error(`Missing cover.src in content/work/${slug}.mdx`);
  }
  if (typeof item.alt !== "string" || !item.alt.trim()) {
    throw new Error(`Missing cover.alt in content/work/${slug}.mdx`);
  }
  return { src: item.src, alt: item.alt };
}

function parsePrototype(
  value: unknown,
  slug: string,
): WorkPrototype | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== "object" || value === null) {
    throw new Error(`Invalid prototype in content/work/${slug}.mdx`);
  }
  const item = value as Record<string, unknown>;
  if (typeof item.src !== "string" || !item.src.trim()) {
    throw new Error(`Missing prototype.src in content/work/${slug}.mdx`);
  }
  if (item.poster !== undefined && typeof item.poster !== "string") {
    throw new Error(`Invalid prototype.poster in content/work/${slug}.mdx`);
  }
  if (item.title !== undefined && typeof item.title !== "string") {
    throw new Error(`Invalid prototype.title in content/work/${slug}.mdx`);
  }
  if (item.note !== undefined && typeof item.note !== "string") {
    throw new Error(`Invalid prototype.note in content/work/${slug}.mdx`);
  }

  return {
    src: item.src,
    poster: typeof item.poster === "string" ? item.poster : undefined,
    title: typeof item.title === "string" ? item.title : undefined,
    note: typeof item.note === "string" ? item.note : undefined,
  };
}

function parseComparisons(
  value: unknown,
  slug: string,
): WorkComparison[] | undefined {
  if (value === undefined) return undefined;
  if (!Array.isArray(value)) {
    throw new Error(`Invalid comparisons in content/work/${slug}.mdx`);
  }

  return value.map((item, index) => {
    if (typeof item !== "object" || item === null) {
      throw new Error(
        `Invalid comparisons[${index}] in content/work/${slug}.mdx`,
      );
    }
    const row = item as Record<string, unknown>;
    if (typeof row.title !== "string" || !row.title.trim()) {
      throw new Error(
        `Missing comparisons[${index}].title in content/work/${slug}.mdx`,
      );
    }
    if (row.description !== undefined && typeof row.description !== "string") {
      throw new Error(
        `Invalid comparisons[${index}].description in content/work/${slug}.mdx`,
      );
    }

    const figma = parseNestedImage(row.figma, slug, `comparisons[${index}].figma`);
    const live = parseNestedImage(row.live, slug, `comparisons[${index}].live`);

    return {
      title: row.title,
      description:
        typeof row.description === "string" ? row.description : undefined,
      figma,
      live,
    };
  });
}

function parseNestedImage(
  value: unknown,
  slug: string,
  field: string,
): { src: string; alt: string } {
  if (typeof value !== "object" || value === null) {
    throw new Error(`Invalid ${field} in content/work/${slug}.mdx`);
  }
  const item = value as Record<string, unknown>;
  if (typeof item.src !== "string" || !item.src.trim()) {
    throw new Error(`Missing ${field}.src in content/work/${slug}.mdx`);
  }
  if (typeof item.alt !== "string" || !item.alt.trim()) {
    throw new Error(`Missing ${field}.alt in content/work/${slug}.mdx`);
  }
  return { src: item.src, alt: item.alt };
}

function parseMilestones(
  value: unknown,
  slug: string,
): WorkMilestone[] | undefined {
  if (value === undefined) return undefined;
  if (!Array.isArray(value)) {
    throw new Error(`Invalid milestones in content/work/${slug}.mdx`);
  }

  return value.map((item, index) => {
    if (typeof item !== "object" || item === null) {
      throw new Error(`Invalid milestones[${index}] in content/work/${slug}.mdx`);
    }
    const row = item as Record<string, unknown>;
    if (typeof row.label !== "string" || !row.label.trim()) {
      throw new Error(
        `Missing milestones[${index}].label in content/work/${slug}.mdx`,
      );
    }
    if (!isMilestoneStatus(row.status)) {
      throw new Error(
        `Invalid milestones[${index}].status in content/work/${slug}.mdx`,
      );
    }
    if (row.note !== undefined && typeof row.note !== "string") {
      throw new Error(
        `Invalid milestones[${index}].note in content/work/${slug}.mdx`,
      );
    }

    return {
      label: row.label,
      status: row.status,
      note: typeof row.note === "string" ? row.note : undefined,
    };
  });
}

function parseFrontmatter(
  data: Record<string, unknown>,
  slug: string,
): WorkFrontmatter {
  const {
    title,
    summary,
    role,
    client,
    period,
    status,
    stack,
    order,
    tags,
    results,
    link,
    figma,
    cover,
    screenshots,
    figmaFrames,
    comparisons,
    prototype,
    milestones,
  } = data;

  if (typeof title !== "string" || !title.trim()) {
    throw new Error(`Missing title in content/work/${slug}.mdx`);
  }
  if (typeof summary !== "string" || !summary.trim()) {
    throw new Error(`Missing summary in content/work/${slug}.mdx`);
  }
  if (typeof role !== "string" || !role.trim()) {
    throw new Error(`Missing role in content/work/${slug}.mdx`);
  }
  if (typeof period !== "string" || !period.trim()) {
    throw new Error(`Missing period in content/work/${slug}.mdx`);
  }
  if (typeof order !== "number" || !Number.isFinite(order)) {
    throw new Error(`Missing order in content/work/${slug}.mdx`);
  }
  if (!isStringArray(stack) || stack.length === 0) {
    throw new Error(`Missing stack in content/work/${slug}.mdx`);
  }
  if (!isStringArray(tags) || tags.length === 0) {
    throw new Error(`Missing tags in content/work/${slug}.mdx`);
  }
  if (client !== undefined && typeof client !== "string") {
    throw new Error(`Invalid client in content/work/${slug}.mdx`);
  }
  if (status !== undefined && typeof status !== "string") {
    throw new Error(`Invalid status in content/work/${slug}.mdx`);
  }
  if (results !== undefined && !isStringArray(results)) {
    throw new Error(`Invalid results in content/work/${slug}.mdx`);
  }
  if (
    link !== undefined &&
    (typeof link !== "object" ||
      link === null ||
      typeof (link as { href?: unknown }).href !== "string" ||
      typeof (link as { label?: unknown }).label !== "string")
  ) {
    throw new Error(`Invalid link in content/work/${slug}.mdx`);
  }
  if (figma !== undefined && typeof figma !== "boolean") {
    throw new Error(`Invalid figma in content/work/${slug}.mdx`);
  }

  return {
    title,
    summary,
    role,
    client: typeof client === "string" ? client : undefined,
    period,
    status: typeof status === "string" ? status : undefined,
    stack,
    order,
    tags,
    results,
    link: link as WorkFrontmatter["link"],
    figma: figma === true,
    cover: parseCover(cover, slug),
    screenshots: parseImageList(screenshots, slug, "screenshots", true),
    figmaFrames: parseImageList(figmaFrames, slug, "figmaFrames", false)?.map(
      ({ src, alt }) => ({ src, alt }),
    ),
    comparisons: parseComparisons(comparisons, slug),
    prototype: parsePrototype(prototype, slug),
    milestones: parseMilestones(milestones, slug),
  };
}

function readWorkFile(slug: string): WorkCase {
  const filePath = path.join(WORK_DIR, `${slug}.mdx`);
  const raw = fs.readFileSync(filePath, "utf8");
  const { data, content } = matter(raw);
  const frontmatter = parseFrontmatter(data, slug);

  return {
    slug,
    ...frontmatter,
    content,
  };
}

export function getWorkSlugs(): string[] {
  if (!fs.existsSync(WORK_DIR)) return [];

  return fs
    .readdirSync(WORK_DIR)
    .filter((file) => file.endsWith(".mdx"))
    .map((file) => file.replace(/\.mdx$/, ""));
}

function toWorkMeta(work: WorkCase): WorkMeta {
  return {
    slug: work.slug,
    title: work.title,
    summary: work.summary,
    role: work.role,
    client: work.client,
    period: work.period,
    status: work.status,
    stack: work.stack,
    order: work.order,
    tags: work.tags,
    results: work.results,
    link: work.link,
    figma: work.figma,
    cover: work.cover,
    screenshots: work.screenshots,
    figmaFrames: work.figmaFrames,
    comparisons: work.comparisons,
    prototype: work.prototype,
    milestones: work.milestones,
  };
}

export function getAllWork(): WorkMeta[] {
  return getWorkSlugs()
    .map((slug) => toWorkMeta(readWorkFile(slug)))
    .sort((a, b) => a.order - b.order);
}

export function getWorkBySlug(slug: string): WorkCase | null {
  const filePath = path.join(WORK_DIR, `${slug}.mdx`);
  if (!fs.existsSync(filePath)) return null;
  return readWorkFile(slug);
}

export function getAdjacentWork(slug: string): {
  prev: WorkMeta | null;
  next: WorkMeta | null;
} {
  const all = getAllWork();
  const index = all.findIndex((item) => item.slug === slug);
  if (index === -1) return { prev: null, next: null };

  const prev = all[(index - 1 + all.length) % all.length] ?? null;
  const next = all[(index + 1) % all.length] ?? null;

  return {
    prev: prev?.slug === slug ? null : prev,
    next: next?.slug === slug ? null : next,
  };
}

export function milestoneStatusLabel(status: MilestoneStatus): string {
  switch (status) {
    case "live":
      return "Live";
    case "beta":
      return "Beta";
    case "done":
      return "Done";
    case "in-development":
      return "In development";
    case "not-released":
      return "Not released";
  }
}
