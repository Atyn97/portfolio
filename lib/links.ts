const OWN_HOSTS = new Set(["fatinnooraina.com", "www.fatinnooraina.com"]);

/** True for http(s) links that leave fatinnooraina.com. */
export function isExternalHref(href: string | null | undefined): boolean {
  if (!href) return false;
  const value = href.trim();
  if (!value) return false;
  if (
    value.startsWith("mailto:") ||
    value.startsWith("tel:") ||
    value.startsWith("#") ||
    value.startsWith("/") ||
    value.startsWith("?") ||
    value.startsWith("./") ||
    value.startsWith("../")
  ) {
    return false;
  }

  // Protocol-relative or absolute http(s) URLs.
  if (!/^(https?:)?\/\//i.test(value) && !/^[a-z][a-z0-9+.-]*:/i.test(value)) {
    // Bare relative path such as "CV.pdf".
    return false;
  }

  try {
    const url = new URL(value, "https://fatinnooraina.com");
    if (url.protocol !== "http:" && url.protocol !== "https:") return false;
    return !OWN_HOSTS.has(url.hostname.toLowerCase());
  } catch {
    return false;
  }
}
