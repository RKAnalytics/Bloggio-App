require("dotenv").config();

const fs = require("fs");
const path = require("path");
const { pool, query, transaction } = require("../src/config/db");

const exportDir =
  process.env.MONGO_EXPORT_DIR || path.resolve(__dirname, "../data/mongo-export");

function readExport(fileName) {
  const filePath = path.join(exportDir, fileName);
  if (!fs.existsSync(filePath)) return [];

  const raw = fs.readFileSync(filePath, "utf8").trim();
  if (!raw) return [];

  if (raw.startsWith("[")) return JSON.parse(raw);
  return raw
    .split(/\r?\n/)
    .filter(Boolean)
    .map((line) => JSON.parse(line));
}

function mongoId(value) {
  if (!value) return null;
  if (typeof value === "string") return value;
  if (value.$oid) return value.$oid;
  return String(value);
}

function mongoDate(value) {
  if (!value) return new Date();
  if (value instanceof Date) return value;
  if (value.$date) return new Date(value.$date);
  return new Date(value);
}

function defaultProfilePicUrl() {
  return `https://${process.env.AWS_BUCKET_NAME}.s3.${process.env.AWS_REGION}.amazonaws.com/defaults/avatar.jpg`;
}

async function findIdByLegacyId(client, table, legacyMongoId) {
  if (!legacyMongoId) return null;
  const result = await client.query(
    `SELECT id FROM ${table} WHERE legacy_mongo_id = $1 LIMIT 1`,
    [legacyMongoId],
  );
  return result.rows[0]?.id ?? null;
}

async function importUsers(client, users) {
  for (const user of users) {
    const legacyMongoId = mongoId(user._id);
    await client.query(
      `
        INSERT INTO "users"
          (legacy_mongo_id, name, email, salt, password, profile_pic_url, created_at, updated_at)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        ON CONFLICT (legacy_mongo_id) DO UPDATE SET
          name = EXCLUDED.name,
          email = EXCLUDED.email,
          salt = EXCLUDED.salt,
          password = EXCLUDED.password,
          profile_pic_url = EXCLUDED.profile_pic_url,
          created_at = EXCLUDED.created_at,
          updated_at = EXCLUDED.updated_at
      `,
      [
        legacyMongoId,
        user.name,
        user.email,
        user.salt,
        user.password,
        user.profilePicUrl ?? defaultProfilePicUrl(),
        mongoDate(user.createdAt),
        mongoDate(user.updatedAt),
      ],
    );
  }
}

async function importBlogs(client, blogs) {
  for (const blog of blogs) {
    const legacyMongoId = mongoId(blog._id);
    const authorLegacyId = mongoId(blog.createdBy);
    const authorId = await findIdByLegacyId(client, "users", authorLegacyId);

    await client.query(
      `
        INSERT INTO "blogs"
          (legacy_mongo_id, title, body, cover_image_url, created_by_id, created_at, updated_at)
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        ON CONFLICT (legacy_mongo_id) DO UPDATE SET
          title = EXCLUDED.title,
          body = EXCLUDED.body,
          cover_image_url = EXCLUDED.cover_image_url,
          created_by_id = EXCLUDED.created_by_id,
          created_at = EXCLUDED.created_at,
          updated_at = EXCLUDED.updated_at
      `,
      [
        legacyMongoId,
        blog.title,
        blog.body,
        blog.coverImageUrl ?? null,
        authorId,
        mongoDate(blog.createdAt),
        mongoDate(blog.updatedAt),
      ],
    );
  }
}

async function importComments(client, comments) {
  for (const comment of comments) {
    const legacyMongoId = mongoId(comment._id);
    const blogLegacyId = mongoId(comment.blogID);
    const userLegacyId = mongoId(comment.createdBy);

    const [blogId, userId] = await Promise.all([
      findIdByLegacyId(client, "blogs", blogLegacyId),
      findIdByLegacyId(client, "users", userLegacyId),
    ]);

    if (!blogId || !userId) {
      console.warn(`Skipping comment ${legacyMongoId}: missing related blog or user`);
      continue;
    }

    await client.query(
      `
        INSERT INTO "comments"
          (legacy_mongo_id, content, blog_id, created_by_id, created_at, updated_at)
        VALUES ($1, $2, $3, $4, $5, $6)
        ON CONFLICT (legacy_mongo_id) DO UPDATE SET
          content = EXCLUDED.content,
          blog_id = EXCLUDED.blog_id,
          created_by_id = EXCLUDED.created_by_id,
          created_at = EXCLUDED.created_at,
          updated_at = EXCLUDED.updated_at
      `,
      [
        legacyMongoId,
        comment.content,
        blogId,
        userId,
        mongoDate(comment.createdAt),
        mongoDate(comment.updatedAt),
      ],
    );
  }
}

async function main() {
  const users = readExport("users.json");
  const blogs = readExport("blogs.json");
  const comments = readExport("comments.json");

  console.log(`Importing ${users.length} users, ${blogs.length} blogs, ${comments.length} comments`);

  await query(fs.readFileSync(path.resolve(__dirname, "../sql/schema.sql"), "utf8"));
  await transaction(async (client) => {
    await importUsers(client, users);
    await importBlogs(client, blogs);
    await importComments(client, comments);
  });

  console.log("Mongo export import complete");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
