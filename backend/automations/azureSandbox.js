const queues = require('./../controllers/newQueues');
const { logger } = require('./../plugins/logger');
const SandboxUser = require('./../models/sandboxuser');

const azureSandbox = async () => {
    try {
        logger.info("Running Azure sandbox cleanup automation...");
        // Fetch all sandbox users
        const users = await SandboxUser.find({});
        const now = new Date();

        for (const user of users) {
            const { email, sandbox, endDate } = user;

            // Check each sandbox if its deleteTime has passed
            for (const sb of sandbox) {
                if (sb.deleteTime && new Date(sb.deleteTime) <= now) {
                    await queues['azure-delete-sandbox'].add({ resourceGroupName: sb.resourceGroupName });
                    logger.info(`Queued sandbox deletion: ${sb.resourceGroupName} for user ${email}`);
                }
            }

            // If user's endDate has passed, delete all sandboxes & queue user deletion
            if (endDate && new Date(endDate) <= now) {
                for (const sb of sandbox) {
                    await queues['azure-delete-sandbox'].add({ resourceGroupName: sb.resourceGroupName });
                    logger.info(`Queued sandbox deletion due to user expiry: ${sb.resourceGroupName} for user ${email}`);
                }

                await queues['azure-delete-user'].add({ email });
                logger.info(`Queued user deletion: ${email}`);
            }
        }

        logger.info("Azure sandbox cleanup process completed.");
    } catch (error) {
        logger.error(`Error in azureSandbox cleanup: ${error.message}`);
    }
};

module.exports = { azureSandbox };
