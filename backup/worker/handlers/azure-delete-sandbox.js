const { logger } = require('../plugins/logger');
const { DeleteSandbox } = require('./../functions/sandbox/delete');

const handler = async (job) => {
    const { sandbox } = job.data;

    if (!sandbox) {
        logger.error("Sandbox name is not provided in the job data.");
        return;
    }

    try {
        logger.info(`Attempting to delete sandbox: ${sandbox}`);
        await DeleteSandbox(sandbox);
        logger.info(`Sandbox ${sandbox} deleted successfully`);
    } catch (error) {
        logger.error(`Error deleting sandbox ${sandbox}: ${error.message}`, { stack: error.stack });
    }
};

module.exports = handler;
