const pages = process.env.TEST_PAGES === '1';
const baseURL = pages
  ? 'http://127.0.0.1:4194/harness-demo-landing/'
  : 'http://127.0.0.1:4193/';

export default {
  webServer: {
    command: pages
      ? 'node tests/pages-server.js'
      : 'npm run build && npx --no-install vite preview --port 4193 --strictPort --host 127.0.0.1',
    url: baseURL
  },
  use: { baseURL }
};
