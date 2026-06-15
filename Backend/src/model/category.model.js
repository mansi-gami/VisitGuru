const { Schema, model } = require('mongoose')

const categorySchema = new Schema({
    categoryName: {
        type: String,
        require: true
    },
    catimg: {
        type: String,
        require: true,
    },
})

const Category = model("Category", categorySchema)
module.exports = { Category }
