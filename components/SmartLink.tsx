import Link from "next/link";
import type { AnchorHTMLAttributes, ReactNode } from "react";
import { isExternalHref } from "@/lib/links";

type SmartLinkProps = Omit<
  AnchorHTMLAttributes<HTMLAnchorElement>,
  "href" | "target" | "rel"
> & {
  href: string;
  children: ReactNode;
  /** Force a new tab even for same-origin paths (e.g. TumBoh full-screen prototype). */
  openInNewTab?: boolean;
  /** Hide the screen-reader “opens in a new tab” hint. */
  hideExternalHint?: boolean;
};

export default function SmartLink({
  href,
  children,
  openInNewTab = false,
  hideExternalHint = false,
  download,
  ...rest
}: SmartLinkProps) {
  const isMailOrTel =
    href.startsWith("mailto:") || href.startsWith("tel:");
  const hasDownload = download !== undefined && download !== false;

  if (hasDownload || isMailOrTel) {
    return (
      <a
        href={href}
        download={download === true ? true : download || undefined}
        {...rest}
      >
        {children}
      </a>
    );
  }

  const external = openInNewTab || isExternalHref(href);

  if (external) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" {...rest}>
        {children}
        {hideExternalHint ? null : (
          <span className="sr-only"> (opens in a new tab)</span>
        )}
      </a>
    );
  }

  return (
    <Link href={href} {...rest}>
      {children}
    </Link>
  );
}
