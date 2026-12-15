// Seeds demo users + products. Run: npm run seed
const mongoose=require("mongoose")
const bcrypt=require("bcryptjs")
require("dotenv").config()
const { UserModel } = require("./models/userModel")
const { ProductModel } = require("./models/productModel")

const products=[
    { name:"Wireless Mouse", sku:"ELEC-001", category:"Electronics", price:599, quantity:50, lowStockThreshold:10 },
    { name:"Mechanical Keyboard", sku:"ELEC-002", category:"Electronics", price:2499, quantity:20, lowStockThreshold:5 },
    { name:"USB-C Cable", sku:"ELEC-003", category:"Electronics", price:199, quantity:6, lowStockThreshold:10 },
    { name:"Office Chair", sku:"FURN-001", category:"Furniture", price:5499, quantity:12, lowStockThreshold:3 },
    { name:"Standing Desk", sku:"FURN-002", category:"Furniture", price:12999, quantity:4, lowStockThreshold:2 },
    { name:"A4 Paper (500 sheets)", sku:"STAT-001", category:"Stationery", price:349, quantity:100, lowStockThreshold:20 },
    { name:"Ball Pen (Pack of 10)", sku:"STAT-002", category:"Stationery", price:99, quantity:200, lowStockThreshold:30 },
    { name:"Cardboard Box (Large)", sku:"PACK-001", category:"Packaging", price:45, quantity:300, lowStockThreshold:50 },
    { name:"HDMI Cable 2m", sku:"ELEC-004", category:"Electronics", price:349, quantity:80, lowStockThreshold:15 },
    { name:"27 inch Monitor", sku:"ELEC-005", category:"Electronics", price:15999, quantity:15, lowStockThreshold:4 },
    { name:"Webcam 1080p", sku:"ELEC-006", category:"Electronics", price:2199, quantity:3, lowStockThreshold:5 },
    { name:"Power Bank 20000mAh", sku:"ELEC-007", category:"Electronics", price:1799, quantity:40, lowStockThreshold:8 },
    { name:"Bluetooth Headphones", sku:"ELEC-008", category:"Electronics", price:2999, quantity:25, lowStockThreshold:5 },
    { name:"Bookshelf (5 tier)", sku:"FURN-003", category:"Furniture", price:3999, quantity:8, lowStockThreshold:2 },
    { name:"Filing Cabinet", sku:"FURN-004", category:"Furniture", price:6499, quantity:6, lowStockThreshold:2 },
    { name:"Conference Table", sku:"FURN-005", category:"Furniture", price:24999, quantity:2, lowStockThreshold:1 },
    { name:"Sticky Notes (Pack of 5)", sku:"STAT-003", category:"Stationery", price:149, quantity:150, lowStockThreshold:25 },
    { name:"Stapler", sku:"STAT-004", category:"Stationery", price:199, quantity:60, lowStockThreshold:10 },
    { name:"Whiteboard Marker (Set of 4)", sku:"STAT-005", category:"Stationery", price:179, quantity:12, lowStockThreshold:15 },
    { name:"Notebook A5", sku:"STAT-006", category:"Stationery", price:89, quantity:250, lowStockThreshold:40 },
    { name:"Packing Tape Roll", sku:"PACK-002", category:"Packaging", price:65, quantity:400, lowStockThreshold:60 },
    { name:"Bubble Wrap (10m)", sku:"PACK-003", category:"Packaging", price:220, quantity:90, lowStockThreshold:20 },
    { name:"Cardboard Box (Small)", sku:"PACK-004", category:"Packaging", price:25, quantity:500, lowStockThreshold:80 },
    { name:"Stretch Film Roll", sku:"PACK-005", category:"Packaging", price:480, quantity:18, lowStockThreshold:20 },
    { name:"Hand Sanitizer 500ml", sku:"CLEAN-001", category:"Cleaning", price:199, quantity:70, lowStockThreshold:15 },
    { name:"Floor Cleaner 1L", sku:"CLEAN-002", category:"Cleaning", price:169, quantity:45, lowStockThreshold:10 },
    { name:"Garbage Bags (Pack of 30)", sku:"CLEAN-003", category:"Cleaning", price:129, quantity:9, lowStockThreshold:10 },
    { name:"Safety Gloves (Pair)", sku:"SAFE-001", category:"Safety", price:149, quantity:120, lowStockThreshold:25 },
    { name:"Safety Helmet", sku:"SAFE-002", category:"Safety", price:499, quantity:35, lowStockThreshold:8 }
]

const seed=async()=>{
    try {
        await mongoose.connect(process.env.mongoURL)
        console.log("Connected to DB")

        const users=[
            { username:"Admin", email:"admin@inventory.com", password:"admin123", role:"admin" },
            { username:"Employee", email:"employee@inventory.com", password:"employee123", role:"employee" }
        ]
        for(const u of users){
            const exists=await UserModel.findOne({email:u.email})
            if(!exists){
                const hash=await bcrypt.hash(u.password,5)
                await UserModel.create({...u,password:hash})
                console.log(`User created: ${u.email} / ${u.password}`)
            }
        }

        for(const p of products){
            await ProductModel.updateOne({sku:p.sku},{$setOnInsert:p},{upsert:true})
        }
        console.log(`${products.length} products seeded`)

        // make sure indexes (unique sku/email) exist (createIndexes never drops anything)
        await Promise.all([UserModel.createIndexes(),ProductModel.createIndexes()])
    } catch (error) {
        console.log(error)
    } finally {
        await mongoose.disconnect()
    }
}

seed()
