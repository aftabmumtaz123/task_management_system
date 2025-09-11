const jwt = require("jsonwebtoken");

const authMiddleware = (req, res, next) => {
    try {
        const token = req.cookies.auth_token; 
        if (!token) {
            return res.redirect("/auth/login"); 
        }

        
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        
        req.user = decoded; 

        next();
    } catch (err) {
        console.error("Auth error:", err);
        return res.redirect("/auth/login"); 
    }
};

module.exports = authMiddleware;
