const express=require("express")
const bcrypt=require("bcryptjs")
const jwt=require("jsonwebtoken")
require("dotenv").config()
const { UserModel } = require("../models/userModel")
const { validate } = require("../middlewares/validate.middleware")
const { registerValidator, loginValidator } = require("../validators/user.validator")

const userRouter=express.Router()

//registration route
userRouter.post("/register",validate(registerValidator),async(req,res)=>{
    const {username,email,password,role,adminKey}=req.body
    try {
        // only someone with the ADMIN_KEY can create an admin account
        if(role==="admin" && adminKey!==process.env.ADMIN_KEY){
            return res.status(403).json({error:"Invalid admin key"})
        }
        const existing=await UserModel.findOne({email:email.toLowerCase()})
        if(existing){
            return res.status(409).json({error:"User already exists with this email"})
        }
        bcrypt.hash(password,5,async(err,hash)=>{
            if(err){
                return res.status(500).json({error:"Failed to register user"})
            }
            try {
                const user=new UserModel({username,email,password:hash,role:role || "employee"})
                await user.save()
                res.status(201).json({"msg":"New user has been registered"})
            } catch (error) {
                res.status(500).json({error:"Failed to register user"})
            }
        });
    } catch (error) {
        res.status(500).json({error:"Failed to register user"})
    }
})

//login route
userRouter.post("/login",validate(loginValidator),async(req,res)=>{
    const {email,password}=req.body
    try {
        const user=await UserModel.findOne({email:email.toLowerCase()})
        if(!user){
            return res.status(401).json({error:"Invalid credentials"})
        }
        bcrypt.compare(password,user.password,(err,result)=>{
            if(result){
                const token=jwt.sign(
                    {userID:user._id,username:user.username,role:user.role},
                    process.env.JWT_SECRET,
                    {expiresIn:"1d"}
                )
                res.status(200).json({
                    "msg":"Login Successful",
                    token,
                    user:{username:user.username,email:user.email,role:user.role}
                })
            }else{
                res.status(401).json({error:"Invalid credentials"})
            }
        });
    } catch (error) {
        res.status(500).json({error:"Failed to login"})
    }
})

module.exports={
    userRouter
}
