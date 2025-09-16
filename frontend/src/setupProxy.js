const { createProxyMiddleware } = require('http-proxy-middleware');

module.exports = function(app) {
  app.use(
    '/api/ai',
    createProxyMiddleware({
      target: 'http://localhost:5000', // Adjust to your backend port if different
      changeOrigin: true,
      pathRewrite: {
        '^/api/ai': '/ai',
      },
    })
  );
};
