const { logger } = require('./../plugins/logger');
const queues = require('./newQueues')
const SandboxUser = require('./../models/sandboxuser')


async function handleGetSandbox(req, res) {
    const { email, userType } = req.user;
    try {
        if (userType !== 'sandboxuser') {
            return res.status(403).send('Unauthorized access')
        }
        if (!email) {
            return res.status(400).send('Invalid request please share email')
        }
        const user = await SandboxUser.findOne({ email }).lean();
        if (!user) {
            return res.status(404).send('User not found')
        }
        return res.status(200).send(user)
    } catch (error) {
        logger.error("Error in getting sandbox", error)
        return res.status(500).send('Internal server error')
    }
}

async function handleGetSandboxUser(req, res) {
    const { userType } = req.user;
    try {
        if (userType !== 'superadmin') {
            return res.status(403).send('Unauthorized access')
        }
        const users = await SandboxUser.find().lean();

        return res.status(200).send(users)
    } catch (error) {
        logger.error("Error in getting sandbox users", error)
        return res.status(500).send('Internal server error')
    }
}

async function handleCreateSandboxUser(req, res) {
    const { username, duration, personalEmail } = req.body
    try {
        if (!username || !duration) {
            return res.status(400).send('Invalid request please share username and duration')
        }
        const data = {
            username,
            duration,
            personalEmail
        }
        await queues['azure-create-user'].add(data);
        return res.status(200).send('User created successfully')
    } catch (error) {
        logger.error('Error in creating sandbox user', error)
        return res.status(500).send('Internal server error')
    }


}

async function handleDeleteSandboxUser(req, res) {
    const { email } = req.body
    try {
        if (!email) {
            return res.status(400).send('Invalid request please share email')
        }
        const data = {
            email
        }
        await queues['azure-delete-user'].add(data);
        return res.status(200).send('User deleted successfully')
    } catch (error) {
        logger.error('Error in deleting sandbox user', error)
        return res.status(500).send('Internal server error')
    }
}

async function handleCreateSandbox(req, res) {
    const { resourceGroupName, resourceGroupLocation } = req.body;
    const { email, userType } = req.user;

    try {
        // ✅ Check if user is allowed to create sandboxes
        if (userType !== 'sandboxuser') {
            return res.status(403).json({ error: 'Unauthorized access' });
        }

        // ✅ Validate input fields
        if (!resourceGroupName || !resourceGroupLocation) {
            return res.status(400).json({ error: 'Invalid request. Please provide resourceGroupName and resourceGroupLocation' });
        }

        // ✅ Find user in the database
        const user = await SandboxUser.findOne({ email });
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        // ✅ Check for available credits
        const totalCredits = user.credits?.total || 0;
        const consumedCredits = user.credits?.consumed || 0;
        const availableCredits = totalCredits - consumedCredits;

        if (availableCredits <= 0) {
            return res.status(403).json({ error: 'User does not have enough credits to create a sandbox' });
        }

        // ✅ Prepare the sandbox creation request
        const data = {
            resourceGroupName: resourceGroupName.trim(),
            resourceGroupLocation: resourceGroupLocation.trim(),
            userId: user.userId
        };

        // ✅ Add job to Azure create sandbox queue
        await queues['azure-create-sandbox'].add(data);

        logger.info(`Sandbox creation request submitted for user: ${email}`, { data });
        return res.status(200).json({ message: 'Sandbox creation request submitted successfully' });

    } catch (error) {
        logger.error('❌ Error in creating sandbox', { error: error.message });
        return res.status(500).json({ error: 'Internal server error' });
    }
}


async function handleDeleteSandbox(req, res) {
    const { resourceGroupName } = req.body;
    try {

        // ✅ Validate input fields
        if (!resourceGroupName) {
            return res.status(400).json({ error: 'Invalid request. Please provide resourceGroupName' });
        }

        // ✅ Add the deletion job to Azure delete sandbox queue
        await queues['azure-delete-sandbox'].add({ resourceGroupName });

        logger.info(`✅ Sandbox deletion request added to queue for user: ${resourceGroupName}`);

        return res.status(200).json({ message: 'Sandbox deletion request submitted successfully' });

    } catch (error) {
        logger.error('❌ Error in deleting sandbox', { error: error.message });
        return res.status(500).json({ error: 'Internal server error' });
    }
}


module.exports = { handleCreateSandboxUser, handleCreateSandbox, handleDeleteSandbox, handleGetSandbox, handleDeleteSandboxUser, handleGetSandboxUser };
