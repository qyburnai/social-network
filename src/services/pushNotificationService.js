const User = require('../models/User');
const Post = require('../models/Post');

const sendPushNotification = async (userId, notification) => {
  try {
    const user = await User.findById(userId);
    if (!user || !user.notifications.push) {
      return false;
    }

    console.log(`Sending push notification to user ${userId}:`, notification);

    return true;
  } catch (error) {
    console.error('Error sending push notification:', error);
    return false;
  }
};

const sendBulkNotifications = async (userIds, notification) => {
  try {
    const results = await Promise.all(
      userIds.map(userId => sendPushNotification(userId, notification))
    );

    const successCount = results.filter(r => r).length;
    console.log(`Sent ${successCount}/${userIds.length} notifications`);

    return { success: successCount, failed: userIds.length - successCount };
  } catch (error) {
    console.error('Error sending bulk notifications:', error);
    return { success: 0, failed: userIds.length };
  }
};

const notifyFollowers = async (userId, notification) => {
  try {
    const user = await User.findById(userId);
    if (!user) return false;

    const followerIds = user.followers.map(id => id.toString());
    return await sendBulkNotifications(followerIds, notification);
  } catch (error) {
    console.error('Error notifying followers:', error);
    return false;
  }
};

const notifyFriends = async (userId, notification) => {
  try {
    const user = await User.findById(userId);
    if (!user) return false;

    const friendIds = user.friends.map(id => id.toString());
    return await sendBulkNotifications(friendIds, notification);
  } catch (error) {
    console.error('Error notifying friends:', error);
    return false;
  }
};

const scheduleNotification = (userId, notification, delay) => {
  setTimeout(() => {
    sendPushNotification(userId, notification);
  }, delay);

  console.log(`Notification scheduled for user ${userId} in ${delay}ms`);
};

module.exports = {
  sendPushNotification,
  sendBulkNotifications,
  notifyFollowers,
  notifyFriends,
  scheduleNotification
};
