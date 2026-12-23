/** One gutter for every page (DESIGN_SYSTEM §7.2): 20px mobile, 100px desktop at 1440. */
export const container = "mx-auto w-full max-w-[1440px] px-5 md:px-10 xl:px-[100px]";

export const siteUrl = () => (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
