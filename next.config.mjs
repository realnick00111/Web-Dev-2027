// PAGES_BASE_PATH is set by the GitHub Pages workflow (e.g. "/Web-Dev-2027").
// Locally it's empty, so `npm run dev` still serves at http://localhost:3000/.
const basePath = process.env.PAGES_BASE_PATH || '';

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export', // static site in ./out
  basePath,
  trailingSlash: true, // /play/1/ → out/play/1/index.html, which GitHub Pages serves directly
  images: { unoptimized: true },
};
export default nextConfig;
