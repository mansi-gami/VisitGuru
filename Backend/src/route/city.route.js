const { Router } = require("express");
const { addCity, getCity, deleteCity } = require("../controller/city.controller");
const router = Router();

router.route("/addCity").post(addCity);
router.route("/getCity").get(getCity);
router.route("/deleteCity").delete(deleteCity);

module.exports = router;


