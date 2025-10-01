const https = require("https");
const connection = require("../lib/db_conn");
const sqlQueries = require("./queries");
const { Expo } = require('expo-server-sdk');
const expo = new Expo()


// Get push token
async function getUserToken(whereArgs, title, body, type) {
  const push_token = await sqlQueries.getPushToken(whereArgs);

  if (push_token) {
    sendNotification(push_token, title, body, type);
  } else {
    console.log("No token found");
  }
}

// Send notification
function sendNotification(pushToken, title, body, type) {
  console.log("Sending notification");
  const token = pushToken; // Device token

  expo.sendPushNotificationsAsync([
    {
        to: token,
        sound: 'default',
        title: title,
        body: body,
        data: {type: type}
    }
  ]);

  console.log("Notification sent");

}

module.exports = { getUserToken };
