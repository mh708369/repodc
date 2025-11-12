// functions/vmManagers.js
require('dotenv').config();
const { ClientSecretCredential } = require('@azure/identity');
const { ComputeManagementClient } = require('@azure/arm-compute');

const subscriptionId = process.env.SUBSCRIPTION_ID;
const clientId = process.env.CLIENT_ID;
const clientSecret = process.env.CLIENT_SECRET;
const tenantId = process.env.TENANT_ID;

const credentials = new ClientSecretCredential(tenantId, clientId, clientSecret);
const computeClient = new ComputeManagementClient(credentials, subscriptionId);

// start an Azure VM (throws if not found)
async function startAzureVM(resourceGroup, vmName) {
  try {
    await computeClient.virtualMachines.beginStartAndWait(resourceGroup, vmName);
    return true;
  } catch (e) {
    if (e.statusCode === 404) {
      const err = new Error('NOT_FOUND');
      err.code = 404;
      throw err;
    }
    throw e;
  }
}

// deallocate (classic Stop)
async function stopAzureVM(resourceGroup, vmName) {
  await computeClient.virtualMachines.beginDeallocateAndWait(resourceGroup, vmName);
  return true;
}

module.exports = { startAzureVM, stopAzureVM };
