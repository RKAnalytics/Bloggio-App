require("dotenv").config();

const { createHmac, randomBytes } = require("crypto");
const { pool, query } = require("../src/config/db");

function defaultProfilePicUrl() {
  return `https://${process.env.AWS_BUCKET_NAME}.s3.${process.env.AWS_REGION}.amazonaws.com/defaults/avatar.jpg`;
}

async function main() {
  if (process.env.SEED_DEMO_DATA !== "true") {
    console.log("No seed data applied. Set SEED_DEMO_DATA=true to create demo rows.");
    return;
  }

  const salt = randomBytes(16).toString();
  const password = createHmac("sha256", salt).update("password").digest("hex");

  const userResult = await query(
    `
      INSERT INTO users (name, email, salt, password, profile_pic_url)
      VALUES ($1, $2, $3, $4, $5)
      ON CONFLICT (email) DO UPDATE SET email = EXCLUDED.email
      RETURNING *
    `,
    ["Demo User", "demo@example.com", salt, password, defaultProfilePicUrl()],
  );

  await query(
    `
      INSERT INTO blogs (title, body, cover_image_url, created_by_id)
      VALUES ($1, $2, $3, $4)
    `,
    [
      "Demo Blog",
      "This row was created by the optional PostgreSQL seed script.",
      null,
      userResult.rows[0].id,
    ],
  );

  console.log("Demo seed data applied");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
