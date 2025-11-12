const mongoose = require('mongoose');

const organizationSchema = new mongoose.Schema({  
  organization:{
    type: String,
    required: true,
  },
    templates:{
      type: [],
    }
    
  },
{timestamps: true})

const Organization = mongoose.model('organizations', organizationSchema)

module.exports = Organization