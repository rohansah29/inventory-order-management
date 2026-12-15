const mongoose=require("mongoose")

// snapshot of product at the time of order (price/name can change later)
const orderItemSchema=mongoose.Schema({
    productID:{type:mongoose.Schema.Types.ObjectId,ref:"product",required:true},
    name:String,
    sku:String,
    price:Number,
    quantity:{type:Number,required:true,min:1},
    subtotal:Number
},{
    _id:false
})

// every status change is recorded -> complete order history
const statusHistorySchema=mongoose.Schema({
    status:String,
    changedBy:{type:mongoose.Schema.Types.ObjectId,ref:"user"},
    username:String,
    note:String,
    date:{type:Date,default:Date.now}
},{
    _id:false
})

const orderSchema=mongoose.Schema({
    orderNumber:{type:String,required:true,unique:true},
    customerName:{type:String,required:true,trim:true},
    customerEmail:{type:String,default:"",trim:true},
    items:{type:[orderItemSchema],required:true},
    totalAmount:{type:Number,required:true,min:0},
    status:{type:String,enum:["pending","completed","cancelled"],default:"pending"},
    createdBy:{type:mongoose.Schema.Types.ObjectId,ref:"user"},
    createdByName:String,
    statusHistory:[statusHistorySchema]
},{
    versionKey:false,
    timestamps:true
})

orderSchema.index({status:1})

const OrderModel=mongoose.model("order",orderSchema)

module.exports={
    OrderModel
}
