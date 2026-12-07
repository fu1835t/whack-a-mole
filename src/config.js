/* global __ENV__ */

const globalEnv = typeof __ENV__ !== 'undefined' ? __ENV__ : {};

const config = {
  GOOGLE_APP_SCRIPT_URL:
    globalEnv.GOOGLE_APP_SCRIPT_URL ||
    import.meta.env.VITE_GOOGLE_APP_SCRIPT_URL ||
    import.meta.env.GOOGLE_APP_SCRIPT_URL ||
    '',
  PASS_THRESHOLD: parseInt(
    globalEnv.PASS_THRESHOLD ||
    import.meta.env.VITE_PASS_THRESHOLD ||
    import.meta.env.PASS_THRESHOLD ||
    '200',
    10
  ),
  GAME_DURATION: parseInt(
    globalEnv.GAME_DURATION ||
    import.meta.env.VITE_GAME_DURATION ||
    import.meta.env.GAME_DURATION ||
    '45',
    10
  ),
};

export default config;
