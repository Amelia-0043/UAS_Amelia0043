/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    serverActions: {
      // Admin dapat mengunggah gambar produk maksimal 2 MB (base64 ~2,7 MB).
      bodySizeLimit: '4mb',
    },
  },
};

export default nextConfig;
