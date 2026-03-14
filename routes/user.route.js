const express = require(`express`)
const app = express()

app.use(express.json())

const userController = require(`../controllers/user.controller`)
const { validateUser } = require("../middlewares/user-validation")
const { authorize } = require('../controllers/auth.controller')
const {IsResepsionis, IsAdmin} = require('../middlewares/role-validation')
const upload = require('../controllers/upload-image')

app.get("/", authorize, IsAdmin, userController.getAllUser)
app.get("/:key", authorize, IsAdmin, userController.findUser)
app.post("/",upload.single('foto'), validateUser, authorize, IsAdmin, userController.addUser)
app.put("/:id_user", authorize, IsAdmin, userController.updateUser)
app.delete("/:id_user", authorize, IsAdmin, userController.deleteUser)

module.exports = app