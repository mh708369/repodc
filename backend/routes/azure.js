const express = require('express');
const {handleGetTrainingName, handleGetTemplates, handleGetMachines, handleVMRestart} = require('../controllers/users/azure')
const {handleGetTrainingPorts, handleOpenTrainingPorts, handleCloseTrainingPorts} = require('./../controllers/users/port')
const {handleGetExistingSchedule, handleDeleteSchedule, handleCreateSchedule} = require("./../controllers/users/schedule")
const {handleGetBillingStats, handleGetLogs, handleGetVMnames} = require('./../controllers/users/billingStats')
const {handleCreateMachines} = require ('./../controllers/users/azureVmCreate')
const {handleVMOperations} = require('./../controllers/users/vm')
const {handleKillTraining} = require("./../controllers/killTraining")
const router = express.Router();

router.get('/trainingName', handleGetTrainingName);
router.get('/ports', handleGetTrainingPorts);
router.post('/ports', handleOpenTrainingPorts);
router.delete('/ports', handleCloseTrainingPorts);
router.get('/schedules', handleGetExistingSchedule);
router.delete('/schedules', handleDeleteSchedule);
router.post('/schedules', handleCreateSchedule);
router.get('/templates', handleGetTemplates);
router.get('/billing', handleGetBillingStats);
router.get('/logs', handleGetLogs);
router.get('/vmnames', handleGetVMnames);
router.get('/machines', handleGetMachines)
router.post('/machines', handleCreateMachines)
router.patch('/machines', handleVMOperations);
router.patch('/machinesRestart', handleVMRestart);
router.delete('/killTraining', handleKillTraining);

module.exports = router