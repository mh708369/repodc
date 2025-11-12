const express = require('express');
const { logger } = require('./plugins/logger');
const cookieParser = require('cookie-parser');
const { connectMongoDB } = require('./connection')
const cors = require('cors');
const cron = require('node-cron');
require('dotenv').config()
// const {autoCleaner} = require('./automations/gcp')
const { scheduleChecker, quotaChecker } = require('./automations/azure')
// const {azureSandbox} = require('./automations/azureSandbox')

// Variables
const app = express();
const PORT = process.env.PORT || 8001;
const userRoute = require('./routes/user');
const adminRoute = require('./routes/admin');
const azureRoute = require('./routes/azure');
const gcpRoute = require("./routes/gcp");
const openRoute = require('./routes/open')
const sandboxRoute = require('./routes/sandbox')
const awsRoute = require('./routes/aws')

const { restrictToLoggedinUserOnly, checkAuth } = require('./middlewares/auth');
const { azureSandbox } = require('./automations/azureSandbox');

const corsOptions = {
  origin: ['http://localhost:3000', 'https://portal.synergificsoftware.com', 'https://www.cloudportal.co.in'], // Frontend origins
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'], // Allowed methods
  credentials: true, // Allow credentials (cookies, etc.)
  allowedHeaders: ['Content-Type', 'Authorization'], // Specify allowed headers
};

app.use(cors(corsOptions));

//middlewares
// app.use(cors());
app.use(express.json());
// Enable trust proxy if you're behind a proxy
app.set('trust proxy', true);

app.use(cookieParser());
//functions
connectMongoDB('mongodb://mongodb:27017/userdb')

//routers
app.use("/user", checkAuth, userRoute);
app.use("/admin", restrictToLoggedinUserOnly, adminRoute);
app.use("/azure", restrictToLoggedinUserOnly, azureRoute);
app.use("/gcp", restrictToLoggedinUserOnly, gcpRoute);
app.use("/sandbox", restrictToLoggedinUserOnly, sandboxRoute);
app.use("/aws", restrictToLoggedinUserOnly, awsRoute);
app.use("/open", openRoute);

// 🚨 FIX: Change from every 5 minutes to every minute
cron.schedule('* * * * *', () => {
  logger.info('⏰ Running scheduled tasks every minute...');
  scheduleChecker();
  quotaChecker();
  azureSandbox();
  // autoCleaner();
});

// Also run immediately on server start
logger.info('⏰ Initial run of scheduled tasks...');
scheduleChecker();
quotaChecker();
azureSandbox();

//  cron.schedule('0 */3 * * *', () => {
//   azureSandbox();
// });


app.listen(PORT, () => {
  logger.info(`Server is running on port ${PORT}`);
});