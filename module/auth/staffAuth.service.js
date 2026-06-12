const jwt = require("jsonwebtoken");
const Staff = require("../user/staff.model");

const loginStaffWithoutPassword = async ({ identifier }) => {
  const value = String(identifier || "").trim();

  if (!value) {
    const error = new Error("Email, mobile number, or employee code is required");
    error.statusCode = 400;
    throw error;
  }

  const staff = await Staff.findOne({
    role: "STAFF",
    status: "ACTIVE",
    $or: [
      { email: value.toLowerCase() },
      { contactNumber: value },
      { employeeCode: value },
    ],
  }).lean();

  if (!staff) {
    const error = new Error("Staff not found or inactive");
    error.statusCode = 404;
    throw error;
  }

  if (!staff.storeCode) {
    const error = new Error("Staff is not mapped with any store");
    error.statusCode = 400;
    throw error;
  }

  const tokenPayload = {
    id: String(staff._id),
    employeeCode: staff.employeeCode,
    name: staff.name,
    email: staff.email,
    contactNumber: staff.contactNumber,
    role: "STAFF",
    storeCode: staff.storeCode,
    storeName: staff.storeName,
    city: staff.city,
    region: staff.region,
    managerId: staff.managerId,
    managerName: staff.managerName,
    managerEmail: staff.managerEmail,
  };

  const token = jwt.sign(tokenPayload, process.env.JWT_SECRET, {
    expiresIn: "30d",
  });

  return {
    token,
    expiresIn: "30d",
    user: {
      id: String(staff._id),
      employeeCode: staff.employeeCode,
      name: staff.name,
      email: staff.email,
      contactNumber: staff.contactNumber,
      role: "STAFF",
      designation: staff.designation,
      department: staff.department,
      storeCode: staff.storeCode,
      storeName: staff.storeName,
      city: staff.city,
      region: staff.region,
      managerId: staff.managerId,
      managerName: staff.managerName,
      managerEmail: staff.managerEmail,
      managerContactNumber: staff.managerContactNumber,
      assignedStore: staff.assignedStore || {
        storeCode: staff.storeCode,
        storeName: staff.storeName,
        city: staff.city,
        region: staff.region,
      },
      weeklyOff: staff.weeklyOff || "",
    },
  };
};

module.exports = { loginStaffWithoutPassword };
