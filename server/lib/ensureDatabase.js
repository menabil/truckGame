const mongoose = require("mongoose");

function ensureDatabase(res) {
  if (mongoose.connection.readyState !== 1) {
    res.status(503).json({ error: "Database is not connected" });
    return false;
  }
  return true;
}

module.exports = ensureDatabase;
