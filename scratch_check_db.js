const prisma = require('./src/config/prisma');

async function main() {
  const task = await prisma.task.findUnique({ where: { id: 1 } });
  console.log("Task 1:", task);
  const users = await prisma.user.findMany();
  console.log("Users:", users);
}

main().catch(console.error).finally(() => prisma.$disconnect());