process.env.NODE_ENV = 'test';
process.env.MONGO_URL ??= 'mongodb://127.0.0.1:27117';
process.env.MONGO_DB ??= `analytics_test_${process.pid}`;
process.env.APP_URL ??= 'http://localhost:4700';
process.env.JWT_ACCESS_SECRET ??= 'test-access-secret-with-at-least-32-chars';
process.env.COOKIE_SECURE ??= 'false';
