import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";

const WORK_DIR = path.join(process.cwd(), "content", "work");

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

function parseFrontmatter(data: Record<string, unknown>, slug: string): WorkFrontmatter {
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
