const mongoose = require('mongoose');

const planSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    enum: ['Free', 'Silver', 'Gold', 'Platinum'],
  },
  days: {
    type: Number,
   
  },
  addsFree: {
    type: Boolean,
    
  },
  staff: {
    type: String, // "01" or "Unlimited"
    required: true,
  },
  accountAccess: {
    type: Boolean,
   
  },
  ownWebsite: {
    type: Boolean,
   
  },
  price: {
    type: Number,
    
  },
  discountedPrice: {
    type: Number,
   
  },
}, { timestamps: true });

module.exports = mongoose.model('Plan', planSchema);
