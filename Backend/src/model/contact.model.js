const { Timestamp } = require('firebase-admin/firestore')
const { Schema, model } = require('mongoose')

const contactSchema = new Schema({
    fullName: {
        type: String,
        require: true
    },
    email: {
        type: String,
        require: true
    },
    mobile: {
        type: String,
        require: true
    },
    description: {
        type: String,
        require: true
    },
}, {
    timestamps: true
}
)

const Contact = model("Contact", contactSchema)
module.exports = { Contact }
