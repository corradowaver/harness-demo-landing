export default {
  webServer:{command:'npm run build && npx --no-install vite preview --port 4193 --strictPort --host 127.0.0.1',url:'http://127.0.0.1:4193'},
  use:{baseURL:'http://127.0.0.1:4193'}
}
