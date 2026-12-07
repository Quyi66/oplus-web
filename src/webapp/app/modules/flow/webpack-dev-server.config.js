const makeWebpackConfig = require('./make-webpack-config');
const path = require('path');

const config = makeWebpackConfig({
  devServer: true,
  // devtool: 'inline-source-map',
  devtool: 'eval',
  debug: true,
});

// config.watch = false;
config.watchOptions = {
  ignored: /node_modules/,
  aggregateTimeout: 5000,
  poll: 5000
}

config.devServer = {
  static: {
    directory: path.join(__dirname, 'dist'),
  },
  port: 2992,
  hot: false,
  allowedHosts: 'all',
  headers: {
    'Access-Control-Allow-Origin': '*'
  },
  watchFiles: {
    options: {
      ignored: /node_modules/,
      aggregateTimeout: 5000,
      poll: 5000
    },
  },
  devMiddleware: {
    publicPath: 'http://oplus-dev/oplus/base/app/modules/flow/dist/',
    writeToDisk: (filePath) => {
      // return true;
      return /oplus-flow\.[js|js\.map]/.test(filePath);
    },
  },
};

module.exports = config;
