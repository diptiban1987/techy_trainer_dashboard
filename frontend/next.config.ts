import type { NextConfig } from "next";
const nextConfig: NextConfig = {
  output: "export",
  basePath: "/techy_trainer_dashboard",
  images: {
    unoptimized: true,
  },
};
export default nextConfig;
