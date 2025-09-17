const jwt = require("jsonwebtoken");
const RefreshToken = require("../models/refreshToken");


const authMiddleware = async (req, res, next) => {
  try {
    let accessToken;

    
    if (req.headers.authorization && req.headers.authorization.startsWith("Bearer ")) {
      accessToken = req.headers.authorization.split(" ")[1];
    } else if (req.cookies.access_token) {
      accessToken = req.cookies.access_token;
    }

    const refreshToken = req.cookies.refresh_token;

    if (!accessToken) {
      return res.status(401).json({
        success: false,
        message: "Access token missing. Please log in.",
      });
    }

    
    jwt.verify(accessToken, process.env.JWT_SECRET, async (err, decoded) => {
      if (err) {
        if (err.name === "TokenExpiredError") {
          if (!refreshToken) {
            return res.status(401).json({
              success: false,
              message: "Session expired. Please log in again.",
            });
          }

          
          jwt.verify(refreshToken, process.env.REFRESH_SECRET, async (refreshErr, user) => {
            if (refreshErr) {
              return res.status(403).json({
                success: false,
                message: "Invalid refresh token. Please log in again.",
              });
            }

            
            const storedToken = await RefreshToken.findOne({ token: refreshToken, userId: user.id });
            if (!storedToken || storedToken.expiresAt < Date.now()) {
              return res.status(403).json({
                success: false,
                message: "Refresh token revoked or expired. Please log in again.",
              });
            }

            
            const newAccessToken = jwt.sign(
              { id: user.id, email: user.email },
              process.env.JWT_SECRET,
              { expiresIn: "15m" }
            );
            
            res.cookie("access_token", newAccessToken, {
              httpOnly: true,
              secure: process.env.NODE_ENV === "production",
              sameSite: "strict",
            });
            
            req.user = user;
            next();
          });
        } else {
          return res.status(403).json({
            success: false,
            message: "Invalid access token.",
          });
        }
      } else {
        
        req.user = decoded;
        next();
      }
    });
  } catch (err) {
    console.error("Auth error:", err);
    return res.json({
      success: false,
      message: "Server error",
    });
  }
};

module.exports = authMiddleware;
