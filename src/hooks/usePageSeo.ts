import { useEffect } from 'react';

export interface PageSeoOptions {
  title: string;
  description: string;
  noIndex?: boolean;
  canonicalPath?: string;
}

const DEFAULT_IMAGE = '/og-image.jpg';

function upsertMeta(selector: string, attribute: 'name' | 'property', key: string, content: string) {
  let element = document.querySelector<HTMLMetaElement>(selector);
  if (!element) {
    element = document.createElement('meta');
    element.setAttribute(attribute, key);
    document.head.appendChild(element);
  }
  element.setAttribute('content', content);
}

function upsertCanonical(href: string) {
  let link = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

export function usePageSeo({ title, description, noIndex = false, canonicalPath }: PageSeoOptions) {
  useEffect(() => {
    document.title = title;

    const origin = window.location.origin;
    const resolvedPath = canonicalPath ?? window.location.pathname;
    const canonicalUrl = `${origin}${resolvedPath}`;
    const imageUrl = `${origin}${DEFAULT_IMAGE}`;

    upsertMeta('meta[name="description"]', 'name', 'description', description);
    upsertMeta('meta[name="robots"]', 'name', 'robots', noIndex ? 'noindex, nofollow' : 'index, follow');

    upsertMeta('meta[property="og:title"]', 'property', 'og:title', title);
    upsertMeta('meta[property="og:description"]', 'property', 'og:description', description);
    upsertMeta('meta[property="og:url"]', 'property', 'og:url', canonicalUrl);
    upsertMeta('meta[property="og:image"]', 'property', 'og:image', imageUrl);

    upsertMeta('meta[name="twitter:title"]', 'name', 'twitter:title', title);
    upsertMeta('meta[name="twitter:description"]', 'name', 'twitter:description', description);
    upsertMeta('meta[name="twitter:image"]', 'name', 'twitter:image', imageUrl);

    if (!noIndex) {
      upsertCanonical(canonicalUrl);
    } else {
      const existingCanonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
      if (existingCanonical) {
        existingCanonical.remove();
      }
    }
  }, [title, description, noIndex, canonicalPath]);
}
