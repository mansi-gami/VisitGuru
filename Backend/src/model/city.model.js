const { Schema, model } = require('mongoose')

const citySchema = new Schema({
    cityName: {
        type: String,
        require: true
    }
})

const City = model("City", citySchema)
module.exports = { City }
