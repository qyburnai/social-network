const rateLimit = require('express-rate-limit');

const createRateLimiter = (windowMs, max, message) => {
  return rateLimit({
    windowMs,
    max,
    message: { message },
    standardHeaders: true,
    legacyHeaders: false
  });
};

const authLimiter = createRateLimiter(
  15 * 60 * 1000,
  5,
  'Too many authentication attempts, please try again later'
);

const apiLimiter = createRateLimiter(
  15 * 60 * 1000,
  100,
  'Too many requests, please try again later'
);

const uploadLimiter = createRateLimiter(
  60 * 60 * 1000,
  20,
  'Too many uploads, please try again later'
);

module.exports = {
  authLimiter,
  apiLimiter,
  uploadLimiter
};
