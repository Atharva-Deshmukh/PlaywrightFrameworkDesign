// Application Constants
export const APP_CONSTANTS = {
  // CI points this at the Toolshop app running in Docker (see .github/actions/start-toolshop)
  API_BASE_URL: process.env.API_BASE_URL ?? 'https://api.practicesoftwaretesting.com',

  TIMEOUTS: {
    DEFAULT: 20000,
    LONG: 60000,
    VERYLONG: 120000,
    MEDIUM: 10000,
    SHORT: 5000,
    SMALL: 2000,
    NETWORK_IDLE: 500
  },
  
  ENVIRONMENT: {
    DEVELOPMENT: 'development',
    STAGING: 'staging',
    PRODUCTION: 'production'
  },
  
  BROWSER: {
    CHROMIUM: 'chromium',
    FIREFOX: 'firefox',
    WEBKIT: 'webkit'
  }
};
