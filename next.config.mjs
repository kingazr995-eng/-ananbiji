/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // 配置PWA相关选项
  // output: 'export',
  images: {
    unoptimized: true,
  },
};

export default nextConfig;