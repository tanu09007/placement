const Activity = require("../models/Activity");

async function recordActivity(userId, activityType, description) {
  await Activity.create({ userId, activityType, description });
}

module.exports = recordActivity;
