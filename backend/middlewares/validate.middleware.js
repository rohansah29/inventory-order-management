// validator = function(body) -> array of error messages
const validate=(validator)=>{
    return (req,res,next)=>{
        const errors=validator(req.body)
        if(errors.length>0){
            return res.status(400).json({error:"Validation failed",details:errors})
        }
        next();
    }
}

module.exports={
    validate
}
