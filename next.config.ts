import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Put score preview metadata in <head> for messaging unfurlers.
  htmlLimitedBots: /.*/,
};

export default nextConfig;
