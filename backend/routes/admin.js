const express = require('express');
const router = express.Router();
const {
    handleFetchOrganization,
    handleDeleteOrganization,
    handleCreateOrganization,
    handleFetchUsers,
    handleAssignTemplate,
    handleGetTemplate,
    handleCreateTemplate,
    handleGetAssignTemplate,
    handleCreateUser,
    handleDeleteLogs,
    handleDeleteUser,
    handleDeleteTemplate,
    handleDeleteAssignTemplate,
    handleGetAccounts, // ✅ CORRECT NAME - NO DUPLICATE "handle"
    handleCreateOrder,
    handlePaymentVerify,
    handleGetLedger,
    handleAddTransaction,
    handleCaptureVm,
    // ADD THESE NEW CONTROLLERS
    handleDeleteTransaction,
    handleUpdateTransaction,
    // ✅ ADDED: controller to generate/download invoice PDF
    handleGetInvoicePdf
} = require('./../controllers/admin');
const { handleDashboardFunction } = require("../controllers/Dashboard/handleDashboardFunction");
const { handleGetQuota, handleIncreaseQuota } = require('../controllers/quota');
const { handleGetMyUser } = require('../controllers/myuser');

router.get('/organization', handleFetchOrganization);
router.delete('/organization', handleDeleteOrganization);
router.post('/organization', handleCreateOrganization);
router.get('/users', handleFetchUsers);
router.post('/users', handleCreateUser);
router.delete('/users', handleDeleteUser);
router.post('/assignTemplate', handleAssignTemplate);
router.delete('/assignTemplate', handleDeleteAssignTemplate);
router.get('/assignTemplate', handleGetAssignTemplate);
router.get('/template', handleGetTemplate);
router.post('/template', handleCreateTemplate);
router.delete('/template', handleDeleteTemplate);
router.delete('/logs', handleDeleteLogs);
router.get("/dashboard", handleDashboardFunction);

// ✅ FIXED: no duplicate "handle"
router.get("/ledger/accounts", handleGetAccounts);

router.get("/ledger", handleGetLedger);
router.post("/ledger/addTransaction", handleAddTransaction);

// ✅ ADDED: invoice PDF download route (matches frontend `/admin/ledger/invoice/pdf/:id`)
router.get("/ledger/invoice/pdf/:id", handleGetInvoicePdf);

// Transaction management
router.delete("/ledger/transactions/:transactionId", handleDeleteTransaction);
router.put("/ledger/transactions/:transactionId", handleUpdateTransaction);

router.post("/ledger/order", handleCreateOrder);
router.post("/ledger/paymentVerify", handlePaymentVerify);
router.get("/quota", handleGetQuota);
router.post("/quota", handleIncreaseQuota);
router.get("/myuser", handleGetMyUser);
router.post("/capture", handleCaptureVm);

module.exports = router;
