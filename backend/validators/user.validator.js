const emailRegex=/^[^\s@]+@[^\s@]+\.[^\s@]+$/

const registerValidator=(body)=>{
    const errors=[]
    const {username,email,password,role}=body

    if(!username || typeof username!=="string" || username.trim().length<3){
        errors.push("username is required and must be at least 3 characters")
    }
    if(!email || !emailRegex.test(email)){
        errors.push("a valid email is required")
    }
    if(!password || typeof password!=="string" || password.length<6){
        errors.push("password is required and must be at least 6 characters")
    }
    if(role && !["admin","employee"].includes(role)){
        errors.push("role must be either admin or employee")
    }
    return errors
}

const loginValidator=(body)=>{
    const errors=[]
    const {email,password}=body

    if(!email || !emailRegex.test(email)){
        errors.push("a valid email is required")
    }
    if(!password){
        errors.push("password is required")
    }
    return errors
}

module.exports={
    registerValidator,
    loginValidator
}
