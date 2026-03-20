/** @type {import('next').NextConfig} */
const nextConfig = {
  webpack: (config, { isServer }) => {
    config.externals.push("pino-pretty", "lokijs", "encoding");

    // Prevent WalletConnect from being bundled on the server side at all
    if (isServer) {
      config.externals.push(
        "@walletconnect/core",
        "@walletconnect/sign-client",
        "@walletconnect/universal-provider",
        "@walletconnect/ethereum-provider",
        "idb-keyval"
      );
    }

    return config;
  },
};

module.exports = nextConfig;