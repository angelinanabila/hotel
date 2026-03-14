const md5 = require(`md5`)
const jwt = require(`jsonwebtoken`)
const userModel = require(`../models/index`).user
const secret = `bella`

/** create function to handle authenticating process */
exports.authenticate = async (request, response) => {
    let dataLogin = {
        email: request.body.email,
        password: md5(request.body.password)
    }
    /** check data username and password on user's table */
    let dataUser = await userModel.findOne({ where: dataLogin
    })
    /** if data user exists */
    if(dataUser){
        let payload = JSON.stringify(dataUser)
        console.log(payload)
        /** generate token */
        let token = jwt.sign(payload, secret)
        /** define response */
        return response.json({
            success: true,
            logged: true,
            message: `Authentication Success`,
            token: token,
            data: dataUser
        })
    }
    return response.json({
        success: false,
        logged: false,
        message: `Authentication Failed. Invalid username or password`
    })
}

/** create function authroize */
exports.authorize = (request, response, next) => {
    /** get "Authorization" value from request's header */
    const authHeader = request.headers.authorization;
    /** check nullable header */
    if (authHeader) {
        const token = authHeader.split(' ')[1];
        /** verify token using jwt */
        let verifiedUser = jwt.verify(token, secret);
        if (!verifiedUser){
            return response.json({
            success: false,
            auth: false,
            message: `User Unauthorized`
            })
        }
        request.user = verifiedUser; // payload
        /** if there is no problem, go on to controller */
        next();
        } else {
            return response.json({
            success: false,
            auth: false,
            message: `User Unauthorized`
            })
        }
}

