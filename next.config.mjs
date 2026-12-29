export default {
  devIndicators: false,
  webpack(config, { isServer, webpack }) {
    // PptxGenJS also ships Node download paths. Browser exports use Blob only.
    if (!isServer) {
      config.plugins.push(new webpack.IgnorePlugin({
        resourceRegExp: /^node:(fs|https)$/,
        contextRegExp: /pptxgenjs/,
      }));
    }
    return config;
  },
};
