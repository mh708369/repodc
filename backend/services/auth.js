const jwt = require('jsonwebtoken');
const secret = "Kri$han@!4!2";

function setUser(user){
    return jwt.sign({
        _id: user._id,
        email: user.email,
        organization: user.organization,
        userType: user.userType
    }, secret)
}
function getUser(token){
    if(!token) return null
    try {
        return jwt.verify(token, secret);
    } catch (error) {
        return null
    }
    
}

module.exports = {setUser, getUser}