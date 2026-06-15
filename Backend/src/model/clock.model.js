const { Schema, model } = require("mongoose");

const clockSchema = new Schema({
    empId: {
        type: Schema.Types.ObjectId,
        ref: "Employee",
    },
    shopId: {
        type: Schema.Types.ObjectId,
        ref: "Freelancer",
    },
    clockIn: {
        type: Date,
        required: true,
    },
    clockOut: {
        type: Date,
        default: null,
    },
});

const Clock = model("Clock", clockSchema);
module.exports = { Clock };
