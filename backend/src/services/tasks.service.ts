import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function createTask(title: string, description: string | undefined, assignedToId: string) {
  return prisma.task.create({
    data: {
      title,
      description,
      assignedToId,
      status: 'PENDING',
    },
    include: {
      assignedTo: {
        select: { id: true, name: true, email: true },
      },
    },
  });
}

export async function getAllTasks() {
  return prisma.task.findMany({
    orderBy: { createdAt: 'desc' },
    include: {
      assignedTo: {
        select: { id: true, name: true, email: true },
      },
    },
  });
}

export async function getUserTasks(userId: string) {
  return prisma.task.findMany({
    where: { assignedToId: userId },
    orderBy: { createdAt: 'desc' },
  });
}

export async function updateTaskStatus(taskId: string, userId: string, status: string, userRole: string) {
  const task = await prisma.task.findUnique({
    where: { id: taskId },
  });

  if (!task) {
    throw { status: 404, message: 'Task not found' };
  }

  // Only allow if it's assigned to the user OR the user is an admin
  if (task.assignedToId !== userId && userRole !== 'ADMIN') {
    throw { status: 403, message: 'You are not authorized to update this task' };
  }

  return prisma.task.update({
    where: { id: taskId },
    data: { status },
  });
}
