const express = require('express');
const mongoose = require('mongoose');
const amqp = require('amqplib');
const jwt = require('jsonwebtoken');

const app = express();
const PORT = process.env.PORT || 3002;
const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret';
const RABBITMQ_URI = process.env.RABBITMQ_URI || 'amqp://localhost';

app.use(express.json());

// ─── Health Check ────────────────────────────────────────────────
app.get('/health', (req, res) => {
  const dbState = mongoose.connection.readyState;
  const mqOk = !!channel;
  if (dbState === 1 && mqOk) {
    res.json({ status: 'ok', service: 'task-service', db: 'connected', mq: 'connected' });
  } else {
    res.status(503).json({ status: 'error', db: dbState === 1 ? 'ok' : 'down', mq: mqOk ? 'ok' : 'down' });
  }
});

// ─── MongoDB ─────────────────────────────────────────────────────
async function connectDB() {
  try {
    await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 5000 });
    console.log('[task-service] Connected to MongoDB');
  } catch (err) {
    console.error('[task-service] MongoDB error:', err.message);
    setTimeout(connectDB, 5000);
  }
}

// ─── Schema ──────────────────────────────────────────────────────
const TaskSchema = new mongoose.Schema({
  title:       { type: String, required: true, trim: true },
  description: { type: String, trim: true },
  userId:      { type: String, required: true },
  status:      { type: String, enum: ['todo', 'in-progress', 'done'], default: 'todo' },
  priority:    { type: String, enum: ['low', 'medium', 'high'], default: 'medium' },
  dueDate:     { type: Date },
  createdAt:   { type: Date, default: Date.now },
  updatedAt:   { type: Date, default: Date.now },
});

const Task = mongoose.model('Task', TaskSchema);

// ─── RabbitMQ ─────────────────────────────────────────────────────
let channel, connection;

async function connectRabbitMQ(retries = 20, delay = 5000) {
  while (retries > 0) {
    try {
      connection = await amqp.connect(RABBITMQ_URI);
      channel = await connection.createChannel();
      await channel.assertQueue('task_created', { durable: true });
      await channel.assertQueue('task_updated', { durable: true });
      console.log('[task-service] Connected to RabbitMQ');

      connection.on('error', (err) => {
        console.error('[task-service] RabbitMQ connection error:', err.message);
        channel = null;
        setTimeout(() => connectRabbitMQ(), 5000);
      });
      return;
    } catch (err) {
      console.error('[task-service] RabbitMQ error:', err.message, `Retries left: ${--retries}`);
      await new Promise(r => setTimeout(r, delay));
    }
  }
  console.error('[task-service] Failed to connect to RabbitMQ after retries');
}

function publishEvent(queue, payload) {
  if (!channel) {
    console.warn('[task-service] RabbitMQ not ready, skipping event publish');
    return;
  }
  channel.sendToQueue(queue, Buffer.from(JSON.stringify(payload)), { persistent: true });
}

// ─── Auth Middleware ──────────────────────────────────────────────
function authMiddleware(req, res, next) {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'No token provided' });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired token' });
  }
}

// ─── Routes ──────────────────────────────────────────────────────

// Get all tasks for logged-in user
app.get('/tasks', authMiddleware, async (req, res) => {
  try {
    const { status, priority } = req.query;
    const filter = { userId: req.user.id };
    if (status) filter.status = status;
    if (priority) filter.priority = priority;

    const tasks = await Task.find(filter).sort({ createdAt: -1 });
    res.json(tasks);
  } catch (err) {
    console.error('[task-service] GET /tasks error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get single task
app.get('/tasks/:id', authMiddleware, async (req, res) => {
  try {
    const task = await Task.findOne({ _id: req.params.id, userId: req.user.id });
    if (!task) return res.status(404).json({ error: 'Task not found' });
    res.json(task);
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create task
app.post('/tasks', authMiddleware, async (req, res) => {
  try {
    const { title, description, priority, dueDate } = req.body;
    if (!title) return res.status(400).json({ error: 'title is required' });

    const task = new Task({
      title, description, priority, dueDate,
      userId: req.user.id,
    });
    await task.save();

    publishEvent('task_created', {
      taskId: task._id,
      userId: task.userId,
      title: task.title,
      priority: task.priority,
      createdAt: task.createdAt,
    });

    res.status(201).json(task);
  } catch (err) {
    console.error('[task-service] POST /tasks error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update task
app.put('/tasks/:id', authMiddleware, async (req, res) => {
  try {
    const updates = { ...req.body, updatedAt: new Date() };
    delete updates.userId; // prevent ownership change

    const task = await Task.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.id },
      updates,
      { new: true, runValidators: true }
    );
    if (!task) return res.status(404).json({ error: 'Task not found' });

    publishEvent('task_updated', {
      taskId: task._id,
      userId: task.userId,
      status: task.status,
      title: task.title,
    });

    res.json(task);
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete task
app.delete('/tasks/:id', authMiddleware, async (req, res) => {
  try {
    const task = await Task.findOneAndDelete({ _id: req.params.id, userId: req.user.id });
    if (!task) return res.status(404).json({ error: 'Task not found' });
    res.json({ message: 'Task deleted', id: req.params.id });
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ─── Start ───────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`[task-service] Listening on port ${PORT}`);
  connectDB();
  connectRabbitMQ();
});
