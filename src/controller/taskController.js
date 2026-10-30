const Task = require("../model/taskModel");
const getListQuery = require("../utils/listQuery");

const getAllTasks = async (req, res) => {
  const listQuery = getListQuery(req.query, [
    "name",
    "status",
    "createdAt",
    "updatedAt",
    "_id",
  ]);
  if (listQuery.error) {
    return res
      .status(400)
      .json({ status: "failed", message: listQuery.error });
  }

  const { page, limit, skip, sort } = listQuery.value;
  try {
    const [tasks, total] = await Promise.all([
      Task.find().sort(sort).skip(skip).limit(limit),
      Task.countDocuments(),
    ]);
    const totalPages = Math.ceil(total / limit);

    return res.status(200).json({
      status: "success",
      data: tasks,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1,
      },
    });
  } catch (error) {
    console.error("Task listing failed:", error);
    return res.status(500).json({
      status: "failed",
      message: "An error occurred while retrieving tasks",
    });
  }
};
const getTask = (req, res)=> {
    res.status(500).json({status:"failed", message:"route not yet available"})
}
const createTask = (req, res)=> {
    res.status(500).json({status:"failed", message:"route not yet available"})
}
const updateTask = (req, res)=> {
    res.status(500).json({status:"failed", message:"route not yet available"})
}
const deleteTask = (req, res)=> {
    res.status(500).json({status:"failed", message:"route not yet available"})
}

module.exports= {getAllTasks, getTask, createTask, updateTask, deleteTask}