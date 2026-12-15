const mongoose=require("mongoose")

const notificationSchema=mongoose.Schema({
    productID:{type:mongoose.Schema.Types.ObjectId,ref:"product"},
    sku:String,
    message:String,
    quantity:Number,
    isRead:{type:Boolean,default:false}
},{
    versionKey:false,
    timestamps:true
})

const NotificationModel=mongoose.model("notification",notificationSchema)

module.exports={
    NotificationModel
}
