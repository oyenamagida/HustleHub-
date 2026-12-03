/**
 * these will give the user freindly error messages and will show a generic 500 error if its
 * not an app error, so that ngthing can be leaked accidently
 */
class AppError extends Error {
    /**
    * @param {number} statusCode - HTTP status to send
    * @param {string} message - safe message, shown to the client
    */

    constructor(statusCode, message){
        super(message);
        this.name = "AppError";
        this.statusCode = statusCode;
        this.isOperational = true;
        Error.captureStackTrace(this,this.constructor);
    }
}
module.exports = AppError;