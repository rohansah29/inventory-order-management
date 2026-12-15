const express=require("express")
const { ProductModel } = require("../models/productModel")
const { OrderModel } = require("../models/orderModel")
const { auth } = require("../middlewares/auth.middleware")

const dashboardRouter=express.Router()

dashboardRouter.use(auth)

const lowStockQuery={ $expr: { $lte: ["$quantity","$lowStockThreshold"] } }

// Summary for dashboard cards
dashboardRouter.get("/summary",async(req,res)=>{
    try {
        const [
            totalProducts,
            totalOrders,
            pendingOrders,
            completedOrders,
            cancelledOrders,
            lowStockCount,
            revenue
        ]=await Promise.all([
            ProductModel.countDocuments(),
            OrderModel.countDocuments(),
            OrderModel.countDocuments({status:"pending"}),
            OrderModel.countDocuments({status:"completed"}),
            OrderModel.countDocuments({status:"cancelled"}),
            ProductModel.countDocuments(lowStockQuery),
            // revenue = completed orders only (pending can still be cancelled)
            OrderModel.aggregate([
                { $match: { status: "completed" } },
                { $group: { _id: null, total: { $sum: "$totalAmount" } } }
            ])
        ])
        res.status(200).json({
            totalProducts,
            totalOrders,
            pendingOrders,
            completedOrders,
            cancelledOrders,
            lowStockCount,
            totalRevenue:Math.round((revenue[0]?.total || 0)*100)/100
        })
    } catch (error) {
        res.status(500).json({ error: "Failed to fetch dashboard summary" });
    }
})

// Low stock product list
dashboardRouter.get("/low-stock",async(req,res)=>{
    try {
        const products=await ProductModel.find(lowStockQuery).sort({quantity:1})
        res.status(200).json({ products });
    } catch (error) {
        res.status(500).json({ error: "Failed to fetch low stock products" });
    }
})

// Latest orders for dashboard
dashboardRouter.get("/recent-orders",async(req,res)=>{
    try {
        const orders=await OrderModel.find().sort({createdAt:-1}).limit(5)
        res.status(200).json({ orders });
    } catch (error) {
        res.status(500).json({ error: "Failed to fetch recent orders" });
    }
})

module.exports={
    dashboardRouter
}
