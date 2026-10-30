const mongoose = require("mongoose");
const User = require("./../model/userModel");
const getListQuery = require("../utils/listQuery");

const getUserFields = (body) => {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return null;
  }

  const fields = {};
  for (const field of ["name", "email", "age", "role"]) {
    if (Object.prototype.hasOwnProperty.call(body, field)) {
      fields[field] = body[field];
    }
  }

  return fields;
};

const sendError = (res, error) => {
  if (error.name === "ValidationError" || error.name === "CastError") {
    return res.status(400).json({
      status: "failed",
      message: error.message,
    });
  }

  if (error.code === 11000) {
    return res.status(409).json({
      status: "failed",
      message: "A user with that email already exists",
    });
  }

  console.error("User operation failed:", error);
  return res.status(500).json({
    status: "failed",
    message: "An error occurred while processing the user",
  });
};

const isValidUserId = (id) => mongoose.isValidObjectId(id);

const getAllUsers = async (req, res) => {
  const listQuery = getListQuery(req.query, [
    "name",
    "email",
    "age",
    "role",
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
    const [users, total] = await Promise.all([
      User.find().sort(sort).skip(skip).limit(limit),
      User.countDocuments(),
    ]);
    const totalPages = Math.ceil(total / limit);

    return res.status(200).json({
      status: "success",
      data: users,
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
    return sendError(res, error);
  }
};

const getUserById = async (req, res) => {
  if (!isValidUserId(req.params.id)) {
    return res
      .status(400)
      .json({ status: "failed", message: "Invalid user ID" });
  }

  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res
        .status(404)
        .json({ status: "failed", message: "User not found" });
    }

    return res.status(200).json({ status: "success", data: user });
  } catch (error) {
    return sendError(res, error);
  }
};

const createUser = async (req, res) => {
  const fields = getUserFields(req.body);
  if (fields === null) {
    return res
      .status(400)
      .json({ status: "failed", message: "A user object is required" });
  }

  try {
    const user = await User.create(fields);
    return res.status(201).json({ status: "success", data: user });
  } catch (error) {
    return sendError(res, error);
  }
};

const updateUser = async (req, res) => {
  if (!isValidUserId(req.params.id)) {
    return res
      .status(400)
      .json({ status: "failed", message: "Invalid user ID" });
  }

  const fields = getUserFields(req.body);
  if (fields === null || Object.keys(fields).length === 0) {
    return res.status(400).json({
      status: "failed",
      message: "At least one of name, email, or age must be provided",
    });
  }

  try {
    const user = await User.findByIdAndUpdate(req.params.id, fields, {
      new: true,
      runValidators: true,
    });
    if (!user) {
      return res
        .status(404)
        .json({ status: "failed", message: "User not found" });
    }

    return res.status(200).json({ status: "success", data: user });
  } catch (error) {
    return sendError(res, error);
  }
};

const deleteUser = async (req, res) => {
  if (!isValidUserId(req.params.id)) {
    return res
      .status(400)
      .json({ status: "failed", message: "Invalid user ID" });
  }

  try {
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) {
      return res
        .status(404)
        .json({ status: "failed", message: "User not found" });
    }

    return res.status(200).json({ status: "success", data: user });
  } catch (error) {
    return sendError(res, error);
  }
};

module.exports = {
  getAllUsers,
  getUserById,
  createUser,
  updateUser,
  deleteUser,
};
