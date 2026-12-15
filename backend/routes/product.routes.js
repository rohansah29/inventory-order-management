const express=require("express")
const mongoose=require("mongoose")
const { ProductModel } = require("../models/productModel")
const { OrderModel } = require("../models/orderModel")
const { auth } = require("../middlewares/auth.middleware")
const { checkRole } = require("../middlewares/role.middleware")
const { validate } = require("../middlewares/validate.middleware")
const { productValidator } = require("../validators/product.validator")
const { checkLowStock } = require("../utils/lowStock")

const productRouter=express.Router()

productRouter.use(auth)

// escape user input before using it inside a regex
const escapeRegex=(text)=>text.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")

// Get all products -> pagination + search (name/sku) + category filter + lowStock filter
productRouter.get("/",async(req,res)=>{
    const { search, category, lowStock } = req.query;
    const page=Math.max(parseInt(req.query.page) || 1,1)
    const limit=Math.min(Math.max(parseInt(req.query.limit) || 10,1),100)
    try {
        const query={}
        if(search){
            const regex={ $regex: escapeRegex(search), $options: "i" }
            query.$or=[{name:regex},{sku:regex}]
        }
        if(category){
            query.category=category
        }
        if(lowStock==="true"){
            query.$expr={ $lte: ["$quantity","$lowStockThreshold"] }
        }
        const [products,total]=await Promise.all([
            ProductModel.find(query).sort({createdAt:-1}).skip((page-1)*limit).limit(limit),
            ProductModel.countDocuments(query)
        ])
        res.status(200).json({
            products,
            total,
            page,
            limit,
            totalPages:Math.ceil(total/limit) || 1
        })
    } catch (error) {
        res.status(500).json({ error: "Failed to fetch products" });
    }
})

// Get all distinct categories (for filter dropdown)
productRouter.get("/categories",async(req,res)=>{
    try {
        const categories=await ProductModel.distinct("category")
        res.status(200).json({ categories: categories.sort() });
    } catch (error) {
        res.status(500).json({ error: "Failed to fetch categories" });
    }
})

// Get single product
productRouter.get("/:id",async(req,res)=>{
    if(!mongoose.Types.ObjectId.isValid(req.params.id)){
        return res.status(400).json({ error: "Invalid product id" });
    }
    try {
        const product=await ProductModel.findById(req.params.id)
        if(!product){
            return res.status(404).json({ error: "Product not found" });
        }
        res.status(200).json({ product });
    } catch (error) {
        res.status(500).json({ error: "Failed to fetch product" });
    }
})

// Create (admin only)
productRouter.post("/",checkRole("admin"),validate(productValidator(false)),async(req,res)=>{
    const { name, sku, category, description, price, quantity, lowStockThreshold, userID } = req.body;
    try {
        const existing=await ProductModel.findOne({sku:sku.trim().toUpperCase()})
        if(existing){
            return res.status(409).json({ error: `Product with SKU ${sku.toUpperCase()} already exists` });
        }
        const product=new ProductModel({
            name,
            sku,
            category,
            description,
            price,
            quantity,
            lowStockThreshold,
            createdBy:userID
        })
        await product.save()
        checkLowStock([product])
        res.status(201).json({ msg: "Product created successfully", product });
    } catch (error) {
        // unique index is the final guard against duplicate SKU (race condition)
        if(error.code===11000){
            return res.status(409).json({ error: `Product with SKU ${sku.toUpperCase()} already exists` });
        }
        res.status(500).json({ error: "Failed to create a product" });
    }
})

// Bulk create (admin only) -> { products:[{name,sku,category,price,quantity,...}] }
// all-or-nothing: if any row is invalid / duplicate, nothing is inserted
productRouter.post("/bulk",checkRole("admin"),async(req,res)=>{
    const { products, userID } = req.body;
    if(!Array.isArray(products) || products.length===0){
        return res.status(400).json({ error: "products must be a non-empty array" });
    }
    if(products.length>1000){
        return res.status(400).json({ error: "Maximum 1000 products per upload" });
    }

    const errors=[]
    const validator=productValidator(false)
    const seen=new Set()
    products.forEach((p,i)=>{
        validator(p || {}).forEach((msg)=>errors.push(`Row ${i+1}: ${msg}`))
        const sku=typeof p?.sku==="string" ? p.sku.trim().toUpperCase() : ""
        if(sku){
            if(seen.has(sku)) errors.push(`Row ${i+1}: SKU ${sku} is repeated in the upload`)
            seen.add(sku)
        }
    })
    if(errors.length>0){
        return res.status(400).json({ error: "Validation failed. Nothing was added.", details: errors.slice(0,50) });
    }

    const session=await mongoose.startSession()
    try {
        const existing=await ProductModel.find({ sku: { $in: [...seen] } },{ sku: 1 })
        if(existing.length>0){
            return res.status(409).json({
                error: "Some SKUs already exist. Nothing was added.",
                details: existing.map((e)=>`SKU ${e.sku} already exists`)
            });
        }
        let created=[]
        await session.withTransaction(async()=>{
            created=await ProductModel.insertMany(
                products.map((p)=>({
                    name:p.name,
                    sku:p.sku,
                    category:p.category,
                    description:p.description,
                    price:p.price,
                    quantity:p.quantity,
                    lowStockThreshold:p.lowStockThreshold,
                    createdBy:userID
                })),
                { session }
            )
        })
        checkLowStock(created)
        res.status(201).json({ msg: `${created.length} products added successfully`, count: created.length });
    } catch (error) {
        if(error.code===11000){
            return res.status(409).json({ error: "Duplicate SKU found. Nothing was added." });
        }
        console.log(error)
        res.status(500).json({ error: "Failed to add products" });
    } finally {
        await session.endSession()
    }
})

// Restock (admin only) -> { quantity: 50 } adds 50 to current stock (atomic $inc)
productRouter.patch("/:id/restock",checkRole("admin"),async(req,res)=>{
    if(!mongoose.Types.ObjectId.isValid(req.params.id)){
        return res.status(400).json({ error: "Invalid product id" });
    }
    const { quantity } = req.body;
    if(!Number.isInteger(quantity) || quantity<1){
        return res.status(400).json({ error: "quantity must be an integer >= 1" });
    }
    try {
        const product=await ProductModel.findByIdAndUpdate(
            req.params.id,
            { $inc: { quantity } },
            { new: true }
        )
        if(!product){
            return res.status(404).json({ error: "Product not found" });
        }
        res.status(200).json({ msg: `Added ${quantity} units. New stock: ${product.quantity}`, product });
    } catch (error) {
        res.status(500).json({ error: "Failed to restock the product" });
    }
})

// Update (admin only)
productRouter.patch("/:id",checkRole("admin"),validate(productValidator(true)),async(req,res)=>{
    if(!mongoose.Types.ObjectId.isValid(req.params.id)){
        return res.status(400).json({ error: "Invalid product id" });
    }
    const allowed=["name","sku","category","description","price","quantity","lowStockThreshold"]
    const updates={}
    allowed.forEach((key)=>{
        if(req.body[key]!==undefined) updates[key]=req.body[key]
    })
    if(Object.keys(updates).length===0){
        return res.status(400).json({ error: "Nothing to update" });
    }
    try {
        if(updates.sku){
            const duplicate=await ProductModel.findOne({
                sku:updates.sku.trim().toUpperCase(),
                _id:{ $ne: req.params.id }
            })
            if(duplicate){
                return res.status(409).json({ error: `Product with SKU ${updates.sku.toUpperCase()} already exists` });
            }
        }
        const product=await ProductModel.findByIdAndUpdate(
            req.params.id,
            updates,
            { new: true, runValidators: true }
        )
        if(!product){
            return res.status(404).json({ error: "Product not found" });
        }
        checkLowStock([product])
        res.status(200).json({ msg: "Product updated successfully", product });
    } catch (error) {
        if(error.code===11000){
            return res.status(409).json({ error: "Product with this SKU already exists" });
        }
        res.status(500).json({ error: "Failed to update the product" });
    }
})

// Delete (admin only)
productRouter.delete("/:id",checkRole("admin"),async(req,res)=>{
    if(!mongoose.Types.ObjectId.isValid(req.params.id)){
        return res.status(400).json({ error: "Invalid product id" });
    }
    try {
        // a product inside a pending order cannot be removed (cancel would have nowhere to restore stock)
        const pendingOrder=await OrderModel.findOne({status:"pending","items.productID":req.params.id})
        if(pendingOrder){
            return res.status(409).json({ error: `Product is part of pending order ${pendingOrder.orderNumber}. Complete or cancel it first.` });
        }
        const product=await ProductModel.findByIdAndDelete(req.params.id)
        if(!product){
            return res.status(404).json({ error: "Product not found" });
        }
        res.status(200).json({ msg: "Product deleted successfully" });
    } catch (error) {
        console.log(error)
        res.status(500).json({ error: "Failed to delete the product" });
    }
})

module.exports={
    productRouter
}
