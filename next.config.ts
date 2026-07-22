import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // As fotos dos presentes são coladas pelos noivos no painel, vindas de
    // lojas variadas — por isso qualquer host https é aceito.
    remotePatterns: [{ protocol: "https", hostname: "**" }],
  },
};

export default nextConfig;
