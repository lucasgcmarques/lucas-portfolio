import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Projetos que foram juntados: o endereço antigo leva ao projeto novo.
  async redirects() {
    return [
      { source: "/portfolio/coachella-luisa-sonza", destination: "/portfolio/turne-brutal-paraiso-luisa-sonza", permanent: true },
      {
        source: "/:lang(en|fr)/portfolio/coachella-luisa-sonza",
        destination: "/:lang/portfolio/turne-brutal-paraiso-luisa-sonza",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
