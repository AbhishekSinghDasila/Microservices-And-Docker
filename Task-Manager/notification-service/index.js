const amqp = require('amqplib');

let channel, connection;

async function start(retries = 20, delay = 5000) {
    while (retries > 0) {
        try {
            console.log("Trying to connect to RabbitMQ...");

            connection = await amqp.connect("amqp://guest:guest@rabbitmq:5672");
            channel = await connection.createChannel();

            await channel.assertQueue("task_created");

            console.log("✅ Notification Service is listening to messages");

            channel.consume("task_created", (msg) => {
                const taskData = JSON.parse(msg.content.toString());

                console.log("📢 Notification: NEW TASK:", taskData.title);
                console.log("Full Data:", taskData);

                channel.ack(msg);
            });

            return; // ✅ exit loop after success

        } catch (error) {
            console.error("❌ RabbitMQ Connection Error:", error.message);

            retries--;
            console.log("Retries left:", retries);

            await new Promise(res => setTimeout(res, delay)); // ⏳ wait before retry
        }
    }

    console.log("🚨 Failed to connect to RabbitMQ after retries");
}

start();