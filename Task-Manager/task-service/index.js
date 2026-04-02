const express= require('express')                 // loading libraries
const mongoose= require('mongoose')
const bodyParser= require('body-parser')
const amqp= require('amqplib')


const app= express()                              // creating express app>
const port =3002

app.use(bodyParser.json())                 // enabling json body parser

mongoose.connect('mongodb://mongo:27017/tasks',)
    .then(()=> console.log("Connected to MongoDB"))
    .catch(err=> console.error("MongoDB Connection Error: ",err));


const TaskSchema= new mongoose.Schema({               // Created The DB-Schema
    title: String,
    description: String,
    userId: String,
    createdAt:{
        type: Date,
        default: Date.now
    }
});

const Task= mongoose.model('Task',TaskSchema);

let channel, connection;                         //global variable to store rabbitMQ 

async function connectRabbitMQWithRetry(retries=20, 
    delay=5000)
    { while(retries>0)
    {
        try{
            connection= await amqp.connect("amqp://guest:guest@rabbitmq:5672");          // creaating connection on chanel and queue exist or create queue
            channel= await connection.createChannel();
            await channel.assertQueue("task_created");
            console.log("connected to RabbitMQ");
            return;
        }
        catch (error)
        {
            console.error("RabbitMQ Connection Error: ", error.message);
            retries--;
            console.error("Retrying again: ", retries);
            await new Promise(res => setTimeout(res,delay));
        }
    }
    
}

app.get('/tasks',async(req,res)=>                 // End point for the getting all the users
{
    const tasks= await Task.find();
    res.json(tasks);
})


// CReate an API

app.post('/tasks',async(req,res)=>
{
    const {title, description, userId}=req.body;

    try
    {
        const task= new Task({title, description,userId});
        await task.save();

        const message= { taskId : task._id, userId, title};

        if (!channel)
        {
            return res.status(503).json({error: "RabbitMQ not connected"})
        }

        channel.sendToQueue("task_created",Buffer.from(
            JSON.stringify(message)
        ));

        res.status(201).json(task);
    }
    catch(error)
    {
        console.error("Error Saving :", err);
        res.status(500).json({error: "Internal Server Error"});
    }
})


app.listen(port, ()=>                                                       // created a arrow fuction doing console.log
{
    console.log(`Task Service listening on port ${port}`)
    connectRabbitMQWithRetry();
})