var express = require("express");
var router = express.Router();
var moment = require("moment");
var session = require("express-session");
const sqlQueries = require("./queries");
const { get } = require("./shifts");

// GET Home page
router.get("/", function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      res.redirect("/home");
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

//GET dashboard
router.get("/home", async function (req, res, next) {
  if (req.session.user.dashboard === "institution") {
    res.redirect("/admin/idashboard");
  } else if (req.session.user.dashboard === "admin") {
    res.redirect("/admin/dashboard");
  } else {
    const emp_id = req.session.user.employee_id;

    const fromDateTime = moment().startOf("month").format("YYYY-MM-DD H:mm:ss");
    const toDateTime = moment().format("YYYY-MM-DD H:mm:ss");

    // Get work summary data
    let whereArgs = { "sp.emp_id": emp_id };
    let dates = [fromDateTime, toDateTime];

    const invoice_data = await sqlQueries.getInvoiceData(dates, whereArgs);

    //Get ongoing shift data
    let shiftArgs = {
      emp_id: emp_id,
      status: "Ongoing",
    };

    const ongoing_shift = await sqlQueries.getShifts(shiftArgs);
    console.log(ongoing_shift);

    // Get next shift data
    let nextShiftArgs = {
      emp_id: emp_id,
    };

    const next_shift = await sqlQueries.getNextShift(nextShiftArgs);
    console.log(next_shift);

    res.render("layout/shared_templates/a_dashboard", {
      template: "../shifts/user_home",
      user_data: req.session.user,
      invoice_data: invoice_data,
      ongoing_shift: ongoing_shift,
      next_shift: next_shift,
      moment: moment,
    });
  }
});

//Get user active shift
router.post("/activeShifts", async function (req, res, next) {
  let user_email = req.body.email;
  console.log(req.body);

  try {
    let getEmpEmail = await sqlQueries.fetchData("employees", ["employee_id"], {
      email: user_email,
    });

    let emp_id = getEmpEmail[0].employee_id;

    // Get next shift data
    let nextShiftArgs = {
      emp_id: emp_id,
    };

    const next_shift = await sqlQueries.getNextShift(nextShiftArgs);
    console.log(next_shift);

    // Send the fetched data as JSON
    res.json({
      success: true,
      data: next_shift,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Internal Server Error",
      error: error.message,
    });
  }
});

//GET Login page
router.get("/login", function (req, res, next) {
  res.render("layout/account/a_login");
});

//GET Reset Password page
router.get("/pass_reset", function (req, res, next) {
  res.render("layout/account/a_passrecover");
});

//GET Update Password page
router.get("/pass_update", function (req, res, next) {
  let token = req.query.tkn;
  console.log(token);
  res.render("layout/account/a_passupdate", {
    token: token,
  });
});

/// Logout user
router.get("/logout", function (request, response) {
  request.session.loggedin = false;
  request.session.destroy();
  response.redirect("/");
});

// Get System IDs
router.get("/system_ids", async function (req, res, next) {
  try {
    let data_columns = ["system_id", "system_link", "status"];

    let whereArgs = {
      1: 1,
    };

    // Fetch data using your SQL query function
    let system_ids = await sqlQueries.fetchData(
      "system_identity",
      data_columns,
      whereArgs
    );

    // Send the fetched data as JSON
    res.json({
      success: true,
      data: system_ids,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Internal Server Error",
      error: error.message,
    });
  }
});

module.exports = router;
