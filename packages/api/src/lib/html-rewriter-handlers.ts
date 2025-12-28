/**
 * HTML Rewriter handlers for safely rewriting custom domain profile pages
 *
 * These handlers use Cloudflare's HTMLRewriter API instead of regex
 * to prevent HTML injection and ensure proper parsing.
 */

/**
 * Rewrites profile links from /u/:owner/ to / for custom domain serving
 */
export class RewriteProfileLinksHandler {
  constructor(private owner: string) {}

  element(element: Element) {
    const href = element.getAttribute('href');
    if (!href) return;

    // Rewrite links from /u/:owner/ to /
    const profilePrefix = `/u/${this.owner}/`;
    if (href.startsWith(profilePrefix)) {
      const newHref = href.replace(profilePrefix, '/');
      element.setAttribute('href', newHref);
    } else if (href === `/u/${this.owner}`) {
      element.setAttribute('href', '/');
    }
  }
}

/**
 * Rewrites navigation links to point to the main domain
 */
export class RewriteNavigationLinksHandler {
  constructor(private mainDomain: string) {}

  element(element: Element) {
    const href = element.getAttribute('href');
    if (!href) return;

    // Rewrite main site navigation links to absolute URLs
    if (href === '/docs' || href === '/app' || href === '/api') {
      element.setAttribute('href', `https://${this.mainDomain}${href}`);
    }
  }
}

/**
 * Injects custom domain username script safely into the head
 */
export class InjectCustomDomainScriptHandler {
  constructor(private owner: string) {
    this.owner = owner;
  }

  element(element: Element) {
    // Safely inject username as JSON-encoded string to prevent XSS
    // The owner value is already validated at the database level
    const safeOwner = JSON.stringify(this.owner);
    const scriptContent = `window.__CUSTOM_DOMAIN_USERNAME__ = ${safeOwner};`;

    element.append(`<script>${scriptContent}</script>`, { html: true });
  }
}

/**
 * Rewrites profile HTML for custom domain serving
 *
 * This function safely transforms HTML from the frontend to work on custom domains:
 * - Rewrites /u/:owner/ links to /
 * - Points navigation links to main domain
 * - Injects custom domain username for client-side use
 *
 * @param htmlResponse - Response from frontend containing profile HTML
 * @param owner - Username of the profile owner
 * @param mainDomain - Main domain for navigation links
 * @returns Transformed Response with rewritten HTML
 */
export async function rewriteProfileHtml(
  htmlResponse: Response,
  owner: string,
  mainDomain: string
): Promise<Response> {
  // Use HTMLRewriter for safe, proper HTML parsing and transformation
  const rewriter = new HTMLRewriter()
    // Rewrite profile links
    .on('a', new RewriteProfileLinksHandler(owner))
    // Rewrite navigation links
    .on('a', new RewriteNavigationLinksHandler(mainDomain))
    // Inject custom domain username
    .on('head', new InjectCustomDomainScriptHandler(owner));

  // Transform the response
  return rewriter.transform(htmlResponse);
}
