const mongoose=require("mongoose")

const userSchema=mongoose.Schema({
    username:{type:String,required:true,trim:true},
    email:{type:String,required:true,unique:true,lowercase:true,trim:true},
    password:{type:String,required:true},
    role:{type:String,enum:["admin","employee"],default:"employee"}
},{
    versionKey:false,
    timestamps:true
})

const UserModel=mongoose.model("user",userSchema)

module.exports={
    UserModel
}
