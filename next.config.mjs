import withPWAInit from "@ducanh2912/next-pwa";

const isTauriProdBuild =
  Boolean(process.env.TAURI_ENV_PLATFORM) &&
  process.env.NODE_ENV === "production";

const withPWA = withPWAInit({
  dest: "public",
  disable: process.env.NODE_ENV === "development" || isTauriProdBuild,
  register: true,
  cacheOnFrontEndNav: true,
  aggressiveFrontEndNavCaching: true,
  reloadOnOnline: false,
  workboxOptions: {
    disableDevLogs: true,
  },
});

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  devIndicators: false,
  ...(isTauriProdBuild
    ? {
        output: "export",
        images: {
          unoptimized: true,
        },
      }
    : {}),
};

export default withPWA(nextConfig);
