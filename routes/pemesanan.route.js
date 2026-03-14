const express = require("express");

const app = express();

app.use(express.json());

var bodyParser = require("body-parser");
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

const pemesananController = require("../controllers/pemesanan.controller");
const { authorize } = require('../controllers/auth.controller')
const {IsResepsionis, IsAdmin} = require('../middlewares/role-validation')

app.get("/", authorize, IsResepsionis, pemesananController.getAllPemesanan)
app.get("/:email_pemesan", pemesananController.getPemesananByEmail)
app.put("/:id_pemesanan", authorize, IsResepsionis, pemesananController.updateStatusPemesanan)
app.get("/tanggal/:tgl_pemesanan", authorize, IsResepsionis, pemesananController.findPemesanan)
app.get("/nota/:nomor_pemesanan", pemesananController.getNota)
app.post("/", pemesananController.addPemesanan)

module.exports = app