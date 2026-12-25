const express = require("express");
const cors = require("cors");
const scoreRoutes = require("./routes/scoreRoutes");

const app = express();
const PORT = Number(process.env.PORT) || 4000;

app.use(cors());
app.use(express.json());

app.get("/health", (req, res) => {
  res.status(200).json({
    status: "ok",
    service: "truck-game-server",
    timestamp: new Date().toISOString(),
  });
});

app.use("/api", scoreRoutes);

app.use((req, res) => {
  res.status(404).json({ error: "Not found" });
});

app.use((err, req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    return res.status(400).json({ error: "Invalid JSON body" });
  }
  console.error(err);
  return res.status(500).json({ error: "Internal server error" });
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Truck game server listening on http://localhost:${PORT}`);
  });
}

module.exports = app;
