const path = require('path');
const prettier = require('prettier');
const offline = process.env.VUE_APP_OFFLINE === 'true';

module.exports = {
    publicPath: '',
    productionSourceMap: !offline,
    chainWebpack: (config) => {
        if (offline) {
            config.plugins.delete('copy');
            config.plugins.delete('preload');
            config.plugins.delete('prefetch');
            config
                .plugin('html')
                .tap(([options]) => [
                    { ...options, template: 'src/offline.ejs', filename: 'download/vanity-eth.html', inject: false },
                ]);
            for (const asset of ['fonts', 'images']) {
                config.module.rule(asset).use('url-loader').options({ limit: true });
            }
        }

        // Disable thread-loader for Node 24 compatibility
        config.module.rule('js').uses.delete('thread-loader');

        // Worker Loader
        config.module
            .rule('worker')
            .test(/vanity\.js$/)
            .use('worker-loader')
            .loader('worker-loader')
            .options({
                inline: 'no-fallback',
                filename: 'vanity.js',
            })
            .end();
    },
    configureWebpack: {
        plugins: process.env.DEPLOY
            ? [
                  new (require('prerender-spa-plugin'))({
                      staticDir: path.join(__dirname, 'dist'),
                      routes: ['/'],
                      postProcess(renderedRoute) {
                          renderedRoute.html = prettier
                              .format(renderedRoute.html, { filepath: 'index.html', printWidth: 120 })
                              .replace('render', 'prerender')
                              .replace(/(data-v-[0-9a-f]+)=""/gm, '$1');
                          return renderedRoute;
                      },
                  }),
              ]
            : [],
    },
};
