const jwt=require("jsonwebtoken")
require("dotenv").config()

const auth=(req,res,next)=>{
    const token=req.headers.authorization?.split(" ")[1]
    if(token){
        try {
            const decoded=jwt.verify(token,process.env.JWT_SECRET)
            req.body.userID=decoded.userID
            req.body.username=decoded.username
            req.body.role=decoded.role
            next();
        } catch (error) {
            res.status(401).json({"msg":"Session expired, Please Login!"})
        }
    }else{
        res.status(401).json({"msg":"Please Login!"})
    }
}

module.exports={
    auth
}
