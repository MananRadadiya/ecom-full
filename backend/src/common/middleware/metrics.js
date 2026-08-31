const client = require('prom-client');

// Create a Registry which registers the metrics
const register = new client.Registry();

// Add a default label which is added to all metrics
register.setDefaultLabels({
  app: 'groceryhub-api'
});

// Enable the collection of default metrics
client.collectDefaultMetrics({ register });

// Custom histogram for HTTP request durations
const httpRequestDurationMicroseconds = new client.Histogram({
  name: 'http_request_duration_seconds',
  help: 'Duration of HTTP requests in seconds',
  labelNames: ['method', 'route', 'code'],
  buckets: [0.1, 0.3, 0.5, 0.7, 1, 3, 5, 7, 10]
});

// Register the histogram
register.registerMetric(httpRequestDurationMicroseconds);

// Middleware to track HTTP requests
const metricsMiddleware = (req, res, next) => {
  const startEpoch = Date.now();
  res.on('finish', () => {
    const responseTimeInMs = Date.now() - startEpoch;
    httpRequestDurationMicroseconds
      .labels(req.method, req.route ? req.route.path : req.path, res.statusCode)
      .observe(responseTimeInMs / 1000);
  });
  next();
};

const getMetrics = async (req, res) => {
  res.setHeader('Content-Type', register.contentType);
  res.send(await register.metrics());
};

module.exports = {
  metricsMiddleware,
  getMetrics
};
