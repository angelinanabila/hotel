const express = require(`express`)
const app = express()
const PORT = 8000
const cors = require(`cors`)
app.use(cors())

const auth = require(`./routes/auth.route`)
const userRoute = require(`./routes/user.route`)
const tipeRoute = require(`./routes/tipe_kamar.route`)
const kamarRoute = require(`./routes/kamar.route`)
const pemesananRoute = require(`./routes/pemesanan.route`)

app.use(`/user`, userRoute)
app.use(`/tipe`, tipeRoute)
app.use(`/kamar`, kamarRoute)
app.use(`/pemesanan`, pemesananRoute)
app.use(express.static(__dirname))
app.use(`/auth`, auth)
/** run server based on defined port */
app.listen(PORT, () => {
    console.log(`Server of Hotel runs on port ${PORT}`)
})