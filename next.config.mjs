/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    // No remote images in the MVP; keeps Docker images simple.
    unoptimized: true,
  },
};

export default nextConfig;
