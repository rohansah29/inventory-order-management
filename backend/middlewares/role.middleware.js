// use after auth middleware -> checkRole("admin")
const checkRole=(...roles)=>{
    return (req,res,next)=>{
        if(roles.includes(req.body.role)){
            next();
        }else{
            res.status(403).json({"msg":"You are not authorized to perform this action"})
        }
    }
}

module.exports={
    checkRole
}
