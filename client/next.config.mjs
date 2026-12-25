/** @type {import('next').NextConfig} */
const nextConfig = {
  // Static export compatibility: every route renders to plain HTML/assets.
  output: "export",
  reactStrictMode: true,
  reactCompiler: true,
  images: {
    unoptimized: true,
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
