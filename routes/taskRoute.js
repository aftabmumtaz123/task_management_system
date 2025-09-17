const express = require('express');
const router = express.Router()
const authMiddleware = require("../middleware/auth.js");


const {tasksList,editTask,viewTasks,GeteditTask, deleteTask,addTask} = require("./../controller/taskController")



router.get("/tasks/list", authMiddleware ,tasksList)
router.post("/task/edit/:id", authMiddleware, editTask)
router.get("/task/edit/:id", authMiddleware, GeteditTask)
router.get("/task/view/:id", authMiddleware, viewTasks)
router.get("/task/delete/:id", authMiddleware, deleteTask)
router.post("/tasks", authMiddleware,  addTask)



module.exports = router;
