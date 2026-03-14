const kamarModel = require('../models/index').kamar
const tipe_kamarModel = require('../models/index').tipe_kamar
const userModel = require(`../models/index`).user
const pemesananModel = require(`../models/index`).pemesanan
const detail_pemesananModel = require(`../models/index`).detail_pemesanan

const moment = require("moment");
const Op = require(`sequelize`).Op
const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

const Sequelize = require("sequelize");
const sequelize = new Sequelize("ukk", "root", "", {
    host: "localhost",
    dialect: "mysql",
});

const bodyParser = require("body-parser");
const { access } = require("fs");

exports.getAllPemesanan = async (request, response) => {
    try {
      const result = await sequelize.query(
        `SELECT pemesanans.id, pemesanans.nomor_pemesanan, pemesanans.nama_pemesan, 
                pemesanans.email_pemesan, pemesanans.tgl_pemesanan, pemesanans.tgl_check_in, 
                pemesanans.tgl_check_out, pemesanans.nama_tamu, pemesanans.jumlah_kamar, 
                pemesanans.status_pemesanan, tipe_kamars.nama_tipe_kamar, users.nama_user 
                FROM pemesanans 
                JOIN tipe_kamars ON tipe_kamars.id = pemesanans.id_tipe_kamar 
                JOIN users ON users.id = pemesanans.id_user 
                ORDER BY users.id DESC`
      );
  
      if (result[0].length === 0) {
        return response.status(400).json({
          success: false,
          message: "No pemesanan to show",
        });
      }
  
      return response.json({
        success: true,
        data: result[0],
        message: 'Pemesanan has been loaded',
      });
    } catch (error) {
      return response.status(500).json({
        success: false,
        message: 'An error occurred: ' + error.message,
    });
  }
};


exports.getPemesananByEmail = async (request, response) => {
  try {
    // Ambil email dari parameter URL
    const email = request.params.email_pemesan;

    // Jalankan query SQL untuk mencari data pemesanan berdasarkan email
    const results = await sequelize.query(
      `SELECT * 
       FROM pemesanans
       WHERE email_pemesan = :email`,
      {
        replacements: { email: email },
        type: sequelize.QueryTypes.SELECT
      }
    );

    // Cek apakah data ditemukan
    if (results.length > 0) {
      return response.json({
        success: true,
        data: results,
        message: `Data pemesanan dengan email tersebut telah dimuat`
      });
    } else {
      return response.json({
        success: false,
        message: "Tidak ada data pemesanan yang cocok dengan email tersebut"
      });
    }
  } catch (error) {
    return response.status(500).json({
      success: false,
      message: `Terjadi kesalahan: ${error.message}`
    });
  }
};


exports.addPemesanan = async (request, response) => {
  try {
    // Validasi tanggal check-in dan check-out
    const tglCheckIn = new Date(request.body.tgl_check_in);
    const tglCheckOut = new Date(request.body.tgl_check_out);

    if (tglCheckIn >= tglCheckOut) {
      return response.status(400).json({
        success: false,
        message: 'Tanggal check-in tidak boleh lebih besar atau sama dengan tanggal check-out'
      });
    }

    // Validasi ID pengguna
    const userId = request.body.id_user;
    const userExists = await userModel.findOne({ where: { id: userId } });
    if (!userExists) {
      return response.status(400).json({
        success: false,
        message: 'User ID tidak valid'
      });
    }

    // Ambil ID tipe kamar
    let nama_tipe_kamar = request.body.nama_tipe_kamar;
    let tipeKamar = await tipe_kamarModel.findOne({
      where: {
       nama_tipe_kamar: nama_tipe_kamar,
      },
    });

    if (tipeKamar === null) {
      return response.status(400).json({
        success: false,
        message: 'Tipe kamar yang anda inputkan tidak ada'
      });
    }

    const jumlahKamarRequested = request.body.jumlah_kamar;
    const availableRooms = await sequelize.query(
      `SELECT COUNT(kamars.id) AS availableRooms
       FROM tipe_kamars
       LEFT JOIN kamars ON tipe_kamars.id = kamars.id_tipe_kamar
       LEFT JOIN detail_pemesanans ON kamars.id = detail_pemesanans.id_kamar 
          AND detail_pemesanans.tgl_akses BETWEEN '${request.body.tgl_check_in}' AND '${request.body.tgl_check_out}'
       WHERE tipe_kamars.id = '${tipeKamar.id}' 
          AND detail_pemesanans.tgl_akses IS NULL;`
    );

    // Check if available rooms are sufficient
    if (availableRooms[0][0].availableRooms < jumlahKamarRequested) {
      return response.status(400).json({
        success: false,
        message: 'Jumlah kamar tidak tersedia'
      });
    }

    let newPemesanan = {
      nomor_pemesanan: request.body.nomor_pemesanan,
      nama_pemesan: request.body.nama_pemesan,
      email_pemesan: request.body.email_pemesan,
      tgl_pemesanan: request.body.tgl_pemesanan,
      tgl_check_in: request.body.tgl_check_in,
      tgl_check_out: request.body.tgl_check_out,
      nama_tamu: request.body.nama_tamu,
      jumlah_kamar: jumlahKamarRequested,
      id_tipe_kamar: tipeKamar.id,
      status_pemesanan: request.body.status_pemesanan,
      id_user: userId
    };

    // Sisipkan pemesanan baru
    const pemesananResult = await pemesananModel.create(newPemesanan);

    // Menambahkan detail pemesanan
    for (let i = 0; i < jumlahKamarRequested; i++) {
      const result = await sequelize.query(
        `SELECT kamars.id
         FROM tipe_kamars
         LEFT JOIN kamars ON tipe_kamars.id = kamars.id_tipe_kamar
         LEFT JOIN detail_pemesanans ON kamars.id = detail_pemesanans.id_kamar 
            AND detail_pemesanans.tgl_akses BETWEEN '${request.body.tgl_check_in}' AND '${request.body.tgl_check_out}'
         WHERE tipe_kamars.id = '${tipeKamar.id}' 
            AND detail_pemesanans.tgl_akses IS NULL
         LIMIT 1;`
      );

      const detailPemesanan = {
        id_pemesanan: pemesananResult.id,
        id_kamar: result[0][0].id,
        tgl_akses: request.body.tgl_check_in,
        harga: tipeKamar.harga
      };

      // Simpan detail pemesanan ke dalam tabel detail_pemesanans
      await detail_pemesananModel.create(detailPemesanan);
    }

    return response.json({
      success: true,
      data: pemesananResult,
      message: 'New pemesanan and its details have been inserted'
    });
  } catch (error) {
    return response.status(500).json({
      success: false,
      message: 'Gagal membuat pemesanan: ' + error.message,
    });
  }
};



exports.findPemesanan = async (request, response) => {
  let tgl_pemesanan = request.params.tgl_pemesanan;

  try {
      const result = await sequelize.query(
          `SELECT pemesanans.id, pemesanans.nomor_pemesanan, pemesanans.nama_pemesan, pemesanans.email_pemesan, pemesanans.tgl_pemesanan, pemesanans.tgl_check_in, pemesanans.tgl_check_out, pemesanans.nama_tamu, pemesanans.jumlah_kamar, pemesanans.status_pemesanan, pemesanans.id_tipe_kamar
          FROM pemesanans 
          WHERE pemesanans.tgl_pemesanan = ? ORDER BY pemesanans.tgl_pemesanan DESC`, 
          {
              replacements: [tgl_pemesanan], 
              type: sequelize.QueryTypes.SELECT
          }
      );

      if (result.length === 0) {
          return response.status(400).json({
              success: false,
              message: "No pemesanan found",
          });
      }

      return response.json({
          success: true,
          data: result[0], 
          message: 'pemesanan found',
      });
  } catch (error) {
      return response.status(500).json({
          success: false,
          message: error.message,
      });
  }
};

// update status pemesanan
exports.updateStatusPemesanan = (request, response) => {
  /** prepare data that has been changed */
  let dataPemesanan = {
    status_pemesanan: request.body.status_pemesanan
  }
  /** define id pemesanan that will be update */
  let id = request.params.id_pemesanan
  /** execute update data based on defined id pemesanan */
  pemesananModel.update(dataPemesanan, { where: { id : id } })
  .then(result => {
  /** if update's process success */
    return response.json({
      success: true,
      message: `Pemesanan has been updated`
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


exports.getNota = async (request, response) => {
  try {
    const { nomor_pemesanan } = request.params;

 // Query SQL untuk mengambil data pemesanan berdasarkan nomor_pemesanan
    const result = await sequelize.query(
      `SELECT pemesanans.id, pemesanans.nomor_pemesanan, pemesanans.nama_pemesan, 
              pemesanans.email_pemesan, pemesanans.tgl_pemesanan, pemesanans.tgl_check_in, 
              pemesanans.tgl_check_out, pemesanans.nama_tamu, pemesanans.jumlah_kamar, 
              pemesanans.status_pemesanan, tipe_kamars.nama_tipe_kamar, tipe_kamars.harga, 
              users.nama_user
       FROM pemesanans
       JOIN tipe_kamars ON tipe_kamars.id = pemesanans.id_tipe_kamar
       JOIN users ON users.id = pemesanans.id_user
       WHERE pemesanans.nomor_pemesanan = :nomor_pemesanan`,
      {
        replacements: { nomor_pemesanan },
        type: sequelize.QueryTypes.SELECT
      }
    );

    if (result.length === 0) {
      return response.status(404).json({
        success: false,
        message: 'Pemesanan not found',
      });
    }

    const pemesanan = result[0];

    // Buat file PDF
    const doc = new PDFDocument();
    const filename = `Nota_Pemesanan_${pemesanan.nomor_pemesanan}.pdf`;
    const filePath = path.join(__dirname, '../nota', filename);

    // Save file in the server temporarily
    const writeStream = fs.createWriteStream(filePath);
    doc.pipe(writeStream);

    const totalHarga = pemesanan.harga * pemesanan.jumlah_kamar;

    // Header
    doc.fontSize(20).text('Nota Pemesanan Hotel', { align: 'center' });
    doc.moveDown();

    // Detail Hotel
    doc.fontSize(14).text('Nama Hotel: Bella Hotel and Resort');
    doc.text(`Tanggal Transaksi: ${pemesanan.tgl_pemesanan}`);
    doc.moveDown();

    // Detail Pemesanan
    doc.fontSize(16).text('Detail Pemesanan', { underline: true });
    doc.fontSize(12);
    doc.text(`Nomor Pemesanan: ${pemesanan.nomor_pemesanan}`);
    doc.text(`Nama Pemesan: ${pemesanan.nama_pemesan}`);
    doc.text(`Email Pemesan: ${pemesanan.email_pemesan}`);
    doc.text(`Tanggal Check-in: ${pemesanan.tgl_check_in}`);
    doc.text(`Tanggal Check-out: ${pemesanan.tgl_check_out}`);
    doc.text(`Jumlah Kamar: ${pemesanan.jumlah_kamar}`);
    doc.text(`Status Pemesanan: ${pemesanan.status_pemesanan}`);
    doc.text(`Tipe Kamar: ${pemesanan.nama_tipe_kamar}`);
    doc.text(`Harga Kamar: ${pemesanan.harga}`);
    doc.text(`Total Harga: ${totalHarga}`);
    doc.text(`Nama Tamu: ${pemesanan.nama_tamu}`);
    doc.moveDown();

    // Detail User
    doc.text(`Resepsionis: ${pemesanan.nama_user}`);
    doc.moveDown();

    // End PDF document
    doc.end();

    // Wait until PDF is created and send it in response
    writeStream.on('finish', () => {
      response.download(filePath, filename, (err) => {
        if (err) {
          console.error('Error downloading file:', err);
        }

        // Hapus file setelah dikirim ke client
        fs.unlinkSync(filePath);
      });
    });
  } catch (error) {
    return response.status(500).json({
      success: false,
      message: 'Gagal mencetak nota pemesanan: ' + error.message,
    });
  }
};