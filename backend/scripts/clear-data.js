require("dotenv").config();
const { query } = require("../src/config/db");

async function clearData() {
  try {
    console.log("Clearing comments...");
    await query("DELETE FROM comments");
    console.log("Comments cleared");

    console.log("Clearing blogs...");
    await query("DELETE FROM blogs");
    console.log("Blogs cleared");

    console.log("Data cleared successfully!");
    process.exit(0);
  } catch (error) {
    console.error("Error clearing data:", error);
    process.exit(1);
  }
}

clearData();
