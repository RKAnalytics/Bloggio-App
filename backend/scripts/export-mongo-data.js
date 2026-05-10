require("dotenv").config();

const { spawnSync } = require("child_process");
const fs = require("fs");
const path = require("path");

const exportDir =
  process.env.MONGO_EXPORT_DIR || path.resolve(__dirname, "../data/mongo-export");

const collections = [
  ["users", "users.json"],
  ["blogs", "blogs.json"],
  ["comments", "comments.json"],
];

function main() {
  if (!process.env.MONGO_URL) {
    throw new Error("MONGO_URL is required only for exporting legacy MongoDB data");
  }

  fs.mkdirSync(exportDir, { recursive: true });

  for (const [collection, fileName] of collections) {
    const out = path.join(exportDir, fileName);
    const result = spawnSync(
      "mongoexport",
      [
        "--uri",
        process.env.MONGO_URL,
        "--collection",
        collection,
        "--jsonArray",
        "--out",
        out,
      ],
      { stdio: "inherit" },
    );

    if (result.status !== 0) {
      throw new Error(`mongoexport failed for collection ${collection}`);
    }
  }

  console.log(`MongoDB exports written to ${exportDir}`);
}

try {
  main();
} catch (error) {
  console.error(error);
  process.exitCode = 1;
}
