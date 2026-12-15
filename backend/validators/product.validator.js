const isNonNegativeNumber=(val)=>typeof val==="number" && !isNaN(val) && val>=0
const isNonNegativeInt=(val)=>Number.isInteger(val) && val>=0

// isUpdate=true -> fields are optional, but if present they must be valid
const productValidator=(isUpdate=false)=>{
    return (body)=>{
        const errors=[]
        const {name,sku,category,price,quantity,lowStockThreshold,description}=body

        if(!isUpdate || name!==undefined){
            if(!name || typeof name!=="string" || !name.trim()){
                errors.push("name is required")
            }
        }
        if(!isUpdate || sku!==undefined){
            if(!sku || typeof sku!=="string" || !/^[A-Za-z0-9-_]{2,30}$/.test(sku.trim())){
                errors.push("sku is required (2-30 chars, letters/numbers/-/_ only)")
            }
        }
        if(!isUpdate || category!==undefined){
            if(!category || typeof category!=="string" || !category.trim()){
                errors.push("category is required")
            }
        }
        if(!isUpdate || price!==undefined){
            if(!isNonNegativeNumber(price)){
                errors.push("price must be a number >= 0")
            }
        }
        if(!isUpdate || quantity!==undefined){
            if(!isNonNegativeInt(quantity)){
                errors.push("quantity must be an integer >= 0")
            }
        }
        if(lowStockThreshold!==undefined && !isNonNegativeInt(lowStockThreshold)){
            errors.push("lowStockThreshold must be an integer >= 0")
        }
        if(description!==undefined && typeof description!=="string"){
            errors.push("description must be a string")
        }
        return errors
    }
}

module.exports={
    productValidator
}
