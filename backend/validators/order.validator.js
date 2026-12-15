const mongoose=require("mongoose")

const orderValidator=(body)=>{
    const errors=[]
    const {customerName,items}=body

    if(!customerName || typeof customerName!=="string" || !customerName.trim()){
        errors.push("customerName is required")
    }
    if(!Array.isArray(items) || items.length===0){
        errors.push("items must be a non-empty array")
        return errors
    }
    items.forEach((item,i)=>{
        if(!item || !mongoose.Types.ObjectId.isValid(item.productID)){
            errors.push(`items[${i}].productID is not a valid id`)
        }
        if(!item || !Number.isInteger(item.quantity) || item.quantity<1){
            errors.push(`items[${i}].quantity must be an integer >= 1`)
        }
    })
    return errors
}

const statusValidator=(body)=>{
    const errors=[]
    if(!["completed","cancelled"].includes(body.status)){
        errors.push("status must be either completed or cancelled")
    }
    return errors
}

module.exports={
    orderValidator,
    statusValidator
}
