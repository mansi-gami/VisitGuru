const { messaging } = require('firebase-admin')
const { Contact } = require('../model/contact.model')

//Add Contact
const addContact = async (req, res) => {
    try {
        const { fullName, email, mobile, description } = req.body

        const contact = await Contact.create({ fullName, email, mobile, description })

        if (contact) {
            return res.json({
                success: true,
                message: "Contact Data Post."
            })
        }

    } catch (error) {
        return res.json({
            success: false,
            message: "Error in code.",
            error: error.message
        })
    }
}

//Get Contact
const getContact = async (req, res) => {
    try {
        const contact = await Contact.find({})
        if (contact) {
            return res.json({
                success: true,
                message: "Get Contact.",
                data: contact
            })
        }
    } catch (error) {
        return res.json({
            success: false,
            message: "Error in code."
        })
    }
}

module.exports = { addContact, getContact }