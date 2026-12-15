const express=require("express")
const cors=require("cors")
require("dotenv").config()
const { connection } = require("./config/db")
const { userRouter } = require("./routes/user.routes")
const { productRouter } = require("./routes/product.routes")
const { orderRouter } = require("./routes/order.routes")
const { dashboardRouter } = require("./routes/dashboard.routes")
const { notificationRouter } = require("./routes/notification.routes")

const app=express()

app.use(cors())
app.use(express.json())

app.get("/",(req,res)=>{
    res.send({"msg":"Inventory & Order Management API"})
})

app.use("/users",userRouter)
app.use("/products",productRouter)
app.use("/orders",orderRouter)
app.use("/dashboard",dashboardRouter)
app.use("/notifications",notificationRouter)

// unknown routes
app.use((req,res)=>{
    res.status(404).json({error:"Route not found"})
})

// invalid JSON body or any unhandled error
app.use((err,req,res,next)=>{
    if(err.type==="entity.parse.failed"){
        return res.status(400).json({error:"Invalid JSON body"})
    }
    console.log(err)
    res.status(500).json({error:"Something went wrong"})
})

const PORT=process.env.PORT || 8080

app.listen(PORT,async()=>{
    try {
        await connection
        console.log("Connected to DB")
    } catch (error) {
        console.log("Cannot connect to DB")
        console.log(error)
    }
    console.log(`Server is running at port ${PORT}`)
})
