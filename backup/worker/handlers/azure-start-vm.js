const {logger} = require('./../plugins/logger')
const VM = require('./../models/vm')
const {startAzureVM} = require('./../functions/vmManagers')

const handler = async (job) => {
   try {
    const data = await VM.findOne({name: job.data.name}, "isRunning isAlive -_id")
    if(!data)
      return logger.error(`${job,data.name} not found`)
    if(data.isRunning)
      return logger.error(`${job.data.name} is already running, avoiding start operation`)
    if(!data.isAlive)
      return logger.error(`${job.data.name} has exceeded quota and cannot start`)
    
    await startAzureVM(job.data.resourceGroup, job.data.name)
    await VM.updateOne({name: job.data.name}, {
      $set: {isRunning: true},
      $push: {logs: {start: new Date()}}
    })
    logger.info(`${job.data.name} is successfully started`)
   } catch (error) {
    logger.error('Error in vmStartOperator:', error);
    throw error; // Let the job handler catch and deal with this
   }
  };
  
  module.exports = handler;
  
  