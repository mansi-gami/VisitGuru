const { City } = require('../model/city.model.js')

//Add City
const addCity = async (req, res) => {
    try {
        const { cityName } = req.body
        if (!cityName) {
            return res.json({
                success: false,
                message: "City Name is required."
            })
        }

        await City.create({ cityName });

        res.json({
            success: true,
            message: 'City added successfully.'
        })
    } catch (error) {
        return res.json({
            success: 0,
            message: "Error in code.",
            error: error.message
        })
    }
}

//Get City
const getCity = async (req, res) => {
    try {
        const city = await City.aggregate([
            {
                $project: {

                    __v: 0
                }
            }
        ]);

        res.json({
            success: true,
            message: "Data Fetch Successfully.",
            data: city,
        });
    } catch (error) {
        return res.json({
            success: false,
            message: "Error in code.",
            error: error.message
        });
    }
};

//Delete City
const deleteCity = async (req, res) => {
    try {
        const _id = req.body._id;

        // Correct usage of findByIdAndDelete
        const data = await City.findByIdAndDelete(_id);

        if (data) {
            return res.json({
                success: true,
                message: "City Deleted Successfully."
            });
        } else {
            // If no city is found
            return res.json({
                success: false,
                message: "City not found."
            });
        }
    } catch (error) {
        console.error("Error deleting city:", error); // Log error for debugging
        return res.json({
            success: false,
            message: "Error in code.",
            error: error.message // Include error message for better debugging
        });
    }
}

module.exports = { addCity, getCity, deleteCity }