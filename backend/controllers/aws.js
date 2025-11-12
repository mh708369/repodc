const { logger } = require('./../plugins/logger');
const queues = require('./newQueues')
const awsUser = require('./../models/aws')

async function handleGetSandboxUser(req, res) {
    const { userType } = req.user;
    try {
        if (userType !== 'superadmin') {
            return res.status(403).send('Unauthorized access')
        }
        const users = await awsUser.find().lean();

        return res.status(200).send(users)
    } catch (error) {
        logger.error("Error in getting sandbox users", error)
        return res.status(500).send('Internal server error')
    }
}

async function handleCreateSandboxUser(req, res) {
    const { username, duration, personalEmail } = req.body
    const { userType } = req.user;

    try {
        if (userType !== 'superadmin') {
            return res.status(403).send('Unauthorized access')
        }
        if (!username || !duration || !personalEmail) {
            return res.status(400).send('Invalid request please share username and duration')
        }
        const data = {
            username,
            duration,
            personalEmail
        }
        await queues['aws-create-user'].add(data);
        return res.status(200).send('User created successfully')
    } catch (error) {
        logger.error('Error in creating aws sandbox user', error)
        return res.status(500).send('Internal server error')
    }


}

async function handleDeleteSandboxUser(req, res) {
    const { email } = req.body
    const { userType } = req.user;

    try {
        if (userType !== 'superadmin') {
            return res.status(403).send('Unauthorized access')
        }
        if (!email) {
            return res.status(400).send('Invalid request please share email')
        }
        const data = {
            email
        }
        await queues['aws-delete-user'].add(data);
        return res.status(200).send('User deleted successfully')
    } catch (error) {
        logger.error('Error in deleting sandbox user', error)
        return res.status(500).send('Internal server error')
    }
}

module.exports = {
    handleCreateSandboxUser,
    handleDeleteSandboxUser,
    handleGetSandboxUser
}