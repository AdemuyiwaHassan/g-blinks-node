const mongoose = require("mongoose");

const { Schema, model } = mongoose;

const taskSchema = new Schema(
  {
    name: {
      type: String,
      required: [true, "Task name is required"],
      trim: true,
      minlength: [2, "Task name must be at least 2 characters long"],
      maxlength: [200, "Task name cannot exceed 200 characters"],
    },
    status: {
      type: String,
      required: [true, "Task status is required"],
      trim: true,
      lowercase: true,
      enum: {
        values: ["pending", "in-progress", "completed"],
        message: "Task status must be pending, in-progress, or completed",
      },
    },
  },
  { timestamps: true },
);

const Task = model("Task", taskSchema);

module.exports = Task;
