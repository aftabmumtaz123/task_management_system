const Task = require('../models/task');


exports.tasksList = async (req, res) => {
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

        res.json({
            tasks,
            currentPage: page,
            totalPages,
            cookies: req.cookies.auth_token ? true : false
        });
    } catch (e) {
        console.error("Pagination error:", e);
        res.status(500).json({Message: "Error fetching tasks"});
    }
}


exports.GeteditTask = async (req, res) => {
  try {
    const taskId = req.params.id;

    
    if (!taskId.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json( {
        status: 400,
        title: "Invalid ID",
        message: "The provided task ID is not valid.",
      });
    }

    
    const task = await Task.findById(taskId);

    if (!task) {
      return res.status(404).json({
        title: "Task Not Found",
        message: "The task you are trying to edit does not exist.",
      });
    }

    
    res.json({
      message: "Successfully fetched task",
      title: "Edit Task",
      task,
      error: null,
    });
  } catch (err) {
    console.error("Error fetching task:", err);
    res.status(500).json({
      title: "Server Error",
      message: "Something went wrong while fetching the task.",
    });
  }
}


exports.editTask = async (req, res) => {
  try {
    const taskId = req.params.id;

    
    if (!taskId.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({
        title: "Invalid Task ID",
        message: "The provided task ID is not valid.",
      });
    }
    
    const { title, description,detail, status } = req.body;

    const updatedTask = await Task.findByIdAndUpdate(
      taskId,
      { title, description,detail ,status },
      { new: true, runValidators: true } 
    );

    if (!updatedTask) {
      return res.status(404).json({
        title: "Task Not Found",
        message: "The task you are trying to update does not exist.",
      });
    }

    res.json({
      message: "Successfully updated task",
      title: "Update Task",
      task: updatedTask,
      error: null,
    });
  } catch (err) {
    console.error("Error updating task:", err);

    res.status(500).json({
      title: "Server Error",
      message: "Something went wrong while updating the task.",
    });
  }
}


exports.viewTasks = async (req, res) => {
    try {
        const { id } = req.params;

        
        if (!id || !id.match(/^[0-9a-fA-F]{24}$/)) {
            return res.status(400).json({Message: "Invalid Task ID"});
        }

        const task = await Task.findById(id);

        if (!task) {
            return res.status(404).json({ status: false, Message: "Task not found"});
        }

        res.json({ 
            title: "View Task", 
            status: true,
            task 
        });
    } catch (e) {
        console.error("Error fetching task:", e);
        res.status(500).json({Message: "Internal Server Error while fetching task details"});
    }
}

exports.deleteTask = async (req, res) => {
    try {
        const { id } = req.params;

        
        if (!id || !id.match(/^[0-9a-fA-F]{24}$/)) {
            return res.status(400).json({Message: "Invalid Task ID"});
        }

        const task = await Task.findByIdAndDelete(id);

        if (!task) {
            return res.status(404).json({Message: "Task not found"});
        }

        res.json({ 
            title: "Delete Task", 
            task 
        });
    } catch (e) {
        console.error("Error deleting task:", e);
        res.status(500).json({Message: "Internal Server Error while deleting task"});
    }
}

exports.addTask = async (req, res) => {
    try {
        const { title, description, detail } = req.body;

        if (!title || !description) {
            return res.status(400).json({ status: false, Message: "Title and description are required"});
        }

        const task = new Task({
            title,
            description,
            detail,
            userId: req.user.id
        });

        await task.save();
        res.json({
            status: true,
            message: "Successfully created task",
            title: "Create Task",
            task,
            error: null
        });
    } catch (e) {
        console.error("Error creating task:", e);
        res.status(500).json({Message: "Internal Server Error while creating task"});
    }
}