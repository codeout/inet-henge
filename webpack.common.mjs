import webpack from "webpack";

import pkg from "./package.json" with { type: "json" };

const banner = `
/*!
 * inet-henge  v${pkg.version}
 * @author ${pkg.author.name}
 * @license ${pkg.license}
 * Copyright (c) 2016-2024 Shintaro Kojima
 */
`;

export default {
  entry: "./src/diagram",
  output: {
    path: import.meta.dirname,
    libraryTarget: "umd",
  },
  resolve: {
    extensions: [".ts", ".js"],
  },
  module: {
    rules: [
      {
        test: /\.ts$/,
        use: ["ts-loader"],
      },
    ],
  },
  externals: {
    webcola: "cola",
    d3: "d3",
  },
  devtool: "source-map",
  plugins: [new webpack.BannerPlugin({ banner: banner.trim(), raw: true })],
};
