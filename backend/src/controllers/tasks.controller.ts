import { Request, Response } from 'express';
import * as taskService from '../services/tasks.service';

export async function createTaskHandler(req: Request, res: Response): Promise<void> {
  try {
    const { title, description, assignedToId } = req.body;
    if (!title || !assignedToId) {
       res.status(400).json({ error: 'Title and assignedToId are required' });
       return;
    }
    const result = await taskService.createTask(title, description, assignedToId);
    res.status(201).json(result);
  } catch (err: any) {
    res.status(err.status || 500).json({ error: err.message || 'Failed to create task' });
  }
}

export async function getAllTasksHandler(req: Request, res: Response): Promise<void> {
  try {
    const result = await taskService.getAllTasks();
    res.status(200).json({ tasks: result });
  } catch (err: any) {
    res.status(err.status || 500).json({ error: err.message || 'Failed to fetch tasks' });
  }
}

export async function getMyTasksHandler(req: Request, res: Response): Promise<void> {
  try {
    const userId = req.user?.id;
    if (!userId) {
       res.status(401).json({ error: 'User not authenticated' });
       return;
    }
    const result = await taskService.getUserTasks(userId);
    res.status(200).json({ tasks: result });
  } catch (err: any) {
    res.status(err.status || 500).json({ error: err.message || 'Failed to fetch user tasks' });
  }
}

export async function updateTaskStatusHandler(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const userId = req.user?.id;
    const userRole = req.user?.role;

    if (!userId || !userRole) {
       res.status(401).json({ error: 'User not authenticated' });
       return;
    }

    if (!['PENDING', 'COMPLETED'].includes(status)) {
       res.status(400).json({ error: 'Invalid status value' });
       return;
    }

    const result = await taskService.updateTaskStatus(id, userId, status, userRole);
    res.status(200).json(result);
  } catch (err: any) {
    res.status(err.status || 500).json({ error: err.message || 'Failed to update task status' });
  }
}
