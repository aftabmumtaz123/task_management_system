const mongoose = require("mongoose");
const validator = require("validator");
const { refresh } = require("../controller/authController");

const studentSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true,
        minlength: 3
    },
    refreshToken: String,
    email: {
        type: String,
        required: true,
        trim: true,
        unique: [true, "This email already exists"],
        validate(value) {
            if (!validator.isEmail(value)) {
                throw new Error("Email is invalid");
            }
        }
    },
    phone: {
        type: Number,
        required: true,
        min: 1000000000 // Ensure phone number is 10 digits
    },

    image: {
        type: String, // URL of the image
        required: false
    },
    dob: {
        type: Date,
        required: true
    },
    gender: {
        type: String,
        required: true
    },
    password: {
        type: String,
        required: true,
        trim: true,
        minlength: 6
    },
    isAdmin: {
        type: Boolean,
        default: false
    },
    refreshToken: {
        type: String,
    }
});

const Student = mongoose.model("Student", studentSchema);

module.exports = Student;
