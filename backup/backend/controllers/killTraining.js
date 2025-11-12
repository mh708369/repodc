const VM = require('./../models/vm');
const {logger} = require('./../plugins/logger');
const queues = require('./newQueues')
const Training = require('./../models/training');

async function handleKillTraining(req, res) {
    const { trainingName } = req.query; // Ensure that this matches how the frontend is sending the data.
    
    try {
        // Fetch VMs associated with the training name
        const data = await VM.find({ trainingName }, "name resourceGroup guacamole -_id");

        // Add each VM to the kill queue
        data.forEach(vm => queues['azure-delete-vm'].add(vm));

        // Update the training status to "deleted"
        await Training.findOneAndUpdate({ name: trainingName }, { 
            status: "deleted", 
            schedules: {}, 
            ports: [],  
        });

        // Respond with success message
        res.status(200).json({ message: "Kill Request Submitted" });
        return; // Ensure no further code executes after this
    } catch (error) {
        // Log the error with more details
        logger.error(`Error submitting VM delete for training: ${trainingName}`, error);

        // Respond with an error message
        res.status(500).json({ message: "Internal Error" });
        return; // Ensure no further code executes after this
    }
}

module.exports = { handleKillTraining };
