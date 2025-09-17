require("dotenv").config();
const express = require("express");
const app = express();
const cookieParser = require('cookie-parser');
const authRouter = require("./routes/userRoute")
const taskRouter = require("./routes/taskRoute")

const authMiddleware = require("./middleware/auth");

const port = 3000;




require('./db/conn');
app.use(cookieParser());
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use("/uploads", express.static("uploads"));
app.use("/",authRouter )
app.use('/', taskRouter);


app.set("view engine", "ejs");






app.listen(port, () => {
    console.log(`App is listening at http://localhost:${port}`);
});
