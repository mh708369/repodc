const queues = require('./../controllers/newQueues');
const { logger } = require('./../plugins/logger');
const awsUser = require('./../models/aws');

const awsCleanup = async () => {
    try {
        logger.info("Running AWS user cleanup automation...");

        // Fetch all AWS users
        const users = await awsUser.find({});
        const now = new Date();

        for (const user of users) {
            const { email, endDate } = user;

            // Check if user's endDate has passed
            if (endDate && new Date(endDate) <= now) {
                await queues['aws-delete-user'].add({ email });
                logger.info(`Queued AWS user deletion: ${email}`);
            }
        }

        logger.info("AWS user cleanup process completed.");
    } catch (error) {
        logger.error(`Error in AWS cleanup: ${error.message}`);
    }
};

module.exports = { awsCleanup };
