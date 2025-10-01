const express = require("express");
var session = require("express-session");
const router = express.Router();
const connection = require("../lib/db_conn");
const sendMail = require("./sendMails");
const sqlQueries = require("./queries");
var randtoken = require("rand-token");
const crypto = require("crypto");
const moment = require("moment");

// Authenticate user
router.post("/auth", async function (req, res) {
  const { email, pass, remember } = req.body;
  var password = require("crypto").createHash("md5").update(pass).digest("hex");

  sqlQueries
    .userAuth(req, email, password, remember)
    .then((result) => {
      console.log(result);
      console.log("Message: " + result.msg);
      if (result.error) {
        req.flash("error", result.msg);
        res.redirect("/login");
      } else {
        res.redirect("/home");
      }
    })
    .catch((error) => {
      console.error(error);
      req.flash("error", error);
      res.redirect("/login");
    });
});

//send reset password link in email
router.post("/passwordReset", async function (req, res, next) {
  var email = req.body.email;
  var type = "";
  var msg = "";

  const user_found = await sqlQueries.checkUser(email);
  if (user_found) {
    var token = randtoken.generate(20);
    var data = {
      token: token,
      token_time: moment().format("YYYY-MM-DD H:mm:ss"),
    };

    const update_token = await sqlQueries.updateUser(email, data);
    if (update_token > 0) {
      const sent = sendMail.passwordResetMail(email, token);
      if (sent != "0") {
        type = "success";
        msg = "The reset password link has been sent to your email address";
      } else {
        console.log("error : Reset email not sent, try again.");
        type = "error";
        msg = "&nbsp &nbsp Error: Reset email not sent, try again.";
      }
    }
  } else {
    type = "error";
    msg = "&nbsp &nbsp Error: Email not found";
  }

  req.flash(type, msg);
  res.redirect("/pass_reset");
});

// update password to database
router.post("/recover_account", async function (req, res, next) {
  var token = req.body.tkn;
  var password = req.body.password;
  var re_password = req.body.re_password;

  let errors = false;

  if (password != re_password) {
    errors = true;
    // set flash message
    console.log("Passwords do not match 1");
    req.flash("error", "Passwords do not match");
    res.redirect("/pass_update?tkn=" + token);
  }

  // if no error
  if (!errors) {
    var hashed_pass = require("crypto")
      .createHash("md5")
      .update(password)
      .digest("hex");
    var form_data = {
      pass: hashed_pass,
    };

    const token_status = await sqlQueries.checkToken(token);
    const user_email = token_status.email;

    if (token_status.valid) {
      const update_token = await sqlQueries.updateUser(user_email, form_data);
      if (update_token > 0) {
        type = "success";
        msg = "Your password has been updated successfully";
        console.log("Your password has been updated successfully");
        req.flash(type, msg);
        res.redirect("/");
      } else {
        console.log("Passwords change failed. Try again.");
        req.flash("error", "Passwords change failed. Try again.");
        res.redirect("/pass_update?tkn=" + token);
      }
    } else {
      type = "error";
      msg = "The Password Reset Link Has Expired.Request A rest again.";
      req.flash(type, msg);
      res.redirect("/pass_reset");
    }
  }
});

// View user profile
router.get("/profile", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let user_data = req.session.user;

      res.render("layout/shared_templates/a_dashboard", {
        template: "../account/profile_view",
        user_data: user_data,
      });
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

// Change account password
router.post("/password", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let user_data = req.session.user;
      let { old_passwd, new_passwd, re_passwd } = req.body;
      let user_email = req.session.user.email;
      let user_id = req.session.user.user_id;
      let errors = false;

      let data_columns = ["user_id"];
      let whereArgs = {
        email: user_email,
        pass: require("crypto")
          .createHash("md5")
          .update(old_passwd)
          .digest("hex"),
      };

      let user_info = await sqlQueries.fetchData(
        "users",
        data_columns,
        whereArgs
      );

      if (user_info.length && user_info[0].user_id == user_id) {
        if (new_passwd != re_passwd) {
          errors = true;
          req.flash("error", "&nbsp &nbsp Passwords do not match. Try again.");

          res.render("layout/shared_templates/a_dashboard", {
            template: "../account/profile_view",
            user_data: user_data,
          });
        }

        // if no error
        if (!errors) {
          var hashed_pass = require("crypto")
            .createHash("md5")
            .update(new_passwd)
            .digest("hex");

          let whereArgs = {
            user_id: user_id,
          };

          let update_data = {
            pass: hashed_pass,
          };

          let request_status = await sqlQueries.updateTable(
            "users",
            whereArgs,
            update_data
          );

          if (request_status) {
            req.flash("success", "&nbsp &nbsp  Password changed successfully");
          } else {
            req.flash(
              "error",
              "&nbsp &nbsp Password change failed. Try again later"
            );
          }

          res.render("layout/shared_templates/a_dashboard", {
            template: "../account/profile_view",
            user_data: user_data,
          });
        }
      } else {
        errors = true;
        req.flash("error", "&nbsp &nbsp Wrong old password. Try again.");

        res.render("layout/shared_templates/a_dashboard", {
          template: "../account/profile_view",
          user_data: user_data,
        });
      }
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

//Update device token
router.post("/pushToken", async function (req, res, next) {
  let { userName, userPass, deviceId } = req.body;

  try {
    let data_columns = ["user_id"];
    let whereArgs = {
      email: userName,
      pass: require("crypto").createHash("md5").update(userPass).digest("hex"),
    };

    let user_info = await sqlQueries.fetchData(
      "users",
      data_columns,
      whereArgs
    );

    if (user_info.length) {
      let update_data = {
        push_token: deviceId,
        date_modified: moment().format("YYYY-MM-DD H:mm:ss")
      };

      let request_status = await sqlQueries.updateTable(
        "users",
        whereArgs,
        update_data
      );

      if (request_status) {
        res.json({
          success: true,
          message: "Device registered successfully",
        });
      } else {
        res.json({
          success: false,
          message: "Device registration failed. Try again",
        });
      }
    } else {
      res.json({
        success: false,
        message: "User not found",
      });
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
});

module.exports = router;
