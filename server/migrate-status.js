const mongoose = require('mongoose');
require('dotenv').config();

// Connect to MongoDB
mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/legalmanagement')
  .then(() => console.log('MongoDB connected for migration'))
  .catch(err => console.error('MongoDB connection error:', err));

const Case = require('./models/Case');

async function migrateStatuses() {
  try {
    console.log('Starting status migration...');
    
    // Update all 'Active' cases to 'Open'
    const activeResult = await Case.updateMany(
      { status: 'Active' },
      { $set: { status: 'Open' } }
    );
    
    console.log(`✅ Updated ${activeResult.modifiedCount} cases from 'Active' to 'Open'`);
    
    // Find any cases with invalid status
    const invalidCases = await Case.find({
      status: { $nin: ['Open', 'In Progress', 'Pending Review', 'Closed'] }
    });
    
    if (invalidCases.length > 0) {
      console.log(`⚠️ Found ${invalidCases.length} cases with invalid status:`);
      invalidCases.forEach(c => {
        console.log(`  - Case ${c.caseNumber}: status = "${c.status}"`);
      });
      
      // Set them to 'Open' as a safe default
      const fixResult = await Case.updateMany(
        { status: { $nin: ['Open', 'In Progress', 'Pending Review', 'Closed'] } },
        { $set: { status: 'Open' } }
      );
      
      console.log(`✅ Fixed ${fixResult.modifiedCount} cases with invalid status`);
    } else {
      console.log('✅ No cases with invalid status found');
    }
    
    // Summary
    const statusCounts = await Case.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);
    
    console.log('\n📊 Current status distribution:');
    statusCounts.forEach(stat => {
      console.log(`  ${stat._id}: ${stat.count}`);
    });
    
    console.log('\n✨ Migration completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  }
}

migrateStatuses();
