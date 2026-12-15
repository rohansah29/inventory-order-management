const { NotificationModel } = require("../models/notificationModel")

// Trigger a low-stock notification for every product at or below its threshold.
// Skips a product if it already has an unread alert (no spam on every order).
const checkLowStock=async(products)=>{
    try {
        for(const product of products){
            if(product.quantity<=product.lowStockThreshold){
                const existing=await NotificationModel.findOne({productID:product._id,isRead:false})
                if(existing){
                    existing.quantity=product.quantity
                    existing.message=`Low stock: ${product.name} (${product.sku}) has only ${product.quantity} left`
                    await existing.save()
                }else{
                    await NotificationModel.create({
                        productID:product._id,
                        sku:product.sku,
                        quantity:product.quantity,
                        message:`Low stock: ${product.name} (${product.sku}) has only ${product.quantity} left`
                    })
                }
                console.log(`[LOW STOCK] ${product.sku} -> ${product.quantity}`)
            }
        }
    } catch (error) {
        // notification failure should never break the main request
        console.log("Low stock check failed",error)
    }
}

module.exports={
    checkLowStock
}
