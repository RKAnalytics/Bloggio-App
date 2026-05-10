require("dotenv").config();

const { createHmac, randomBytes } = require("crypto");
const prisma = require("../src/config/prisma");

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

  const user = await prisma.user.upsert({
    where: { email: "demo@example.com" },
    update: {},
    create: {
      name: "Demo User",
      email: "demo@example.com",
      salt,
      password,
      profilePicUrl: defaultProfilePicUrl(),
    },
  });

  await prisma.blog.create({
    data: {
      title: "Demo Blog",
      body: "This row was created by the optional PostgreSQL seed script.",
      coverImageUrl: null,
      createdById: user.id,
    },
  });

  console.log("Demo seed data applied");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
