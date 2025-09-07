const express=require('express');
const app=express();
require('dotenv').config();
require('./Database/db');
const port=process.env.PORT || 3000;

const userRouter=require('./Router/UserRouter');
app.use(express.json());
app.use('/api/users',userRouter);


app.listen(port,(err,result)=>{
    if(err) console.log(err);
    else console.log(`Server is running on port ${port}`);
})