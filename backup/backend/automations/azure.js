const Training = require('./../models/training');
const VM = require('./../models/vm');
const { logger } = require('./../plugins/logger');
const queues = require('./../controllers/newQueues')

async function scheduleChecker() {
    try {
        // Get current UTC date and time
        const now = new Date();

        // Convert to IST (UTC+5:30)
        const nowIST = new Date(now.getTime() + (5.5 * 60 * 60 * 1000));

        // Get the end of today in IST
        const todayEndIST = new Date(nowIST.getFullYear(), nowIST.getMonth(), nowIST.getDate(), 23, 59, 59, 999);

        // Extract the current IST time in HH:MM format
        const currentTimeIST = nowIST.toTimeString().substring(0, 5); 

        logger.info(`Checking for schedules at IST time: ${currentTimeIST}`);

        // Aggregate the training schedules that are pending and match the time and date criteria
        const trainingNameData = await Training.aggregate([
            { $unwind: '$schedules' },
            {
                $match: {
                    'schedules.status': 'pending',
                    'schedules.date': { $lte: todayEndIST }, // Ensure this is stored in IST
                    'schedules.time': { $lte: currentTimeIST }
                }
            },
            {
                $project: {
                    _id: 0,
                    name: 1,
                    'schedules.action': 1,
                    'schedules._id': 1
                }
            }
        ]);

        if (trainingNameData.length === 0) {
            return;
        }

        // Iterate over each matching training schedule
        for (const training of trainingNameData) {
            // Find associated VMs by training name
            const vmData = await VM.find({ trainingName: training.name }, "name resourceGroup -_id").lean();

            for (const vm of vmData) {
                const jobData = {
                    name: vm.name,
                    resourceGroup: vm.resourceGroup
                };

                if (training.schedules.action === "stop") {
                    queues['azure-stop-vm'].add(jobData);
                    logger.info(`Added stop job for VM: ${vm.name}`);
                } else if (training.schedules.action === "start") {
                    queues['azure-start-vm'].add(jobData);
                    logger.info(`Added start job for VM: ${vm.name}`);
                }

                // Update the schedule status to 'completed'
                await Training.updateOne(
                    { name: training.name, 'schedules._id': training.schedules._id },
                    { $set: { 'schedules.$.status': 'completed' } }
                );
            }
        }
    } catch (error) {
        logger.error('Error in running schedule', error);
    }
}


async function quotaChecker(){
    const data = await VM.find({isRunning: true}, "name resourceGroup logs quota duration").lean()
    for(const vm of data){
        const currentTime = new Date ();
        const logIndex = vm.logs.findIndex(log => !log.stop);
        if (logIndex === -1) {
            logger.info(`No ongoing log found for VM: ${vm.name}`);
            continue;
        }
        const logStartTime = new Date(vm.logs[logIndex].start); // Ensure it's a Date object
        const totalUsage = vm.duration + (currentTime - logStartTime) / 60000; // Convert milliseconds to seconds or another unit as needed
        if(totalUsage >= vm.quota.total){
            const jobData = {
                name: vm.name,
                resourceGroup: vm.resourceGroup
            };
             queues['azure-stop-vm'].add(jobData)
        }
    }
}

module.exports = {scheduleChecker, quotaChecker};
