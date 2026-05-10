const prisma = require("./prisma");

async function connectToPostgreSQL() {
  return prisma.$connect();
}

module.exports = { connectToPostgreSQL };
