import createMiddleware from 'next-intl/middleware';
import { routing } from './intl/routing';

export const proxy = createMiddleware(routing);
export default proxy;

export const config = {
  // Match all pathnames except for:
  // - API routes
  // - Next.js internals (_next)
  // - Static files (images, favicon, etc.)
  matcher: [
    '/((?!api|_next|images|fonts|.*\\..*|favicon.ico).*)'
  ]
};
