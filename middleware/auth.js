const JWT = require('jsonwebtoken');

const verifyToken = (req, res) => {
    const authHeader = req.header['authorization'];
    const token = authHeader && authHeader.split('')[1];

    if (!token) {
        return res.status(401).json({
            status: success,
            message: 'akses ditolak, token tidak valid!'
        });
    } 
    try {
        const verified = JWT.verify(token, process.env.JWT_SECRET);
        req.user = verified;
        next(); 
    } catch (error){
        res.status(403).json({
            success: false,
            message: 'token tidak valid mas, kadaluwarsa ini'
        });
    }
};

module.exports = verifyToken;
    

