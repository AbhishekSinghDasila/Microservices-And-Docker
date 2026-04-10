const express = require('express');
const mongoose = require('mongoose');
const amqp = require('amqplib');

const app = express();
const PORT = process.env.PORT || 3003;
const RABBITMQ_URI = process.env.RABBITMQ_URI || 'amqp://localhost';

app.use(express.json());

// ─── Health Check ────────────────────────────────────────────────
app.get('/health', (req, res) => {
  const dbState = mongoose.connection.readyState;
  res.json({
    status: dbState === 1 ? 'ok' : 'degraded',
    service: 'notification-service',
    db: dbState === 1 ? 'connected' : 'disconnected',
  });
});

// ─── MongoDB ─────────────────────────────────────────────────────
async function connectDB() {
  try {
    await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 5000 });
    console.log('[notification-service] Connected to MongoDB');
  } catch (err) {
    console.error('[notification-service] MongoDB error:', err.message);
    setTimeout(connectDB, 5000);
  }
}

// ─── Schema ──────────────────────────────────────────────────────
const NotificationSchema = new mongoose.Schema({
  userId:    { type: String, required: true },
  type:      { type: String, required: true },   // 'task_created' | 'task_updated'
  title:     { type: String, required: true },
  message:   { type: String },
  data:      { type: mongoose.Schema.Types.Mixed },
  read:      { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
});

const Notification = mongoose.model('Notification', NotificationSchema);

// ─── RabbitMQ Consumer ───────────────────────────────────────────
async function startConsumer(retries = 20, delay = 5000) {
  while (retries > 0) {
    try {
      const connection = await amqp.connect(RABBITMQ_URI);
      const channel = await connection.createChannel();

      await channel.assertQueue('task_created', { durable: true });
      await channel.assertQueue('task_updated', { durable: true });

      console.log('[notification-service] Listening for events...');

      channel.consume('task_created', async (msg) => {
        try {
          const data = JSON.parse(msg.content.toString());
          const notification = new Notification({
            userId:  data.userId,
            type:    'task_created',
            title:   'New task created',
            message: `Task "${data.title}" was created`,
            data,
          });
          await notification.save();
          console.log('[notification-service] Saved task_created notification for user', data.userId);
          channel.ack(msg);
        } catch (err) {
          console.error('[notification-service] Error processing task_created:', err.message);
          channel.nack(msg, false, false); // discard poison message
        }
      });

      channel.consume('task_updated', async (msg) => {
        try {
          const data = JSON.parse(msg.content.toString());
          const notification = new Notification({
            userId:  data.userId,
            type:    'task_updated',
            title:   'Task updated',
            message: `Task "${data.title}" status changed to "${data.status}"`,
            data,
          });
          await notification.save();
          console.log('[notification-service] Saved task_updated notification for user', data.userId);
          channel.ack(msg);
        } catch (err) {
          console.error('[notification-service] Error processing task_updated:', err.message);
          channel.nack(msg, false, false);
        }
      });

      connection.on('error', () => {
        console.error('[notification-service] RabbitMQ connection dropped, reconnecting...');
        setTimeout(startConsumer, 5000);
      });

      return;
    } catch (err) {
      console.error('[notification-service] RabbitMQ error:', err.message, `Retries left: ${--retries}`);
      await new Promise(r => setTimeout(r, delay));
    }
  }
}

// ─── REST endpoints (for frontend polling) ───────────────────────
// Get notifications for a user (called via gateway with JWT)
app.get('/notifications/:userId', async (req, res) => {
  try {
    const notifications = await Notification.find({ userId: req.params.userId })
      .sort({ createdAt: -1 })
      .limit(50);
    res.json(notifications);
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Mark as read
app.patch('/notifications/:id/read', async (req, res) => {
  try {
    const n = await Notification.findByIdAndUpdate(req.params.id, { read: true }, { new: true });
    if (!n) return res.status(404).json({ error: 'Not found' });
    res.json(n);
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ─── Start ───────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`[notification-service] Listening on port ${PORT}`);
  connectDB();
  startConsumer();
});
