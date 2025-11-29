// Route handler for office information (address and batch timings)

const express = require('express');
const router = express.Router();

// GET /api/info - Get office address and batch timings
router.get('/', (req, res) => {
  // Return static office information
  res.json({
    success: true,
    officeAddress: {
      street: '123 Education Street',
      city: 'Ahmedabad',
      state: 'Gujarat',
      pincode: '380001',
      fullAddress: '123 Education Street, Ahmedabad, Gujarat - 380001'
    },
    batchTimings: {
      morning: '9:00 AM - 12:00 PM',
      afternoon: '2:00 PM - 5:00 PM',
      evening: '6:00 PM - 9:00 PM',
      note: 'Batches available Monday to Saturday'
    }
  });
});

module.exports = router;

