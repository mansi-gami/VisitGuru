const mongoose = require('mongoose');
require('dotenv').config();

const connectDb = async () => {
    try {
        const connectionInstance = await mongoose.connect(
            process.env.MONGODB_URI,
            {
                useNewUrlParser: true,
                useUnifiedTopology: true,
            }
        );

        console.log(
            `\nMongoDB connected !! DB HOST : ${connectionInstance.connection.host}`
        );
    } catch (error) {
        console.log("MONGODB not connected error", error);
        process.exit(1);
    }
}

module.exports = connectDb;
