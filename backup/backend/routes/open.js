const express = require("express")
const router = express.Router();
const {handleCloudFunction} = require('./../controllers/gcp/handleCloudFunction');
const { handleGcpLogs } = require("../controllers/gcp/handleGcpLogs");

router.post("/cloudFunction", handleCloudFunction)
router.get("/gcpLogs", handleGcpLogs)

module.exports = router

