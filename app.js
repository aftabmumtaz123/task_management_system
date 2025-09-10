require("dotenv").config();
const express = require("express");
const app = express();
const cookieParser = require('cookie-parser');
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
require('./db/conn');
const Student = require('./models/students');
const Task = require('./models/task');
const port = 3000;

const authMiddleware = require("./middleware/auth");


app.use(cookieParser());
app.use(authMiddleware);
app.use(express.json());
app.use(express.urlencoded({ extended: false }));





app.set("view engine", "ejs");

app.get("/", authMiddleware, async (req, res) => {
    res.render("index.ejs");
})



app.post("/auth/register", async (req, res) => {
    const { name, email, phone, address, dob, gender, password } = req.body;

    const hashedPassword = await bcrypt.hash(password, 10);


    try {
        const user = new Student({
            name,
            email,
            phone,
            address,
            dob,
            gender,
            password: hashedPassword
        });
        await user.save();
        res.status(201).render("success.ejs");
    } catch (e) {
        console.log(e);
        res.status(400).send(e);
    }
});

app.get("/auth/register", (req, res) => {
    res.render("register.ejs", {
        title: "Register",
        message: ""
    });
});


app.get("/task/edit/:id", authMiddleware, async (req, res) => {
    try {
        const task = await Task.findById(req.params.id);
        if (!task) {
            return res.status(404).send("Task not found");
        }
        res.render("edit.ejs", { task });
    } catch (e) {
        res.status(500).send("Error fetching task");
    }
});

app.post("/task/edit/:id", authMiddleware, async (req, res) => {
    try {
        const task = await Task.findByIdAndUpdate(req.params.id, req.body, { new: true });
        if (!task) {
            return res.status(404).send("Task not found");
        }
        res.redirect("/tasks/list");
    } catch (e) {
        res.status(400).send("Error updating Task");
    }
});

app.get("/task/view/:id", authMiddleware, async (req, res) => {
    try {
        const task = await Task.findById(req.params.id);
        if (!task) {
            return res.status(404).send("Task not found");
        }
        res.render("view.ejs", { task });
    } catch (e) {
        res.status(500).send("Error fetching Task details");
    }
});

app.get("/task/delete/:id", authMiddleware, async (req, res) => {
    try {
        const task = await Task.findByIdAndDelete(req.params.id);
        if (!task) {
            return res.status(404).send("Task not found");
        }
        res.redirect("/tasks/list");
    } catch (e) {
        res.status(500).send("Error deleting tasks");
    }
});



app.post("/auth/login", async (req, res) => {
    const { email, password } = req.body;
    try {
        const user = await Student.findOne({ email });
        console.log(user)
        if (!user) return res.status(401).send("User not found");

        const isPasswordMatch = await bcrypt.compare(password, user.password);
        if (!isPasswordMatch) return res.status(401).send("Invalid password");

        const token = jwt.sign({ id: user._id, email: user.email }, process.env.JWT_SECRET);
        res.cookie('auth_token', token, { httpOnly: true, secure: true });
        res.redirect("/");

    } catch (e) {
        res.status(500).send("Error logging in");
    }
});

app.get("/auth/login", (req, res) => {
    res.render("login.ejs", {
        title: "Login",
        message: "",
    });
})



app.get('/tasks', authMiddleware, async (req, res) => {
    res.render('task.ejs', { title: 'Tasks' });
});

app.post('/tasks', authMiddleware, async (req, res) => {
    const { title, description, detail } = req.body;
    try {
        const task = new Task({
            title,
            description,
            detail
        });
        await task.save();
        console.log("Task created successfully", task);
        res.redirect('/tasks/list');
    } catch (e) {
        res.status(400).send(e);
    }
});


app.get("/tasks/list", authMiddleware, async (req, res) => {
    try {
        const tasks = await Task.find();
        res.render("table.ejs", { tasks });
    } catch (e) {
        res.status(500).send("Error fetching students");
    }
});


app.get('/auth/logout', (req, res) => {
  res.clearCookie('auth_token');
  res.redirect('/');
});



app.listen(port, () => {
    console.log(`App is listening at http://localhost:${port}`);
});
