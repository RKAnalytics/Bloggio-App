const { query } = require("./db");

async function connectToPostgreSQL() {
  await query("SELECT 1");
}

module.exports = { connectToPostgreSQL };
