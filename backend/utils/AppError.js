// error with http status - thrown inside transactions to abort them with a proper message
class AppError extends Error{
    constructor(message,status=400,details=[]){
        super(message)
        this.status=status
        this.details=details
    }
}

module.exports={
    AppError
}
