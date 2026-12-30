// PM2 config for a plain VPS without Docker:
//   npm i -g pm2 && pm2 start ecosystem.config.js && pm2 save && pm2 startup
// Put the secrets in aspcs-web-main-backend/.env first (see SETUP_GUIDE.md).
module.exports = {
  apps: [
    {
      name: "aspcs-backend",
      cwd: "./aspcs-web-main-backend",
      script: "dist/index.js",
      env: { NODE_ENV: "production", PORT: 4000, DATA_DIR: "/var/lib/aspcs" },
      max_memory_restart: "400M",
    },
    {
      name: "aspcs-frontend",
      cwd: "./aspcs-web-main",
      script: "node_modules/next/dist/bin/next",
      args: "start -p 3000",
      env: { NODE_ENV: "production", BACKEND_URL: "http://127.0.0.1:4000" },
      max_memory_restart: "600M",
    },
  ],
};
