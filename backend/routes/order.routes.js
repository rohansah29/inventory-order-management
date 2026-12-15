const express=require("express")
const mongoose=require("mongoose")
const { OrderModel } = require("../models/orderModel")
const { ProductModel } = require("../models/productModel")
const { auth } = require("../middlewares/auth.middleware")
const { checkRole } = require("../middlewares/role.middleware")
const { validate } = require("../middlewares/validate.middleware")
const { orderValidator, statusValidator } = require("../validators/order.validator")
const { checkLowStock } = require("../utils/lowStock")
const { AppError } = require("../utils/AppError")

const orderRouter=express.Router()

orderRouter.use(auth)

const generateOrderNumber=()=>{
    const random=Math.floor(1000+Math.random()*9000)
    return `ORD-${Date.now()}-${random}`
}

const escapeRegex=(text)=>text.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")

// Create order (admin + employee)
// Whole order runs inside ONE transaction -> either every product is deducted and the order is saved, or nothing.
orderRouter.post("/",checkRole("admin","employee"),validate(orderValidator),async(req,res)=>{
    const { customerName, customerEmail, items, userID, username } = req.body;

    // same product added twice -> merge into one line
    const merged={}
    items.forEach((item)=>{
        merged[item.productID]=(merged[item.productID] || 0)+item.quantity
    })

    const session=await mongoose.startSession()
    let order
    let updatedProducts=[]
    try {
        // withTransaction auto-retries on transient errors (e.g. write conflict from a concurrent order)
        await session.withTransaction(async()=>{
            const orderItems=[]
            const shortages=[]
            updatedProducts=[]
            let totalAmount=0

            for(const productID of Object.keys(merged)){
                const qty=merged[productID]

                // atomic "check and deduct": only matches when enough stock exists
                const product=await ProductModel.findOneAndUpdate(
                    { _id: productID, quantity: { $gte: qty } },
                    { $inc: { quantity: -qty } },
                    { new: true, session }
                )

                if(!product){
                    const existing=await ProductModel.findById(productID).session(session)
                    if(!existing){
                        shortages.push(`Product ${productID} not found`)
                    }else{
                        shortages.push(`${existing.name} (${existing.sku}): requested ${qty}, available ${existing.quantity}`)
                    }
                    continue
                }

                const subtotal=Math.round(product.price*qty*100)/100
                totalAmount+=subtotal
                orderItems.push({
                    productID:product._id,
                    name:product.name,
                    sku:product.sku,
                    price:product.price,
                    quantity:qty,
                    subtotal
                })
                updatedProducts.push(product)
            }

            // any shortage -> throw -> transaction aborted -> every deduction above is rolled back
            if(shortages.length>0){
                throw new AppError("Insufficient stock. Order was not placed.",409,shortages)
            }

            const created=await OrderModel.create([{
                orderNumber:generateOrderNumber(),
                customerName,
                customerEmail,
                items:orderItems,
                totalAmount:Math.round(totalAmount*100)/100,
                status:"pending",
                createdBy:userID,
                createdByName:username,
                statusHistory:[{status:"pending",changedBy:userID,username,note:"Order placed, stock reserved"}]
            }],{ session })
            order=created[0]
        })

        // only after commit -> fire low stock alerts
        checkLowStock(updatedProducts)
        res.status(201).json({ msg: "Order created successfully", order });
    } catch (error) {
        if(error instanceof AppError){
            return res.status(error.status).json({ error: error.message, details: error.details });
        }
        console.log(error)
        res.status(500).json({ error: "Failed to create the order. No stock was deducted." });
    } finally {
        await session.endSession()
    }
})

// Get all orders -> pagination + status filter + search by customer / order number
orderRouter.get("/",async(req,res)=>{
    const { status, search } = req.query;
    const page=Math.max(parseInt(req.query.page) || 1,1)
    const limit=Math.min(Math.max(parseInt(req.query.limit) || 10,1),100)
    try {
        const query={}
        if(status){
            query.status=status
        }
        if(search){
            const regex={ $regex: escapeRegex(search), $options: "i" }
            query.$or=[{customerName:regex},{orderNumber:regex}]
        }
        const [orders,total]=await Promise.all([
            OrderModel.find(query).sort({createdAt:-1}).skip((page-1)*limit).limit(limit),
            OrderModel.countDocuments(query)
        ])
        res.status(200).json({
            orders,
            total,
            page,
            limit,
            totalPages:Math.ceil(total/limit) || 1
        })
    } catch (error) {
        res.status(500).json({ error: "Failed to fetch orders" });
    }
})

// Get single order (with full status history)
orderRouter.get("/:id",async(req,res)=>{
    if(!mongoose.Types.ObjectId.isValid(req.params.id)){
        return res.status(400).json({ error: "Invalid order id" });
    }
    try {
        const order=await OrderModel.findById(req.params.id)
        if(!order){
            return res.status(404).json({ error: "Order not found" });
        }
        res.status(200).json({ order });
    } catch (error) {
        res.status(500).json({ error: "Failed to fetch the order" });
    }
})

// Update status -> completed / cancelled (only pending orders are eligible)
orderRouter.patch("/:id/status",checkRole("admin","employee"),validate(statusValidator),async(req,res)=>{
    if(!mongoose.Types.ObjectId.isValid(req.params.id)){
        return res.status(400).json({ error: "Invalid order id" });
    }
    const { status, note, userID, username } = req.body;
    const historyEntry={
        status,
        changedBy:userID,
        username,
        note:note || (status==="cancelled" ? "Order cancelled, stock restored" : "Order completed")
    }

    // Complete -> single atomic update, guarded by status:"pending"
    if(status==="completed"){
        try {
            const order=await OrderModel.findOneAndUpdate(
                { _id: req.params.id, status: "pending" },
                { $set: { status: "completed" }, $push: { statusHistory: historyEntry } },
                { new: true }
            )
            if(!order){
                const exists=await OrderModel.findById(req.params.id)
                if(!exists) return res.status(404).json({ error: "Order not found" });
                return res.status(409).json({ error: `Order is already ${exists.status}` });
            }
            return res.status(200).json({ msg: "Order marked as completed", order });
        } catch (error) {
            return res.status(500).json({ error: "Failed to update the order" });
        }
    }

    // Cancel -> status change + stock restore inside ONE transaction
    const session=await mongoose.startSession()
    let order
    try {
        await session.withTransaction(async()=>{
            // atomic flip pending -> cancelled; a second concurrent cancel will not match
            order=await OrderModel.findOneAndUpdate(
                { _id: req.params.id, status: "pending" },
                { $set: { status: "cancelled" }, $push: { statusHistory: historyEntry } },
                { new: true, session }
            )
            if(!order){
                const exists=await OrderModel.findById(req.params.id).session(session)
                if(!exists) throw new AppError("Order not found",404)
                throw new AppError(`Only pending orders can be cancelled. This order is ${exists.status}.`,409)
            }
            for(const item of order.items){
                await ProductModel.updateOne(
                    { _id: item.productID },
                    { $inc: { quantity: item.quantity } },
                    { session }
                )
            }
        })
        res.status(200).json({ msg: "Order cancelled and stock restored", order });
    } catch (error) {
        if(error instanceof AppError){
            return res.status(error.status).json({ error: error.message });
        }
        console.log(error)
        res.status(500).json({ error: "Failed to cancel the order" });
    } finally {
        await session.endSession()
    }
})

module.exports={
    orderRouter
}
