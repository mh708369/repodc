require('dotenv').config()
const User = require('./../models/user')
const { logger } = require('./../plugins/logger')
const Organization = require('./../models/organization')
const Templates = require('./../models/templates')
const Training = require('./../models/training')
const VM = require('./../models/vm')
// const { generatePdfReport } = require('./../functions/templates/vmDeleted')
const path = require('path'); // Ensure this is imported for path handling
const Razorpay = require('razorpay')
const { timeStamp } = require('console')
const crypto = require('crypto');
const fs = require('fs');
const { createObjectCsvWriter } = require('csv-writer');
const queues = require('./newQueues')


const razorpayId = process.env.RAZORPAY_ID;
const razorpayKey = process.env.RAZORPAY_KEY;

const razorpay = new Razorpay({
    key_id: razorpayId,
    key_secret: razorpayKey
});

async function handleFetchOrganization(req, res) {
    const results = await Organization.find({});
    const organization = results.map(result => result.organization);
    res.status(200).json({ organization: organization });
}

async function handleDeleteOrganization(req, res) {
    const { organization } = req.body;
    console.log(organization)

    try {
        await Organization.findOneAndDelete({ organization: organization })
        return res.status(200).json({ message: `Organization : ${organization} deleted` })
    } catch (error) {
        logger.error(`Error Deleting Organization ${organization}`)
        return res.status(500).json({ message: "Internal Error" })
    }
}
async function handleCreateOrganization(req, res) {
    const { organization } = req.body;
    if (!organization)
        return res.status(400).json({ message: "Data insufficient" })
    let cleanOrganization = organization.toLowerCase().replace(/[^a-z]/g, '');
    try {
        await Organization.create({
            organization: cleanOrganization,
        });
        res.status(200).json({ message: "Organization Created" })

    } catch (error) {
        logger.error(`Error in creating Organization ${organization}`)
        res.status(500).json({ message: "Internal Error" })
    }


}
async function handleFetchUsers(req, res) {
    const users = await User.find({}, 'email userType userTag organization -_id');
    res.status(200).json(users);
}

async function handleAssignTemplate(req, res) {
    const { organization, template } = req.body;
    if (!organization || !template)
        return res.status(400).json({ message: "Organization and template required to assign" })
    try {
        await Organization.findOneAndUpdate({ organization: organization }, { $push: { templates: template } })
        res.status(200).json({ message: `Template ${template} assigned to ${organization}` })
    } catch (error) {
        logger.error('Error assigning Template:', error.message);
        res.status(500).json({ message: 'Internal Server Error' });
    }
}

async function handleDeleteAssignTemplate(req, res) {
    const { organization, template } = req.body;
    if (!organization || !template)
        return res.status(400).json({ message: "Organization and template required to remove assigned" })
    try {
        await Organization.findOneAndUpdate({ organization: organization }, { $pull: { templates: template } })
        res.status(200).json({ message: `Template ${template} removed from ${organization}` })
    } catch (error) {
        logger.error('Error removing Template:', error.message);
        res.status(500).json({ error: 'Internal Server Error' });
    }
}

async function handleGetAssignTemplate(req, res) {
    try {
        const organizations = await Organization.find({}, "organization templates");

        // Flatten the data into the desired format
        const formattedTemplates = organizations.flatMap(org =>
            org.templates.map(template => ({
                organization: org.organization,
                template: template
            }))
        );

        res.status(200).json(formattedTemplates);
    } catch (error) {
        logger.error('Error Fetching assigned Template:', error.message);
        res.status(500).json({ error: 'Internal Server Error' });
    }
}

async function handleGetTemplate(req, res) {
    try {
        const templates = await Templates.find({}, "name creation.vmSize creation.os creation.licence")
        res.status(200).json(templates)
    } catch (error) {
        logger.error('Error fetching Template:', error.message);
        res.status(500).json({ error: 'Internal Server Error' });
    }
}

async function handleDeleteTemplate(req, res) {
    const { template } = req.body;
    console.log(template)
    try {
        await Templates.findOneAndDelete({ name: template })
        res.status(200).json({ message: "Template Deleted" })
    } catch (error) {
        logger.error('Error fetching Template:', error.message);
        res.status(500).json({ error: 'Internal Server Error' });
    }
}
async function handleCreateTemplate(req, res) {
    const { name, rate, resourceGroup, vmSize, imageId, location, os, vnet, licence, cpu, memory, storage, disk, planPublisher, product, version, isOfficial } = req.body;
    try {
        await Templates.create({
            name: name,
            rate: rate,
            creation: {
                resourceGroup: resourceGroup,
                vmSize: vmSize,
                imageId: imageId,
                location: location,
                os: os,
                vnet: vnet,
                licence: licence,
                planPublisher: planPublisher,
                product: product,
                version: version,
                official: isOfficial || false
            },
            display: {
                cpu: cpu,
                memory: memory,
                os: os,
                storage: storage,
                disk: disk
            }
        })
        res.status(200).json({ message: "Template Created" })
    } catch (error) {
        logger.error('Error fetching Template:', error.message);
        res.status(500).json({ error: 'Internal Server Error' });
    }
}

async function handleCreateUser(req, res) {
    const { email, password, organization, name, userType } = req.body;
    if (!email || !password || !organization || !userType)
        return res.status(400).json({ message: "Data insufficient" })

    try {
        await User.create({
            email: email,
            password: password,
            organization: organization,
            name: name,
            userType: userType
        });
        res.status(200).json({ message: "User Created" })

    } catch (error) {
        logger.error(`Error in creating user ${email}`)
        res.status(500).json({ message: "Internal Error" })
    }


}

async function handleDeleteUser(req, res) {
    const { email, organization } = req.body;
    if (!email || !organization)
        return res.status(400).json({ message: "Data insufficient" })

    try {
        await User.findOneAndDelete({ email: email, organization: organization })
        res.status(200).json({ message: "User Deleted" })

    } catch (error) {
        logger.error(`Error in deleting user ${email}`)
        res.status(500).json({ message: "Internal Error" })
    }
}

async function handleDeleteLogs(req, res) {
    const { trainingName } = req.body;

    if (!trainingName) {
        return res.status(400).json({ message: "Training Name is required" });
    }

    try {
        // Step 1: Find the training and organization details
        const data = await Training.findOne({ name: trainingName }, "vmUserMapping.userEmail status organization -_id").lean();

        if (!data) {
            return res.status(404).json({ error: 'Training not found' });
        }

        if (data.status !== "deleted") {
            return res.status(400).json({ message: "Please Kill the training first" });
        }

        const organization = data.organization;

        if (!organization) {
            return res.status(400).json({ message: "Organization not found for this training" });
        }

        // Step 2: Find the admin's email for the organization
        const adminData = await User.findOne({ organization: organization, userType: "admin" }, 'email -_id').lean();

        if (!adminData || !adminData.email) {
            return res.status(404).json({ message: "Admin for this organization not found" });
        }

        const adminEmail = adminData.email;

        // Step 3: Fetch VM data
        const vmData = await VM.find({ trainingName: trainingName }, 'name trainingName email logs duration rate -_id').lean();

        // Step 4: Generate CSV Report
        const timestamp = new Date().toISOString().replace(/:/g, '-').replace('T', '_').split('.')[0]; // YYYY-MM-DD_HH-MM-SS
        const directoryPath = `/usr/src/app/shared_logs/${organization}`;

        if (!fs.existsSync(directoryPath)) {
            fs.mkdirSync(directoryPath, { recursive: true });
        }

        const csvFilePath = `${directoryPath}/${trainingName}_${timestamp}.csv`;

        const csvWriter = createObjectCsvWriter({
            path: csvFilePath,
            header: [
                { id: 'name', title: 'VM Name' },
                { id: 'trainingName', title: 'Training Name' },
                { id: 'email', title: 'User Email' },
                { id: 'action', title: 'Action' },  // New column (Start or Stop)
                { id: 'timestamp', title: 'Time' }, // Formatted Time
                { id: 'duration', title: 'Duration (mins)' }, // Converted to hours       
                { id: 'rate', title: 'Rate' } // Converted to hours
            ]
        });

        const formatTimestamp = (isoDate) => {
            if (!isoDate) return "N/A"; // Handle missing timestamps

            try {
                const utcDate = new Date(isoDate); // Parse UTC date
                if (isNaN(utcDate.getTime())) throw new Error("Invalid Date");

                // Convert to IST (UTC+5:30)
                const istOffset = 5.5 * 60 * 60 * 1000; // 5 hours 30 minutes in milliseconds
                const istDate = new Date(utcDate.getTime() + istOffset);

                return istDate.toISOString().replace('T', ' ').slice(0, 19);
            } catch (error) {
                console.error("Invalid timestamp detected:", isoDate);
                return "Invalid Date";
            }
        };


        // Function to generate CSV
        async function generateCSV(vmData) {
            try {
                const csvData = [];

                vmData.forEach(vm => {
                    vm.logs.forEach(log => {
                        csvData.push({
                            name: vm.name,
                            trainingName: vm.trainingName,
                            email: vm.email,
                            action: 'Start',
                            timestamp: formatTimestamp(log.start), // ✅ Safe access
                        });

                        csvData.push({
                            name: vm.name,
                            trainingName: vm.trainingName,
                            email: vm.email,
                            action: 'Stop',
                            timestamp: formatTimestamp(log.stop), // ✅ Safe access
                            duration: log.duration ? log.duration.toFixed(2) : "0.00",
                            rate: vm.rate ? vm.rate.toFixed(2) : "0.00"
                        });
                    });
                });

                if (csvData.length === 0) {
                    console.warn("No logs found, CSV generation skipped.");
                    return;
                }

                await csvWriter.writeRecords(csvData);
                console.log('CSV file created successfully:', csvFilePath);
            } catch (error) {
                console.error('Error writing CSV:', error);
            }
        }

        await generateCSV(vmData);

        // Step 5: Prepare the email with CSV attachment
        if (fs.existsSync(csvFilePath)) {
            const emailData = {
                email: adminEmail,
                subject: "Your VM Usage Report is ready",
                body: `
                <p style="font-size: 16px; color: #333; margin: 0;">Dear ${organization},</p>
                <p style="font-size: 16px; color: #333; margin: 10px 0;">
                    We are pleased to inform you that your usage report is ready. Please find the attached document for your review.
                </p>
                <p style="font-size: 16px; color: #333; margin: 10px 0;">
                    We will be sending you a tax invoice shortly.
                </p>
                <p style="font-size: 16px; color: #333; margin: 10px 0;">
                    Thank you for choosing Synergific Software. We appreciate your trust in us and look forward to assisting you with any further requirements you may have.
                </p>
                <p style="font-size: 16px; color: #333; margin: 10px 0;">Best regards,</p>
                <p style="font-size: 16px; color: #333; margin: 10px 0;">
                    Krishan Agarwal <br/>
                    Delivery Team <br/>
                    Synergific Software Pvt. Ltd. <br/>
                    <a href="mailto:krishan@synergificsoftware.com" style="color: #1a73e8; text-decoration: none;">krishan@synergificsoftware.com</a>
                </p>
            `,
                attachment: {
                    filename: `${trainingName}_${timestamp}.csv`,
                    path: csvFilePath // Correct CSV file path
                },
            };

            // Step 6: Add email to the queue
            await queues['email-queue'].add(emailData);
        } else {
            console.error("CSV file not found, email not queued.");
        }

        // Step 7: Delete Training and Users
        const userEmails = data.vmUserMapping.map(({ userEmail }) => userEmail);

        await VM.deleteMany({ trainingName });

        await User.deleteMany({
            email: { $in: userEmails },
            userType: { $eq: 'user' }
        });

        await Training.deleteOne({ name: trainingName });

        // Step 8: Respond with a success message
        res.status(200).json({ message: "Database Cleaned" });

    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Internal server error' });
    }
}


const handleGetAccounts = async (req, res) => {
    try {
        let organization;

        if (req.user.userType === 'superadmin') {
            organization = req.query.organization; // Superadmin can fetch any organization
        } else {
            organization = req.user.organization; // Regular users only see their assigned organization
        }

        // Validate if organization is provided (for non-superadmins)
        if (!organization) {
            return res.status(400).json({ message: "Organization parameter is required" });
        }

        // Query to fetch only 'transactions' and 'legal' fields
        const accountDetails = await Organization.findOne(
            { organization: organization },
            'transactions legal'
        ).lean(); // Improve performance by returning plain object

        // If accountDetails not found, return a 404
        if (!accountDetails) {
            return res.status(404).json({ message: "Organization not found" });
        }

        // Return the account details if found
        return res.status(200).json(accountDetails);
    } catch (error) {
        logger.error("Error fetching account details:", error);

        return res.status(500).json({
            message: "Error retrieving account details",
            error: error.message || "Unknown error"
        });
    }
};


const handleGetLedger = async (req, res) => {
    try {
        // Fetch only the required fields from the database
        const organizations = await Organization.find({}, 'organization legal').lean();

        if (!organizations || organizations.length === 0) {
            return res.status(404).json({ message: "No organizations found" });
        }

        // Compute total values
        let totalInvoice = 0;
        let totalPayment = 0;
        let totalBalance = 0;

        // Transform data into required format
        const ledgerArray = organizations.map(org => {
            const { invoice = 0, payment = 0, balance = 0, name } = org.legal || {};

            // Accumulate totals
            totalInvoice += invoice;
            totalPayment += payment;
            totalBalance += balance;

            return {
                name: name,
                organization: org.organization,
                invoice,
                payment,
                balance
            };
        });

        // Return structured response
        return res.status(200).json({
            totalInvoice,
            totalPayment,
            totalBalance,
            ledger: ledgerArray
        });

    } catch (error) {
        logger.error("Error fetching ledger data:", error);
        return res.status(500).json({
            message: "Error retrieving ledger data",
            error: error.message || "Unknown error"
        });
    }
};


const handleAddTransaction = async (req, res) => {
    try {
        let { organization, id, date, type, amount, particular } = req.body;

        amount = Number(amount) || 0; // Ensure amount is a valid number

        // Validate required fields
        if (!organization || !id || !amount || !date || !type) {
            return res.status(400).json({ message: "Missing required fields" });
        }

        // Validate amount (should be positive)
        if (amount <= 0) {
            return res.status(400).json({ message: "Amount must be greater than zero" });
        }

        // Normalize type to lowercase
        type = type.toLowerCase();

        // Validate type
        if (type !== "invoice" && type !== "payment") {
            return res.status(400).json({ message: "Invalid transaction type. Must be 'invoice' or 'payment'." });
        }

        // Create a new transaction object
        const newTransaction = {
            date: new Date(date),
            particular: particular || (type === "invoice" ? "Invoice Issued" : "Payment Received"),
            id,
            [type]: amount, // Assigns amount to either 'invoice' or 'payment' dynamically
        };

        // Construct $inc object for updating legal summary
        let updateFields = { [`legal.${type}`]: amount }; // Increment either invoice or payment

        if (type === "invoice") {
            updateFields["legal.balance"] = amount; // Increase balance if it's an invoice
        } else {
            updateFields["legal.balance"] = -amount; // Decrease balance if it's a payment
        }

        // Perform MongoDB update in one operation
        const updatedOrg = await Organization.findOneAndUpdate(
            { organization: organization },
            {
                $push: { transactions: newTransaction },
                $inc: updateFields,
            },
            { new: true, runValidators: true }
        );

        // If organization not found
        if (!updatedOrg) {
            return res.status(404).json({ message: "Organization not found" });
        }

        // Log success
        logger.info(
            `Transaction added successfully for ${organization}. Updated Invoice: ${updatedOrg.legal.invoice}, Payment: ${updatedOrg.legal.payment}, Balance: ${updatedOrg.legal.balance}`
        );

        // Return success response
        return res.status(200).json({
            message: "Transaction added successfully",
            updatedBalance: updatedOrg.legal.balance,
            updatedInvoice: updatedOrg.legal.invoice,
            updatedPayment: updatedOrg.legal.payment,
        });

    } catch (error) {
        logger.error("Error adding transaction:", error);
        return res.status(500).json({
            message: "Error adding transaction",
            error: error.message || "Unknown error",
        });
    }
};


const handleCreateOrder = async (req, res) => {
    const { amount } = req.body;
    try {
        const options = {
            amount: amount * 100,
            currency: "INR",
            receipt: `reciept#${Date.now()}`,
        }
        const order = await razorpay.orders.create(options);
        logger.info(`Order Created for ${req.user.organization}`)
        res.json({ success: true, amount: amount, order_id: order.id });

    } catch (error) {
        logger.error('Error creating Razorpay order:', error);
        res.status(500).json({ success: false, message: 'Error creating order' });
    }
}

const handlePaymentVerify = async (req, res) => {
    const { payment_id, order_id, signature, amount } = req.body;
    const { organization } = req.user
    const generated_signature = crypto
        .createHmac(`sha256`, razorpayKey)
        .update(order_id + '|' + payment_id)
        .digest('hex');

    if (generated_signature === signature) {
        logger.info('Payment Verified', { payment_id, order_id, timeStamp: new Date() });
        const newTransaction = {
            date: new Date(),
            particular: "Payment",
            id: payment_id,
            payment: amount
        }

        await Organization.findOneAndUpdate({ organization: organization }, {
            $push: { transactions: newTransaction },
            $inc: {
                "legal.balance": -amount,
                "legal.payment": amount // Increase total payment
            }
        },
            { new: true })
        res.status(200).json({ success: true, message: 'Payment verified' });
    }
    else {
        res.status(400).json({ success: false, message: 'Payment verification failed' });
    }
}

const handleCaptureVm = async (req, res) => {
    try {
        const { vm } = req.body;
        const vmData = {
            vm: vm
        }

        // Validate input
        if (!vm) {
            return res.status(400).json({ message: "VM name is required to capture" });
        }

        // Queue the VM capture job
        await queues["azure-vm-capture"].add(vmData);
        logger.info(`VM Capture started for: ${vm}`);

        // Send success response
        return res.status(200).json({ message: "Capture process initiated" });
    } catch (error) {
        logger.error(`Error Capturing VM: ${error.message || error}`);
        return res.status(500).json({ message: "Internal Error in capturing VM" });
    }
};


module.exports = {
    handleFetchOrganization,
    handleDeleteOrganization,
    handleCreateOrganization,
    handleFetchUsers,
    handleAssignTemplate,
    handleGetTemplate,
    handleGetAssignTemplate,
    handleCreateUser,
    handleDeleteLogs,
    handleCreateTemplate,
    handleDeleteUser,
    handleDeleteTemplate,
    handleDeleteAssignTemplate,
    handleGetAccounts,
    handleCreateOrder,
    handlePaymentVerify,
    handleGetLedger,
    handleAddTransaction,
    handleCaptureVm
}