import type { MDXComponents } from "mdx/types";
import { MDXRemote } from "next-mdx-remote/rsc";

const components: MDXComponents = {
  h2: ({ children }) => <h2>{children}</h2>,
  p: ({ children }) => <p>{children}</p>,
  ul: ({ children }) => <ul>{children}</ul>,
  li: ({ children }) => <li>{children}</li>,
  strong: ({ children }) => <strong>{children}</strong>,
  em: ({ children }) => <em>{children}</em>,
  a: ({ href, children }) => (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  ),
};

export default function CaseStudyContent({ source }: { source: string }) {
  return (
    <div className="case-mdx">
      <MDXRemote source={source} components={components} />
    </div>
  );
}
