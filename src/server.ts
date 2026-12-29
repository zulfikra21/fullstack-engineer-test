import { createApp } from "./app.js";

const port = Number(process.env.PORT ?? 3000);
const app = createApp();

app.listen(port, "0.0.0.0", () => {
  console.info(JSON.stringify({
    level: "info",
    event: "server_started",
    port,
  }));
});
