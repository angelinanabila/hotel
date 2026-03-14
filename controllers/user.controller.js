/** load model for `users` table */
const userModel = require(`../models/index`).user
const md5 = require(`md5`)
/** load Operation from Sequelize */
const Op = require(`sequelize`).Op
const upload = require(`./upload-image`).single(`foto`)

/** create function for read all data */
exports.getAllUser = async (request, response) => {
    /** call findAll() to get all data */
    let users = await userModel.findAll()
    return response.json({
    success: true,
    data: users,
    message: `All users have been loaded`
    })
}

/** create function for filter */
exports.findUser = async (request, response) => {
    /** define keyword to find data */
    let keyword = request.params.key
    /** call findAll() within where clause and operation
    * to find data based on keyword */
    let users = await userModel.findAll({
    where: {
    [Op.or]: [
    { id: { [Op.substring]: keyword } },
    { nama_user: { [Op.substring]: keyword } },
    { email: { [Op.substring]: keyword } },
    { role: { [Op.substring]: keyword } }
    ]
    }
    })
    return response.json({
    success: true,
    data: users,
    message: `All Users have been loaded`
    })
}

exports.addUser = (request, response) => {
    console.log('Request Body:', request.body);
    console.log('Uploaded File:', request.file);

    if (!request.file) {
        return response.json({ message: "No file uploaded" });
    }

    let newUser = {
        nama_user: request.body.nama_user,
        foto: request.file.filename,
        email: request.body.email,
        password: md5(request.body.password),
        role: request.body.role
    };

    userModel.create(newUser)
        .then(result => {
            return response.json({
                success: true,
                data: result,
                message: "New user has been inserted"
            });
        })
        .catch(error => {
            return response.json({
                success: false,
                message: error.message
            });
        });
};

/** create function for update user */
exports.updateUser = (request, response) => {
    /** prepare data that has been changed */
    let dataUser = {
    nama_user: request.body.nama_user,
    foto: request.body.foto,
    email: request.body.email,
    role: request.body.role
    }
    if (request.body.password) {
    dataUser.password = md5(request.body.password)
    }
    /** define id user that will be update */
    let id = request.params.id_user
    /** execute update data based on defined id user */
    userModel.update(dataUser, { where: { id : id } })
    .then(result => {
    /** if update's process success */
    return response.json({
    success: true,
    message: `Data user has been updated`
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

/** create function for delete data */
exports.deleteUser = (request, response) => {
    /** define id user that will be update */
    let id = request.params.id_user
    /** execute delete data based on defined id user */
    userModel.destroy({ where: { id : id } })
    .then(result => {
    /** if update's process success */
    return response.json({
    success: true,
    message: `Data user has been deleted`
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