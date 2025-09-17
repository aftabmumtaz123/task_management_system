const express = require('express');
const router = express.Router()
const upload = require('../config/multer')

const {home, register, getRegister, login, getLogin, logout, refresh} = require("./../controller/authController")



router.get("/", home)
router.post("/auth/register", upload.single("image"),register)
router.get("/auth/register", getRegister)
router.post("/auth/login", login)
router.get("/auth/login", getLogin)

router.get('/auth/logout', logout)
router.get('/refresh', refresh)



module.exports = router