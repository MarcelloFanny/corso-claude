// PM2: tiene il sito sempre acceso e lo riavvia dopo un crash o un riavvio del server.
// Avvio: pm2 start deploy/ecosystem.config.cjs && pm2 save && pm2 startup
module.exports = {
  apps: [{
    name: "archimedialab",
    cwd: __dirname + "/..",
    script: "server.js",
    node_args: "--env-file-if-exists=.env --disable-warning=ExperimentalWarning",
    env: { NODE_ENV: "production", PORT: 3000, TRUST_PROXY: 1 },
    max_memory_restart: "400M",
    time: true,
  }],
};
