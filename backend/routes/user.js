const express = require('express');
const {handleUserLogin, handleUserLogout} = require('./../controllers/user')

const router = express.Router();

router.post('/login', handleUserLogin);
router.post('/logout', handleUserLogout);

module.exports = router