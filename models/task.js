const mongoose = require("mongoose");

const taskSchema = new mongoose.Schema({
    title: {
        type: String,
        required: true,
        minlength: 3
    },
    description: {
        type: String,
        required: true,
    },
    detail: {
        type: String,
        required: true,
    },
    status: {
        type: String,
        enum: ["pending", "in progress", "completed"],
        default: "pending"
    },
    userId: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: "Student", 
        required: true 
    } // ✅ link task to student (user)
  
}, { timestamps: true });

const Task = mongoose.model("Tasks", taskSchema);

module.exports = Task;
