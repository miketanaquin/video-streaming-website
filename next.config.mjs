/** @type {import("next").NextConfig} */
const config = {
  ...(process.env.MILOCINEMA_PLAYWRIGHT === "1" ? { distDir: ".next-playwright" } : {}),
  async redirects() {
    return [{ source: "/explore", destination: "/movies", permanent: true }];
  },
};

export default config;
