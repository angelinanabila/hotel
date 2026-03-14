const express = require("express");

const app = express();

app.use(express.json());

var bodyParser = require("body-parser");
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

const kamarController = require("../controllers/kamar.controller");
const { authorize } = require('../controllers/auth.controller')
const {IsResepsionis, IsAdmin} = require('../middlewares/role-validation')

app.get("/", authorize, IsAdmin, kamarController.getAllRoom)
app.get("/:nomor_kamar", authorize, IsAdmin, kamarController.findRoomByNumber)
app.post("/", authorize, IsAdmin, kamarController.addRoom)
app.put("/:id", authorize, IsAdmin, kamarController.updateRoom)
app.delete("/:id", authorize, IsAdmin, kamarController.deleteRoom)

app.post("/available", kamarController.getAvailable)


module.exports = app