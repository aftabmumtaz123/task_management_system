const Student = require('../models/students');
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const RefreshToken = require("../models/refreshToken");

exports.home = (req, res) => {
    try {

        res.json({
            title: "Home",
            success: true,
            user
        });
    } catch (err) {
        console.error("Home route error:", err);
        res.json({
            title: "Home",
            cookies: false,
            user: null
        });
    }
}

exports.register = async (req, res) => {

    try {
        const { name, email, phone, address, dob, gender, password, image } = req.body;
        const hashedPassword = await bcrypt.hash(password, 10);

        // If image uploaded, store its path
        const imagePath = req.file ? `/uploads/${req.file.filename}` : null;

        const user = new Student({
            name,
            email,
            phone,
            address,
            dob,
            gender,
            password: hashedPassword,
            image: imagePath,
            
            isAdmin: false
        });

        const isUser = await Student.findOne({ email: req.body.email });

        if (isUser) {
            return res.status(400).json({ status: false, Message: "User already exists" });
        }
       
        await user.save();
        res.status(201).json({ success: true, msg: "Successfully registered user", User: {
            name: user.name,
            email: user.email,
            phone: user.phone,
            address: user.address,
            dob: user.dob,
            gender: user.gender,
            image: req.file ? `/uploads/${req.file.filename}` : null
        } });
    } catch (e) {
        console.error(e);
        res.status(400).json({ status: false, Message: "Error registering user" });
    }
}

exports.getRegister = (req, res) => {
    try {
        res.json({
            status: true,
            title: "Register",
            message: null,
            error: null,
            cookies: req.cookies.auth_token ? true : false
        });
    } catch (err) {
        console.error("Error rendering register page:", err);
        res.status(500).json({
            status: false,
            message: "Internal Server Error"
        });
    }
}


exports.login = async (req, res) => {
    try {
        const { email, password } = req.body;

        const user = await Student.findOne({ email });



        const isPasswordMatch = await bcrypt.compare(password, user.password);
        if (!isPasswordMatch) {
            return res.status(401).json({
                status: false,
                message: "Invalid password or email"
            });
        }




        // create tokens
        const accessToken = jwt.sign({ id: user._id, email: user.email }, process.env.JWT_SECRET, {
            expiresIn: "15m",
        });

        const refreshToken = jwt.sign({ id: user._id, email: user.email }, process.env.REFRESH_SECRET, {
            expiresIn: "7d",
        });


        await RefreshToken.create({
            token: refreshToken,
            userId: user._id,
            expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
        });


        res.cookie("access_token", accessToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "strict",
        });

        res.cookie("refresh_token", refreshToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "strict",
        });

        return res.json({
            status: true,
            message: "Login successful",
            data: {
                name: user.name,
                email: user.email,
                phone: user.phone,
                address: user.address,
                dob: user.dob,
                gender: user.gender,
                image: user.image
            },
            tokens: { accessToken, refreshToken },
        });
    } catch (error) {
        console.error("Login error:", error);
        return res.status(500).json({ success: false, message: "Server error" });
    }
};

exports.getLogin = (req, res) => {
    res.json({
        status: true,
        title: "Login",
        message: "",
        cookies: req.cookies.auth_token ? true : false
    });
}


exports.refresh = async (req, res) => {
    try {
        const refreshToken = req.cookies.refresh_token || req.body.refreshToken;

        if (!refreshToken) {
            return res.status(401).json({ message: "Refresh token missing" });
        }


        const user = await Student.findOne({ refreshToken });
        if (!user) {
            return res.status(403).json({ status: false, message: "Invalid refresh token" });
        }


        jwt.verify(refreshToken, process.env.REFRESH_SECRET, async (err, decoded) => {
            if (err) {
                return res.status(403).json({
                    status: false,
                    message: "Refresh token expired or invalid"
                });
            }


            const newAccessToken = jwt.sign(
                { id: user._id, email: user.email },
                process.env.JWT_SECRET,
                { expiresIn: "15m" }
            );


            const newRefreshToken = jwt.sign(
                { id: user._id, email: user.email },
                process.env.REFRESH_SECRET,
                { expiresIn: "7d" }
            );


            user.refreshToken = newRefreshToken;
            await user.save();


            res.cookie("access_token", newAccessToken, {
                httpOnly: true,
                secure: process.env.NODE_ENV === "production",
                sameSite: "strict",
            });

            res.cookie("refresh_token", newRefreshToken, {
                httpOnly: true,
                secure: process.env.NODE_ENV === "production",
                sameSite: "strict",
            });


            res.json({
                status: true,
                message: "Token refreshed",
                tokens: {
                    accessToken: newAccessToken,
                    refreshToken: newRefreshToken,
                },
            });
        });
    } catch (err) {
        console.error("Refresh error:", err);
        res.status(500).json({
            status: false,
            message: "Internal server error during refresh"
        });
    }
};



exports.logout = async (req, res) => {
    try {
        const refreshToken = req.cookies.refresh_token;
        if (refreshToken) {
            await RefreshToken.deleteOne({ token: refreshToken });
        }

        res.clearCookie("access_token");
        res.clearCookie("refresh_token");

        return res.json({ success: true, message: "Logged out successfully" });
    } catch (error) {
        console.error("Logout error:", error);
        return res.status(500).json({ success: false, message: "Server error" });
    }
};
