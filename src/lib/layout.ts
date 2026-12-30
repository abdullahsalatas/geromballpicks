/** One gutter for every page (DESIGN_SYSTEM §7.2): 20px mobile, 40px tablet, 100px desktop at 1440. */
export const container = "mx-auto w-full max-w-page px-gutter-sm md:px-gutter-md xl:px-gutter-lg";

/** First block under the header on every non-home route (the home hero keeps its art-directed offset). */
export const pageTop = "pt-page-top md:pt-page-top-md";

export const siteUrl = () => (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");

/** One H1 for every non-home route: 34px mobile / 52px desktop (the home hero keeps its locked 27/64). */
export const pageTitle = "text-3xl leading-display font-bold tracking-tighter md:text-4xl md:tracking-display";
