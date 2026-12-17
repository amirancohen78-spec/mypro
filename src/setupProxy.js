const { createProxyMiddleware } = require('http-proxy-middleware');

const apiProxy = createProxyMiddleware({
    target: 'http://127.0.0.1:5000',
    changeOrigin: true,
});

module.exports = function (app) {
    app.use((req, res, next) => {
        if (req.url.startsWith('/api')) {
            return apiProxy(req, res, next);
        }
        next();
    });
};
