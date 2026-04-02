const express= require('express')                 // loading libraries
const mongoose= require('mongoose')
const bodyParser= require('body-parser')

const app= express()                              // creating express app>
const port =3001

app.use(bodyParser.json())                 // enabling json body parser

// CONNECT TO MONGO-DB

mongoose.connect('mongodb://mongo:27017/users',)
    .then(()=> console.log("Connected to MongoDB"))
    .catch(err=> console.error("MongoDB Connection Error: ",err));

const UserSchema= new mongoose.Schema({               // Created The DB-Schema
    name: String,
    email: String
});

const User= mongoose.model('User',UserSchema);                   // create its model

app.get('/users',async(req,res)=>                 // End point for the getting all the users
{
    const users= await User.find();
    res.json(users);
})


app.post('/users',async(req,res)=>
{
    const {name,email}=req.body;

    try
    {
        const user= new User({name,email});
        await user.save();
        res.status(201).json(user);
    }
    catch(error)
    {
        console.error("Error Saving :", err);
        res.status(500).json({error: "Internal Server Error"});
    }
})

app.get('/',(req,res)=>{
    res.send('Hello World!')                                             // created a route and send request and response through tthe arrow function
})




app.listen(port, ()=>                                                       // created a arrow fuction doing console.log
{
    console.log(`User Service listening on port ${port}`)
})