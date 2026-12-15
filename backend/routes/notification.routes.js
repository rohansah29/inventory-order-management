const express=require("express")
const mongoose=require("mongoose")
const { NotificationModel } = require("../models/notificationModel")
const { auth } = require("../middlewares/auth.middleware")

const notificationRouter=express.Router()

notificationRouter.use(auth)

// Get notifications (unread first)
notificationRouter.get("/",async(req,res)=>{
    try {
        const notifications=await NotificationModel.find().sort({isRead:1,updatedAt:-1}).limit(50)
        const unread=await NotificationModel.countDocuments({isRead:false})
        res.status(200).json({ notifications, unread });
    } catch (error) {
        res.status(500).json({ error: "Failed to fetch notifications" });
    }
})

// Mark all as read
notificationRouter.patch("/read-all",async(req,res)=>{
    try {
        await NotificationModel.updateMany({isRead:false},{isRead:true})
        res.status(200).json({ msg: "All notifications marked as read" });
    } catch (error) {
        res.status(500).json({ error: "Failed to update notifications" });
    }
})

// Mark one as read
notificationRouter.patch("/:id/read",async(req,res)=>{
    if(!mongoose.Types.ObjectId.isValid(req.params.id)){
        return res.status(400).json({ error: "Invalid notification id" });
    }
    try {
        const notification=await NotificationModel.findByIdAndUpdate(req.params.id,{isRead:true},{new:true})
        if(!notification){
            return res.status(404).json({ error: "Notification not found" });
        }
        res.status(200).json({ msg: "Notification marked as read", notification });
    } catch (error) {
        res.status(500).json({ error: "Failed to update notification" });
    }
})

module.exports={
    notificationRouter
}
