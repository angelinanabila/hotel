const express = require(`express`)
const app = express()
app.use(express.json())

const tipeController = require(`../controllers/tipe_kamar.controller`)
const { authorize } = require('../controllers/auth.controller')
const {IsResepsionis, IsAdmin} = require('../middlewares/role-validation')

app.get("/", tipeController.getAllType)
app.get("/:key", tipeController.findType)
app.post("/", authorize, IsAdmin, tipeController.addType)
app.put("/:id_tipe_kamar", authorize, IsAdmin, tipeController.updateType)
app.delete("/:id_tipe_kamar", authorize, IsAdmin, tipeController.deleteType)

module.exports = app