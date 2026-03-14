const { request, response } = require("express");
const express = require("express");
const app = express();

const tipe_kamarModel = require('../models/index').tipe_kamar
const kamarModel = require('../models/index').kamar
const pemesananModel = require('../models/index').pemesanan
const detail_pemesananModel = require('../models/index').detail_pemesanan
const Op = require(`sequelize`).Op
const moment = require("moment");

const Sequelize = require("sequelize");
const sequelize = new Sequelize("ukk", "root", "", {
    host: "localhost",
    dialect: "mysql",
});

const bodyParser = require("body-parser");
const { access } = require("fs");
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

exports.getAllRoom = async (request, response) => {
    const result = await sequelize.query(
      "SELECT kamars.id,kamars.nomor_kamar,tipe_kamars.nama_tipe_kamar FROM kamars JOIN tipe_kamars ON tipe_kamars.id = kamars.id_tipe_kamar ORDER BY kamars.id DESC"
    );
  
    console.log(result);
    if (result[0].length === 0) {
      return response.status(400).json({
        success: false,
        message: "nothing kamar to show",
      });
    }
    return response.json({
      success: true,
      data: result[0],
      message: `Room have been loaded`,
    });
};

//mendapatkan salah satu kamar berdasarkan nomor kamar
exports.findRoomByNumber = async (request, response) => {
  let nomor_kamar = request.params.nomor_kamar;

  const result = await sequelize.query(
    `SELECT kamars.id,kamars.nomor_kamar,tipe_kamars.nama_tipe_kamar FROM kamars JOIN tipe_kamars ON tipe_kamars.id = kamars.id_tipe_kamar where kamars.nomor_kamar= ${nomor_kamar} ORDER BY kamars.id DESC `
  );

  if (result[0].length === 0) {
    return response.status(400).json({
      success: false,
      message: "nothing kamar to show",
    });
  }

  return response.json({
    success: true,
    data: result[0],
    message: `Room have been loaded`,
  });
}

exports.addRoom = async (request, response) => {
  let nama_tipe_kamar = request.body.nama_tipe_kamar;
  let tipeId = await tipe_kamarModel.findOne({
    where: {
      [Op.and]: [{ nama_tipe_kamar: { [Op.substring]: nama_tipe_kamar } }],
    },
  });
  console.log(tipeId);

  if (tipeId === null) {
    return response.status(400).json({
      success: false,
      message: `Tipe kamar yang anda inputkan tidak ada`,
    });
  } else {
    let newRoom = {
      nomor_kamar: request.body.nomor_kamar,
      id_tipe_kamar: tipeId.id,
    };

    if (newRoom.nomor_kamar === "" || nama_tipe_kamar === "") {
      return response.status(400).json({
        success: false,
        message: `Mohon diisi semua`,
      });
    }

    let kamars = await kamarModel.findAll({
      where: {
        [Op.and]: [
          { nomor_kamar: newRoom.nomor_kamar },
          { id_tipe_kamar: newRoom.id_tipe_kamar },
        ],
      },
      attributes: ["id", "nomor_kamar", "id_tipe_kamar"],
    });
    
    if (kamars.length > 0) {
      return response.status(400).json({
        success: false,
        message: `Kamar yang anda inputkan sudah ada`,
      });
    }
    kamarModel
      .create(newRoom)
      .then((result) => {
        return response.json({
          success: true,
          data: result,
          message: `New Room has been inserted`,
        });
      })
      .catch((error) => {
        return response.status(400).json({
          success: false,
          message: error.message,
        });
      });
  }
};

exports.updateRoom = async (request, response) => {
  let nama_tipe_kamar = request.body.nama_tipe_kamar;
  let tipeId = await tipe_kamarModel.findOne({
    where: {
      [Op.and]: [{ nama_tipe_kamar: { [Op.substring]: nama_tipe_kamar } }],
    },
  });
  console.log(nama_tipe_kamar);

  if (tipeId === null) {
    return response.status(400).json({
      success: false,
      message: `Tipe kamar yang anda inputkan tidak ada`,
    });
  } else {
    let newRoom = {
      nomor_kamar: request.body.nomor_kamar,
      id_tipe_kamar: tipeId.id,
    };
    if (newRoom.nomor_kamar === "" || nama_tipe_kamar === "") {
      return response.status(400).json({
        success: false,
        message:
          "Harus diisi semua kalau tidak ingin merubah, isi dengan value sebelumnya",
      });
    }

    let idRoom = request.params.id;
    let getId = await kamarModel.findAll({
      where: {
        [Op.and]: [{ id: idRoom }],
      },
      attributes: ["id", "nomor_kamar", "id_tipe_kamar"],
    });
    if (getId.length === 0) {
      return response.status(400).json({
        success: false,
        message: "Kamar dengan id tersebut tidak ada",
      });
    }

    let kamars = await kamarModel.findAll({
      where: {
        [Op.and]: [
          { id: { [Op.ne]: idRoom } },
          {
            [Op.or]: [
              { nomor_kamar: newRoom.nomor_kamar },
            ],
          },
        ],
      },
      attributes: ["id", "nomor_kamar", "id_tipe_kamar"],
    });
    if (kamars.length > 0) {
      return response.status(400).json({
        success: false,
        message: `Kamar yang anda inputkan sudah ada`,
      });
    }

    kamarModel
      .update(newRoom, { where: { id: idRoom } })
      .then((result) => {
        return response.json({
          success: true,
          message: `Data room has been update`,
        });
      })
      .catch((error) => {
        return response.status(400).json({
          success: false,
          message: error.message,
        });
      });
  }
};

exports.deleteRoom = async (request, response) => {
  let idRoom = request.params.id;

  const kamar = await kamarModel.findAll({
    where: { [Op.and]: [{ id: idRoom }] },
    attributes: ["id", "nomor_kamar", "id_tipe_kamar", "createdAt", "updatedAt"],
  });
  

  if (kamar.length === 0) {
    return response.json({
      success: false,
      message: `Tidak ada kamar dengan id tersebut`,
    });
  }

  kamarModel
    .destroy({ where: { id: idRoom } })
    .then((result) => {
      return response.json({
        success: true,
        message: `room data has ben deleted`,
      });
    })
    .catch((error) => {
      return response.json({
        success: false,
        message: error.message,
      });
    });
};


exports.getAvailable = async (request, response) => {
  try {
    const tgl_check_in = request.body.tgl_check_in;
    const tgl_check_out = request.body.tgl_check_out;

    // Logging tanggal untuk debugging
    console.log('Tanggal Check-in:', tgl_check_in);
    console.log('Tanggal Check-out:', tgl_check_out);

    if (tgl_check_in === "" || tgl_check_out === "") {
      return response.status(400).json({
        success: false,
        message:
          "Harus diisi semua",
      });
    }
    
    if (tgl_check_in >= tgl_check_out) {
      return response.json({
          status: false,
          message: "Tanggal check-in tidak boleh lebih besar atau sama dengan tanggal check-out."
      });
    }

    // Query untuk mendapatkan kamar yang tersedia
    const result = await sequelize.query(
      `SELECT 
          tipe_kamars.id, 
          tipe_kamars.nama_tipe_kamar, 
          tipe_kamars.foto, 
          tipe_kamars.deskripsi, 
          tipe_kamars.harga
        FROM 
          tipe_kamars
      
        LEFT JOIN 
          kamars ON tipe_kamars.id = kamars.id_tipe_kamar
      
        LEFT JOIN 
          detail_pemesanans ON kamars.id = detail_pemesanans.id_kamar 
          AND detail_pemesanans.tgl_akses BETWEEN '${tgl_check_in}' AND '${tgl_check_out}'
      
        LEFT JOIN 
          pemesanans ON detail_pemesanans.id_pemesanan = pemesanans.id
      
        WHERE 
          detail_pemesanans.tgl_akses IS NULL 
          OR (pemesanans.status_pemesanan = 'checkout');`
    );
    

    // Log hasil query untuk debugging
    // console.log(result);

    return response.json({
      success: true,
      kamar_tersedia: result[0].length, // Menampilkan jumlah kamar yang tersedia
      data: result[0], // Menampilkan data kamar yang tersedia
      message: "Room have been loaded",
    });
  } catch (error) {
    return response.status(500).json({
      success: false,
      message: 'Error while loading available rooms: ' + error.message
    });
  }
};