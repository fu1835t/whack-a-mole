/* global __ENV__ */

const globalEnv = typeof __ENV__ !== 'undefined' ? __ENV__ : {};

const DEFAULT_GAS_URL =
  'https://script.google.com/macros/s/AKfycbyJDwsczyXLlmgJ3yVG6MtI5OvboozkBAKKWqCvU_4AQpc86xf6qkyWXedmfnA-m6eE/exec';

const config = {
  GOOGLE_APP_SCRIPT_URL:
    globalEnv.GOOGLE_APP_SCRIPT_URL ||
    import.meta.env.VITE_GOOGLE_APP_SCRIPT_URL ||
    import.meta.env.GOOGLE_APP_SCRIPT_URL ||
    DEFAULT_GAS_URL,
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
