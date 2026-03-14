const tipe_kamarModel = require('../models/index').tipe_kamar
const Op = require(`sequelize`).Op
const path = require(`path`)
const fs = require(`fs`)
const upload = require(`./upload-image`).single(`foto`)

exports.getAllType = async (request, response) => {
    /** call findAll() to get all data */
    let type = await tipe_kamarModel.findAll()
    return response.json({
        success: true,
        data: type,
        message: `All Tipe kamar has been loaded`
    })
}

exports.findType = async (request, response) => {
    /** define keyword to find data */
    let keyword = request.params.key
    /** call findAll() within where clause and operation
    * to find data based on keyword */
    let type = await tipe_kamarModel.findAll({
    where: {
    [Op.or]: [
    { id: { [Op.substring]: keyword } },
    { nama_tipe_kamar: { [Op.substring]: keyword } },
    { harga: { [Op.substring]: keyword } }
    ]
    }
    })
    return response.json({
    success: true,
    data: type,
    message: `All Users have been loaded`
    })
}

exports.addType = (request, response) => {
    /** run function upload */
    upload(request, response, async error => {
        /** check if there are error when upload */
        if (error) {
            return response.json({ message: error });
        }

        /** check if file is empty */
        if (!request.file) {
            return response.json({
                message: 'Nothing to Upload'
            });
        }

        /** prepare data from request */
        const harga = Number(request.body.harga); // Mengubah harga menjadi angka
        let newType = {
            nama_tipe_kamar: request.body.nama_tipe_kamar,
            harga: harga,
            deskripsi: request.body.deskripsi,
            foto: request.file.filename
        };

        /** Check if any field is empty */
        if (!newType.nama_tipe_kamar || !newType.harga || !newType.deskripsi || !newType.foto) {
            return response.json({
                success: false,
                message: 'Harus diisi semua' // Pesan kesalahan jika ada field yang kosong
            });
        }

        /** Check if harga is negative */
        if (harga < 0) {
            return response.json({
                success: false,
                message: 'Harga cannot be negative' // Pesan kesalahan jika harga negatif
            });
        }

        /** execute inserting data to event's table */
        tipe_kamarModel.create(newType)
            .then(result => {
                /** if insert's process success */
                return response.json({
                    success: true,
                    data: result,
                    message: 'New tipe kamar has been inserted'
                });
            })
            .catch(error => {
                /** if insert's process fail */
                return response.json({
                    success: false,
                    message: error.message
                });
            });
    });
};


exports.updateType = async (request, response) => {
    upload(request, response, async error => {
        /** check if there are error when upload */
        if (error) {
        return response.json({ message: error })
        }
   let id = request.params.id_tipe_kamar 
   /** prepare data that has been changed */
    let dataType = {
        nama_tipe_kamar: request.body.nama_tipe_kamar,
        harga: request.body.harga,
        deskripsi: request.body.deskripsi
        //foto: request.body.foto
    }

    if (request.file) {
        /** get selected event's data */
        const selectedType = await tipe_kamarModel.findOne({
        where: { id: id }
        })
        /** get old filename of image file */
        const oldImage = selectedType.foto
        /** prepare path of old image to delete file */
        const pathImage = path.join(__dirname, `../image`,
        oldImage)
        /** check file existence */
        if (fs.existsSync(pathImage)) {
        /** delete old image file */
        fs.unlink(pathImage, error =>
        console.log(error))
        }
        /** add new image filename to event object */
        dataType.foto = request.file.filename
        }
    /** execute update data based on defined id user */
    tipe_kamarModel.update(dataType, { where: { id: id } })
        .then(result => {
            /** if update's process success */
            return response.json({
                success: true,
                message: `Data tipe kamar has been updated`
            })
        })
        .catch(error => {
            /** if update's process fail */
            return response.json({
                success: false,
                message: error.message
            })
        })
    })   
}

/** create function for delete data */
exports.deleteType = (request, response) => {
    /** define id user that will be update */
    let id = request.params.id_tipe_kamar
    /** execute delete data based on defined id user */
    tipe_kamarModel.destroy({ where: { id: id } })
        .then(result => {
            /** if update's process success */
            return response.json({
                success: true,
                message: `Data tipe_kamar has been deleted`
            })
        })
        .catch(error => {
            /** if update's process fail */
            return response.json({
                success: false,
                message: error.message
            })
        })
}