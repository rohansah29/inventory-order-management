const mongoose=require("mongoose")

const productSchema=mongoose.Schema({
    name:{type:String,required:true,trim:true},
    sku:{type:String,required:true,unique:true,uppercase:true,trim:true},
    category:{type:String,required:true,trim:true},
    description:{type:String,default:""},
    price:{type:Number,required:true,min:0},
    quantity:{type:Number,required:true,min:0},
    lowStockThreshold:{type:Number,default:10,min:0},
    createdBy:{type:mongoose.Schema.Types.ObjectId,ref:"user"}
},{
    versionKey:false,
    timestamps:true
})

// text-like search on name + quick filter on category
productSchema.index({name:1})
productSchema.index({category:1})

const ProductModel=mongoose.model("product",productSchema)

module.exports={
    ProductModel
}
