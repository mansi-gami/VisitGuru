const app = require('./app.js')
const port = 7532
const db = require('./db/index.js')

app.get('/', (req, res) => {
    res.send("Hii")
})

db()
    .then(() => {
        app.listen(port, '0.0.0.0', () => {
            console.log(`Server is running on http://0.0.0.0:${port}`)
        })
    })
    .catch((error) => {
        console.log("MONGODB connection Failed error", error);
        process.exit(1);
    })
