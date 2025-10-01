var express = require("express");
var router = express.Router();
var session = require("express-session");
const sqlQueries = require("./queries");
var moment = require("moment");
const crypto = require("crypto");
const { get } = require("https");

//////////////////////////////////////////////// USER NOTIFICATIONS /////////////////////////////////////////////////////////////////////////////////

//Get user notifications
router.get("/user/all", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let emp_id = req.session.user.employee_id;

      let notification_cols = [
        "id",
        "emp_id",
        "item_type",
        "message",
        "sender",
        "sender_email",
        "read_status",
        "date_sent",
        "date_modified",
      ];

      const whereArgs = { emp_id: emp_id };
      const notification_data = await sqlQueries.fetchData(
        "notifications",
        notification_cols,
        whereArgs
      );

      res.render("layout/shared_templates/a_dashboard", {
        template: "../messages/notifications/view_notifications",
        user_data: req.session.user,
        notification_data: notification_data.reverse(),
        moment: moment,
      });
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

// Mark notification as read
router.get("/user/read/(:id)", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let notification_id = req.params.id;
      let read_status = "Read";
      let modified_at = moment().format("YYYY-MM-DD H:mm:ss");
      let redirect_link = "";
      let whereArgs = { id: notification_id };

      let update_data = {
        read_status: read_status,
        date_modified: modified_at,
      };

      let request_status = sqlQueries.updateTable(
        "notifications",
        whereArgs,
        update_data
      );

      let notification_type = await sqlQueries.fetchData(
        "notifications",
        ["item_type"],
        { id: notification_id }
      );

      let item_type = notification_type[0].item_type;

      if (item_type === "shift") {
        redirect_link = "/shifts/all";
      } else if (item_type === "off_request") {
        redirect_link = "/shifts/timeoff/view";
      }

      res.redirect(redirect_link);
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

// Count notifictions
router.get("/count", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let emp_id = req.session.user.employee_id;
      let notifications = await sqlQueries.entryCount("notifications", ["id"], {
        emp_id: emp_id,
        read_status: "Not Read",
      });

      res.json({ notification_count: notifications[0].total_entries });
      
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

//////////////////////////////////////////////// ADMIN NOTIFICATIONS /////////////////////////////////////////////////////////////////////////////////

module.exports = router;
