require("dotenv").config();

const fs = require("fs");
const path = require("path");
const prisma = require("../src/config/prisma");

const exportDir = process.env.MONGO_EXPORT_DIR || path.resolve(__dirname, "../data/mongo-export");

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

async function importUsers(users) {
  for (const user of users) {
    const legacyMongoId = mongoId(user._id);
    await prisma.user.upsert({
      where: { legacyMongoId },
      update: {
        name: user.name,
        email: user.email,
        salt: user.salt,
        password: user.password,
        profilePicUrl: user.profilePicUrl ?? defaultProfilePicUrl(),
        createdAt: mongoDate(user.createdAt),
        updatedAt: mongoDate(user.updatedAt),
      },
      create: {
        legacyMongoId,
        name: user.name,
        email: user.email,
        salt: user.salt,
        password: user.password,
        profilePicUrl: user.profilePicUrl ?? defaultProfilePicUrl(),
        createdAt: mongoDate(user.createdAt),
        updatedAt: mongoDate(user.updatedAt),
      },
    });
  }
}

async function importBlogs(blogs) {
  for (const blog of blogs) {
    const legacyMongoId = mongoId(blog._id);
    const authorLegacyId = mongoId(blog.createdBy);
    const author = authorLegacyId
      ? await prisma.user.findUnique({ where: { legacyMongoId: authorLegacyId } })
      : null;

    await prisma.blog.upsert({
      where: { legacyMongoId },
      update: {
        title: blog.title,
        body: blog.body,
        coverImageUrl: blog.coverImageUrl ?? null,
        createdById: author?.id ?? null,
        createdAt: mongoDate(blog.createdAt),
        updatedAt: mongoDate(blog.updatedAt),
      },
      create: {
        legacyMongoId,
        title: blog.title,
        body: blog.body,
        coverImageUrl: blog.coverImageUrl ?? null,
        createdById: author?.id ?? null,
        createdAt: mongoDate(blog.createdAt),
        updatedAt: mongoDate(blog.updatedAt),
      },
    });
  }
}

async function importComments(comments) {
  for (const comment of comments) {
    const legacyMongoId = mongoId(comment._id);
    const blogLegacyId = mongoId(comment.blogID);
    const userLegacyId = mongoId(comment.createdBy);

    const [blog, user] = await Promise.all([
      prisma.blog.findUnique({ where: { legacyMongoId: blogLegacyId } }),
      prisma.user.findUnique({ where: { legacyMongoId: userLegacyId } }),
    ]);

    if (!blog || !user) {
      console.warn(`Skipping comment ${legacyMongoId}: missing related blog or user`);
      continue;
    }

    await prisma.comment.upsert({
      where: { legacyMongoId },
      update: {
        content: comment.content,
        blogID: blog.id,
        createdById: user.id,
        createdAt: mongoDate(comment.createdAt),
        updatedAt: mongoDate(comment.updatedAt),
      },
      create: {
        legacyMongoId,
        content: comment.content,
        blogID: blog.id,
        createdById: user.id,
        createdAt: mongoDate(comment.createdAt),
        updatedAt: mongoDate(comment.updatedAt),
      },
    });
  }
}

async function main() {
  const users = readExport("users.json");
  const blogs = readExport("blogs.json");
  const comments = readExport("comments.json");

  console.log(`Importing ${users.length} users, ${blogs.length} blogs, ${comments.length} comments`);

  await importUsers(users);
  await importBlogs(blogs);
  await importComments(comments);

  console.log("Mongo export import complete");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
