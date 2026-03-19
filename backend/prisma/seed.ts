import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const SALT_ROUNDS = 12;

async function main() {
  console.log('Starting Task Management seed...');

  // Hash passwords
  const adminHash = await bcrypt.hash('Admin@123', SALT_ROUNDS);
  const userHash = await bcrypt.hash('User@123', SALT_ROUNDS);

  // Clean existing data for a fresh start
  await prisma.task.deleteMany();
  await prisma.emailVerification.deleteMany();
  await prisma.refreshToken.deleteMany();
  await prisma.user.deleteMany();

  // Create Admin
  const admin = await prisma.user.create({
    data: {
      email: 'admin@test.com',
      name: 'System Administrator',
      passwordHash: adminHash,
      role: 'ADMIN',
      isVerified: true,
    },
  });

  // Create User
  const user = await prisma.user.create({
    data: {
      email: 'user@test.com',
      name: 'Regular User',
      passwordHash: userHash,
      role: 'USER',
      isVerified: true,
    },
  });

  console.log('Base users created.');

  // Create Sample Tasks
  const tasks = [
    {
      title: 'Design Database Schema',
      description: 'Define tables for users and tasks with relationships.',
      status: 'COMPLETED',
      assignedToId: admin.id,
    },
    {
      title: 'Implement Auth Flow',
      description: 'Setup JWT and RBAC middleware.',
      status: 'PENDING',
      assignedToId: admin.id,
    },
    {
      title: 'Update Task Status',
      description: 'Change the status of this task to COMPLETED from the dashboard.',
      status: 'PENDING',
      assignedToId: user.id,
    },
    {
      title: 'Review System Architecture',
      description: 'Check if the two-role system is correctly implemented.',
      status: 'PENDING',
      assignedToId: user.id,
    }
  ];

  for (const task of tasks) {
    await prisma.task.create({ data: task });
  }

  console.log('Sample tasks assigned.');

  console.table([
    { email: admin.email, role: admin.role, tasks: 2 },
    { email: user.email, role: user.role, tasks: 2 },
  ]);

  console.log('\nLogin Credentials:');
  console.log('  ADMIN: admin@test.com / Admin@123');
  console.log('  USER:  user@test.com  / User@123');
}

main()
  .catch((e) => {
    console.error('Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
