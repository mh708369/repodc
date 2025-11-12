const express = require('express');
const { handleCreateSandboxUser, handleCreateSandbox, handleDeleteSandbox, handleGetSandbox, handleDeleteSandboxUser, handleGetSandboxUser } = require('../controllers/sandbox');
const router = express.Router();

router.post('/user', handleCreateSandboxUser);
router.delete('/user', handleDeleteSandboxUser);
router.get('/user', handleGetSandboxUser);
router.post('/azure', handleCreateSandbox);
router.delete('/azure', handleDeleteSandbox);
router.get('/azure', handleGetSandbox);

module.exports = router