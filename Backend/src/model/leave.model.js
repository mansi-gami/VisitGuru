const { Schema, model } = require("mongoose");

const leaveSchema = new Schema(
    {
        empId: {
            type: Schema.Types.ObjectId,
            ref: "Employee",
            required: true,
        },
        date: {
            type: Date,
            required: true,
        },
        attendanceStatus: {
            type: String,
            enum: ["Present", "Absent", "HalfDayLeave", "FullDayLeave"],
            required: true,
        },
    },
    {
        timestamps: true
    }
);

const Leave = model("Leave", leaveSchema);
module.exports = { Leave };
