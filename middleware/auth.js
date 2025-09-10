// middlewares/checkAuth.js
const jwt = require('jsonwebtoken');

function authMiddleware(req, res, next) {
  const token = req.cookies.auth_token;
  if (token) {
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      res.locals.student = decoded;  
    } catch (err) {
      res.locals.student = null;
    }
  } else {
    res.locals.student = null;
  }
  next();
};
module.exports = authMiddleware;
