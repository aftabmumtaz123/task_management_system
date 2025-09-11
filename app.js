require("dotenv").config();
const express = require("express");
const app = express();
const cookieParser = require('cookie-parser');
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
require('./db/conn');
const Student = require('./models/students');
const Task = require('./models/task');
const fs = require("fs");

const multer = require("multer");
const path = require("path");
const port = 3000;

const authMiddleware = require("./middleware/auth");


app.use(cookieParser());
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use("/uploads", express.static("uploads"));


app.set("view engine", "ejs");





const uploadDir = path.join(__dirname, "uploads");

// Ensure uploads folder exists
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir);
}

const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, uploadDir);
    },
    filename: function (req, file, cb) {
        cb(null, Date.now() + path.extname(file.originalname));
    }
});

const fileFilter = (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif/;
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowedTypes.test(ext)) {
        cb(null, true);
    } else {
        cb(new Error("Only images are allowed"), false);
    }
};

const upload = multer({ storage, fileFilter });

module.exports = upload;




app.get("/", async (req, res) => {
    try {
        const token = req.cookies.auth_token;
        let isLoggedIn = false;
        let user = null;

        if (token) {
            try {
                const decoded = jwt.verify(token, process.env.JWT_SECRET);
                user = await Student.findById(decoded.id);

                if (user) {
                    isLoggedIn = true;
                } else {
                    console.warn("User not found for decoded token ID:", decoded.id);
                }
            } catch (err) {
                console.warn("JWT verification failed:", err.message);
               
                res.clearCookie("auth_token");
            }
        }

        res.render("index.ejs", {
            title: "Home",
            cookies: isLoggedIn,
            user
        });
    } catch (err) {
        console.error("Home route error:", err);
        res.render("index.ejs", {
            title: "Home",
            cookies: false,
            user: null
        });
    }
});




app.post("/auth/register", upload.single("image"), async (req, res) => {
    try {
        const { name, email, phone, address, dob, gender, password } = req.body;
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

        await user.save();
        res.status(201).render("success.ejs");
    } catch (e) {
        console.error(e);
        res.status(400).send("Error registering user");
    }
});


app.get("/auth/register", (req, res) => {
  try {
    res.render("register.ejs", {
      title: "Register",
      message: null, 
      error: null,  
      cookies: req.cookies.auth_token ? true : false
    });
  } catch (err) {
    console.error("Error rendering register page:", err);
    res.status(500).send("Internal Server Error");
  }
});



app.get("/task/edit/:id", authMiddleware, async (req, res) => {
  try {
    const taskId = req.params.id;

    
    if (!taskId.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).render("error.ejs", {
        title: "Invalid ID",
        message: "The provided task ID is not valid.",
      });
    }

    
    const task = await Task.findById(taskId);

    if (!task) {
      return res.status(404).render("error.ejs", {
        title: "Task Not Found",
        message: "The task you are trying to edit does not exist.",
      });
    }

    
    res.render("edit.ejs", {
      title: "Edit Task",
      task,
      error: null,
      message: null,
    });
  } catch (err) {
    console.error("Error fetching task:", err);
    res.status(500).render("error.ejs", {
      title: "Server Error",
      message: "Something went wrong while fetching the task.",
    });
  }
});





app.post("/task/edit/:id", authMiddleware, async (req, res) => {
  try {
    const taskId = req.params.id;

    // ✅ Validate ObjectId format
    if (!taskId.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).render("error.ejs", {
        title: "Invalid Task ID",
        message: "The provided task ID is not valid.",
      });
    }

    // ✅ Pick only allowed fields from body (prevent unwanted updates like _id)
    const { title, description,detail, status } = req.body;

    const updatedTask = await Task.findByIdAndUpdate(
      taskId,
      { title, description,detail ,status },
      { new: true, runValidators: true } // return updated doc + validate schema
    );

    if (!updatedTask) {
      return res.status(404).render("error.ejs", {
        title: "Task Not Found",
        message: "The task you are trying to update does not exist.",
      });
    }

    res.redirect("/tasks/list");
  } catch (err) {
    console.error("Error updating task:", err);

    res.status(500).json({
      title: "Server Error",
      message: "Something went wrong while updating the task.",
    });
  }
});






app.get("/task/view/:id", authMiddleware, async (req, res) => {
    try {
        const { id } = req.params;

        // Check if ID is valid MongoDB ObjectId
        if (!id || !id.match(/^[0-9a-fA-F]{24}$/)) {
            return res.status(400).send("Invalid Task ID");
        }

        const task = await Task.findById(id);

        if (!task) {
            return res.status(404).send("Task not found");
        }

        res.render("view.ejs", { 
            title: "View Task", 
            task 
        });
    } catch (e) {
        console.error("Error fetching task:", e);
        res.status(500).send("Internal Server Error while fetching task details");
    }
});
app.get("/task/delete/:id", authMiddleware, async (req, res) => {
    try {
        const { id } = req.params;

        // Validate MongoDB ObjectId
        if (!id || !id.match(/^[0-9a-fA-F]{24}$/)) {
            return res.status(400).send("Invalid Task ID");
        }

        const task = await Task.findByIdAndDelete(id);

        if (!task) {
            return res.status(404).send("Task not found");
        }

        res.redirect("/tasks/list");
    } catch (e) {
        console.error("Error deleting task:", e);
        res.status(500).send("Internal Server Error while deleting task");
    }
});

app.post("/auth/login", async (req, res) => {
    try {
        const { email, password } = req.body;

        // Check if fields are provided
        if (!email || !password) {
            return res.status(400).send("Email and password are required");
        }

        // Find user
        const user = await Student.findOne({ email });
        if (!user) {
            return res.status(401).send("User not found");
        }

        // Verify password
        const isPasswordMatch = await bcrypt.compare(password, user.password);
        if (!isPasswordMatch) {
            return res.status(401).send("Invalid password");
        }

        // Generate JWT
        const token = jwt.sign(
            { id: user._id, email: user.email },
            process.env.JWT_SECRET,
            { expiresIn: "1h" } // optional: expire token
        );

        // Set cookie securely
        res.cookie("auth_token", token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production", // secure only in prod
            sameSite: "strict",
            maxAge: 60 * 60 * 1000 // 1 hour
        });

        res.redirect("/");

    } catch (e) {
        console.error("Login error:", e);
        res.status(500).send("Internal Server Error while logging in");
    }
});

app.get("/auth/login", (req, res) => {
    res.render("login.ejs", {
        title: "Login",
        message: "",
        cookies : req.cookies.auth_token ? true : false
    });
})


app.get('/tasks', authMiddleware, async (req, res) => {
    res.render('task.ejs', { 
        title: 'Tasks',
        cookies: req.cookies.auth_token ? true : false   // 👈 add this
    });
});


app.post("/tasks", authMiddleware, async (req, res) => {
    try {
        const { title, description, detail } = req.body;

        if (!title || !description) {
            return res.status(400).send("Title and description are required");
        }

        const task = new Task({
            title,
            description,
            detail,
            userId: req.user.id 
        });

        await task.save();
        res.redirect("/tasks/list");
    } catch (e) {
        console.error("Error creating task:", e);
        res.status(500).send("Internal Server Error while creating task");
    }
});


app.get("/tasks/list", authMiddleware, async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = 10; 
        const skip = (page - 1) * limit;

         const tasks = await Task.find({ userId: req.user.id })
            .skip(skip)
            .limit(limit)
            .sort({ createdAt: -1 }); 
            
        const totalTasks = await Task.countDocuments();
        const totalPages = Math.ceil(totalTasks / limit);

        res.render("table.ejs", {
            tasks,
            currentPage: page,
            totalPages,
            cookies: req.cookies.auth_token ? true : false
        });
    } catch (e) {
        console.error("Pagination error:", e);
        res.status(500).send("Error fetching tasks");
    }
});

app.get('/auth/logout', (req, res) => {
    res.clearCookie('auth_token', {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict"
    });
    res.redirect('/auth/login'); // redirect to login instead of '/'
});




app.listen(port, () => {
    console.log(`App is listening at http://localhost:${port}`);
});
