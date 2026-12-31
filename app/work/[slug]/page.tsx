import type { Metadata } from "next";
import { notFound } from "next/navigation";
import CaseStudyView from "@/components/work/CaseStudyView";
import { getAdjacentWork, getWorkBySlug, getWorkSlugs } from "@/lib/content";

type WorkPageProps = PageProps<"/work/[slug]">;

export function generateStaticParams() {
  return getWorkSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: WorkPageProps): Promise<Metadata> {
  const { slug } = await params;
  const work = getWorkBySlug(slug);
  if (!work) return {};

  return {
    title: `${work.title} · Fatin Nooraina`,
    description: work.summary,
  };
}

export default async function WorkPage({ params }: WorkPageProps) {
  const { slug } = await params;
  const work = getWorkBySlug(slug);
  if (!work) notFound();

  const { prev, next } = getAdjacentWork(slug);

  return <CaseStudyView work={work} prev={prev} next={next} />;
}