var express = require("express");
var router = express.Router();
var session = require("express-session");
const sqlQueries = require("./queries");
var moment = require("moment");
const crypto = require("crypto");
const { get } = require("https");
const path = require("path");
const multer = require("multer");
const axios = require("axios");
const haversine = require("haversine");
const GOOGLE_MAPS_API_KEY = "AIzaSyAX910F1A0xwVkySANHj6gV4T_isAJuTuw";

const {
REPORTS_FOLDER,
REPORTS_WEB_URL
} = require("./file_variables");

var URLS = [];

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const destination = REPORTS_FOLDER;
    const fileName = file.originalname;

    URLS.push({ name: fileName, file_url: REPORTS_WEB_URL + fileName });
    console.log("File name", URLS);

    cb(null, destination);
  },
  filename: (req, file, cb) => {
    let name_position = URLS.length - 1;
    let new_file_name = URLS[name_position].name;
    cb(null, new_file_name);
  },
});

const upload = multer({ storage: storage });

// Request time off
router.get("/timeoff", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let data_columns = [
        "employee_id",
        "CONCAT(first_name, ' ', last_name) AS fullname",
      ];

      let empWhereArgs = {
        1: 1,
      };

      let employees = await sqlQueries.fetchData(
        "employees",
        data_columns,
        empWhereArgs
      );

      res.render("layout/shared_templates/a_dashboard", {
        template: "../shifts/time_off",
        user_data: req.session.user,
        employees: employees,
      });
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

// Time off request to db
router.post("/timeoff/request", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let { reason, s_date, e_date, employee } = req.body;
      let req_id =
        "RQST" +
        moment().format("YYYYMMDD") +
        ((parseInt(crypto.randomBytes(2).toString("hex"), 16) % 9000) + 1000);
      let employee_id = req.session.user.employee_id;
      let request_time = moment().format("YYYY-MM-DD H:mm:ss");

      let insert_values = {
        request_id: req_id,
        emp_id: employee_id,
        reason: reason,
        from_date: s_date,
        to_date: e_date,
        emp_cover: employee,
        status: "Pending",
        created_at: request_time,
      };

      let request_status = await sqlQueries.tableInsert(
        "off_requests",
        insert_values
      );
      console.log(request_status);

      if (request_status) {
        req.flash("success", "&nbsp &nbsp  Request submitted successfully");
      } else {
        req.flash("error", "&nbsp &nbsp Request failed. Try again later");
      }

      res.redirect("/shifts/timeoff");
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

// Time off requests view
router.get("/timeoff/view", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let employee_id = req.session.user.employee_id;

      let whereArgs = {
        emp_id: employee_id,
      };

      let off_requests = await sqlQueries.getAllOffRequests(whereArgs);

      res.render("layout/shared_templates/a_dashboard", {
        template: "../shifts/off_requests_view",
        request_data: off_requests,
        user_data: req.session.user,
        moment: moment,
      });
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

// All user shifts
router.get("/all", function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      res.render("layout/shared_templates/a_dashboard", {
        template: "../shifts/user_shifts",
        user_data: req.session.user,
        title: "My Shifts",
        info_text: "No available shifts at this time. Check in later.",
      });
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

// All open shifts
router.get("/open", function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      res.render("layout/shared_templates/a_dashboard", {
        template: "../shifts/user_shifts",
        user_data: req.session.user,
        title: "Open Shifts",
        info_text: "No open shifts at this time. Check in later.",
      });
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

//GET User Shifts
router.get("/user/:type", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let emp_id = req.session.user.employee_id;
      let shift_type = req.params.type;
      let whereArgs = {};

      if (shift_type === "open") {
        whereArgs = {
          status: "Open",
          request_status: "Approved",
        };
      } else {
        whereArgs = {
          emp_id: emp_id,
          request_status: "Approved",
        };
      }
      let user_shifts = await sqlQueries.getActiveShifts(whereArgs);
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify(user_shifts));
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

//GET user completed Shifts
router.get("/completed", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let emp_id = req.session.user.employee_id;
      let whereArgs = {
        emp_id: emp_id,
        status: "Completed",
      };
      let user_shifts = await sqlQueries.getShifts(whereArgs);

      res.render("layout/shared_templates/a_dashboard", {
        template: "../shifts/completed_shifts",
        user_data: req.session.user,
        moment: moment,
        shift_data: user_shifts,
      });
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

//GET user dropped Shifts
router.get("/dropped", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let emp_id = req.session.user.employee_id;
      let whereArgs = {
        emp_id: emp_id,
        status: "Declined",
      };
      let user_shifts = await sqlQueries.getShifts(whereArgs);

      res.render("layout/shared_templates/a_dashboard", {
        template: "../shifts/dropped_shifts",
        user_data: req.session.user,
        moment: moment,
        shift_data: user_shifts,
      });
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

// Get Shift report
router.get("/view/(:shift_id)", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let shift_id = req.params.shift_id;
      let shift_data = await sqlQueries.getShiftInfo(shift_id);
      let settings = {};

      let setting_cols = ["clockin_bfr", "clockin_aftr", "clockout_aftr"];

      const settingArgs = { 1: 1 };
      const settings_data = await sqlQueries.fetchData(
        "system_settings",
        setting_cols,
        settingArgs
      );

      if (settings_data.length) {
        settings = {
          clockin_bfr: settings_data[0].clockin_bfr,
          clockin_aftr: settings_data[0].clockin_aftr,
          clockout_aftr: settings_data[0].clockout_aftr,
        };
      } else {
        settings = {
          clockin_bfr: "",
          clockin_aftr: "",
          clockout_aftr: "",
        };
      }

      let data_columns = [
        "shift_id",
        "emp_id",
        "emp_name",
        "notes",
        "report_files",
        "created_at",
      ];

      let whereArgs = {
        shift_id: shift_id,
      };

      let getProgress = await sqlQueries.fetchData(
        "progress_reports",
        data_columns,
        whereArgs
      );

      let getIncidents = await sqlQueries.fetchData(
        "incident_reports",
        data_columns,
        whereArgs
      );

      let timeline_data = [];
      let incident_data = [];

      if (typeof getProgress[0].report_files === "string") {
        timeline_data = getProgress;
        timeline_data.forEach(item => {
        if (item.report_files) {
            item.report_files = JSON.parse(item.report_files); 
          }
        });
        
      } else {
        timeline_data = getProgress;
      }
      
      
      if (typeof getIncidents[0].report_files === "string") {
        incident_data = getIncidents;
        incident_data.forEach(item => {
        if (item.report_files) {
            item.report_files = JSON.parse(item.report_files); 
          }
        });
        
      } else {
        incident_data = getIncidents;
      }

      res.render("layout/shared_templates/a_dashboard", {
        template: "../shifts/view_report",
        user_data: req.session.user,
        moment: moment,
        shift_data: shift_data,
        timeline_data: timeline_data,
        incident_data: incident_data,
        settings: settings,
      });
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

//Request shift
router.post("/request", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let shift_id = req.body.shift_id;
      let employee_id = req.session.user.employee_id;
      let date_modified = moment().format("YYYY-MM-DD H:mm:ss");

      let whereArgs = {
        shift_id: shift_id,
      };

      let update_data = {
        emp_id: employee_id,
        assigned_at: date_modified,
        status: "Pending",
        request_status: "Pending",
      };

      let shift_status = await sqlQueries.updateTable(
        "shifts",
        whereArgs,
        update_data
      );

      res.json({
        success: shift_status,
      });
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

//Shift clock-in
router.post("/clockin", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let { shift_id, latitude, longitude } = req.body;
      let employee_id = req.session.user.employee_id;
      let clockin_time = moment().format("YYYY-MM-DD H:mm:ss");

      if (!latitude || !longitude) {
        return res.json({
          error: "location",
          message: "Invalid location data",
        });
      }

      const currentLocation = { latitude, longitude };
      console.log(currentLocation);

      let getLocation = await sqlQueries.getShiftInfo(shift_id);
      let allowedLocation = getLocation[0].location;
      console.log(allowedLocation);
      if (typeof allowedLocation === "string") {
        allowedLocation = JSON.parse(allowedLocation);
      }

      if (!allowedLocation || allowedLocation === "null") {
        return res.json({
          error: "location",
          message: "Institution location not set. Contact system admin",
        });
      } else {
        const distance = haversine(currentLocation, allowedLocation, {
          unit: "meter",
        });

        const maxAllowedDistance = 500;

        if (distance >= maxAllowedDistance) {
          return res.json({
            error: "location",
            message:
              "Clock-in location out of range. Ensure you are at the assigned institution",
          });
        } else {
          let data_columns = ["shift_id"];
          let shiftArgs = {
            emp_id: employee_id,
            status: "Ongoing",
          };

          let active_shift = await sqlQueries.fetchData(
            "shifts",
            data_columns,
            shiftArgs
          );

          if (active_shift.length) {
            res.json({
              error: "Active Shift",
              time: clockin_time,
            });
          } else {
            let whereArgs = {
              shift_id: shift_id,
            };

            let update_data = {
              clock_in: clockin_time,
              status: "Ongoing",
            };

            let shift_status = await sqlQueries.updateTable(
              "shifts",
              whereArgs,
              update_data
            );

            res.json({
              success: shift_status,
              time: clockin_time,
            });
          }
        }
      }
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

//Shift clock-out
router.post("/clockout", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let { shift_id, shift_comments, latitude, longitude } = req.body;
      let employee_id = req.session.user.employee_id;
      console.log(req.body)

      if (!latitude || !longitude) {
        return res.json({
          error: "location",
          message: "Invalid location data",
        });
      }

      const currentLocation = { latitude, longitude };
      console.log(currentLocation);

      let getLocation = await sqlQueries.getShiftInfo(shift_id);
      let allowedLocation = getLocation[0].location;
      console.log(allowedLocation);
      if (typeof allowedLocation === "string") {
        allowedLocation = JSON.parse(allowedLocation);
      }

      if (!allowedLocation || allowedLocation === "null") {
        return res.json({
          error: "location",
          message: "Institution location not set. Contact system admin",
        });
      } else {
        const distance = haversine(currentLocation, allowedLocation, {
          unit: "meter",
        });

        const maxAllowedDistance = 500;

        if (distance >= maxAllowedDistance) {
          return res.json({
            error: "location",
            message:
              "Clock-out location out of range. Ensure you are at the assigned institution",
          });
        } else {
          let active_vehicles = await getPendingVehicles(employee_id);

          if (active_vehicles.length) {
            res.json({
              error: true,
              vehicle: true,
            });
          } else {
            let clockout_time = moment().format("YYYY-MM-DD H:mm:ss");

            let whereArgs = {
              shift_id: shift_id,
            };

            let update_data = {
              clock_out: clockout_time,
              shift_comments: shift_comments,
              status: "Completed",
            };

            let shift_status = await sqlQueries.updateTable(
              "shifts",
              whereArgs,
              update_data
            );

            let newShift = await createShift(
              shift_id,
              moment(clockout_time).format("YYYY-MM-DD"),
              req
            );

            res.json({
              success: shift_status,
              vehicle: false,
              time: clockout_time,
            });
          }
        }
      }
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

//Decline Shift
router.post("/decline", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let shift_id = req.body.shift_id;

      let whereArgs = {
        shift_id: shift_id,
      };

      let update_data = {
        status: "Declined",
      };

      let shift_status = await sqlQueries.updateTable(
        "shifts",
        whereArgs,
        update_data
      );

      res.json({ success: shift_status });
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

// View worked hours in month
router.get("/month/hours", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      const emp_id = req.session.user.employee_id;
      const startDate = moment().startOf("month").format("YYYY-MM-DD");
      const fromDateTime = moment()
        .startOf("month")
        .format("YYYY-MM-DD H:mm:ss");
      const toDateTime = moment().format("YYYY-MM-DD H:mm:ss");
      const currentDate = moment().format("YYYY-MM-DD");

      let invoice_dates = {
        from_date: startDate,
        to_date: currentDate,
      };

      let whereArgs = { "sp.emp_id": emp_id };
      let dates = [fromDateTime, toDateTime];

      const invoice_data = await sqlQueries.getInvoiceData(dates, whereArgs);

      res.render("layout/shared_templates/a_dashboard", {
        template: "../shifts/worked_hours",
        user_data: req.session.user,
        invoice_data: invoice_data,
        invoice_dates: invoice_dates,
      });
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

// View worked hours in date range
router.post("/worked/hours", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      const emp_id = req.session.user.employee_id;
      const { s_date, e_date } = req.body;

      const fromDateTime = moment(s_date + " 00:00:00").format(
        "YYYY-MM-DD H:mm:ss"
      );
      const toDateTime = moment(e_date + " 23:59:59").format(
        "YYYY-MM-DD H:mm:ss"
      );

      let invoice_dates = {
        from_date: s_date,
        to_date: e_date,
      };

      let whereArgs = { "sp.emp_id": emp_id };
      let dates = [fromDateTime, toDateTime];

      const invoice_data = await sqlQueries.getInvoiceData(dates, whereArgs);

      res.render("layout/shared_templates/a_dashboard", {
        template: "../shifts/worked_hours",
        user_data: req.session.user,
        invoice_data: invoice_data,
        invoice_dates: invoice_dates,
      });
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

// Select invoice date range
router.get("/invoice/date", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      const emp_id = req.session.user.employee_id;

      let whereArgs = {
        emp_id: emp_id,
      };

      const invoice_date = await sqlQueries.getLastInvoiceDate(
        "invoices",
        whereArgs
      );

      if (invoice_date.invoice_date == "") {
        req.flash("error", " &nbsp; You have not worked any shifts.");
      }

      res.render("layout/shared_templates/a_dashboard", {
        template: "../shifts/invoice_date_range",
        user_data: req.session.user,
        invoice_date: invoice_date.invoice_date,
      });
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

//Display billing summary
router.post("/billing/summary", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      const emp_id = req.session.user.employee_id;
      const { s_date, e_date } = req.body;

      const fromDateTime = moment(s_date + " 00:00:00").format(
        "YYYY-MM-DD H:mm:ss"
      );
      const toDateTime = moment(e_date + " 23:59:59").format(
        "YYYY-MM-DD H:mm:ss"
      );

      let min_pay = false;
      let pay_time = false;
      let pay_settings = false;
      let pay_interval = "";
      let min_payment = "";
      let pay_data = {};

      let invoice_dates = {
        from_date: s_date,
        to_date: e_date,
      };

      let setting_cols = ["payment_time", "min_payment"];

      const settingArgs = { 1: 1 };
      const settings_data = await sqlQueries.fetchData(
        "system_settings",
        setting_cols,
        settingArgs
      );

      let whereArgs = { "sp.emp_id": emp_id };
      let dates = [fromDateTime, toDateTime];

      const invoice_data = await sqlQueries.getInvoiceData(dates, whereArgs);
      console.log(invoice_data);

      if (settings_data.length) {
        pay_interval = settings_data[0].payment_time;
        min_payment = settings_data[0].min_payment;
        let currentDate = moment();
        let pay_date = moment(s_date).clone().add(pay_interval, "weeks");

        pay_time = currentDate.isAfter(pay_date);
        pay_settings = true;
        min_pay = invoice_data[0].employee_pay >= parseFloat(min_payment);
      }

      pay_data = {
        pay_settings: pay_settings,
        payment_time: pay_time,
        min_pay: min_pay,
        pay_interval: pay_interval,
        min_payment: min_payment,
      };

      res.render("layout/shared_templates/a_dashboard", {
        template: "../shifts/work_summary",
        user_data: req.session.user,
        invoice_data: invoice_data,
        invoice_dates: invoice_dates,
        pay_data: pay_data,
      });
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

// Send invoice
router.post("/send/invoice", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let { pay_interval, from_date, to_date, inv_amount, inv_hours } =
        req.body;
      let invoice_no =
        "INV-" +
        moment().format("YYYYMMDD") +
        ((parseInt(crypto.randomBytes(2).toString("hex"), 16) % 9000) + 1000);

      const emp_id = req.session.user.employee_id;
      const date_created = moment().format("YYYY-MM-DD H:mm:ss");
      let tax_payable = 0;
      let net_pay = inv_amount;

      let emp_cols = ["tax_type", "tax_deducted"];
      const whereArgs = { employee_id: emp_id };
      const tax_data = await sqlQueries.fetchData(
        "employees",
        emp_cols,
        whereArgs
      );

      if (tax_data[0].tax_deducted === "Yes") {
        let filing_type = tax_data[0].tax_type;
        let taxes = await sqlQueries.calculateTax(
          inv_amount,
          filing_type,
          pay_interval
        );
        tax_payable = taxes.taxAmount;
        net_pay = inv_amount - taxes.taxAmount;
      }

      let insert_values = {
        emp_id: emp_id,
        invoice_no: invoice_no,
        from_date: from_date,
        to_date: to_date,
        inv_amount: inv_amount,
        tax_payable: tax_payable,
        net_pay: net_pay,
        inv_hours: inv_hours,
        date_created: date_created,
        inv_status: "Pending",
        date_modified: date_created,
      };

      let request_status = await sqlQueries.tableInsert(
        "invoices",
        insert_values
      );
      console.log("Status", request_status);
      res.redirect("/shifts/invoice/view/" + invoice_no);
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

//Display invoice
router.get("/invoice/view/(:invoice_no)", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      const invoice_no = req.params.invoice_no;
      const emp_id = req.session.user.employee_id;

      const profile_cols = [
        "company_name",
        "company_phone",
        "company_email",
        "company_address",
        "company_logo",
      ];

      const invoice_cols = [
        "emp_id",
        "invoice_no",
        "from_date",
        "to_date",
        "inv_amount",
        "tax_payable",
        "net_pay",
        "inv_hours",
        "date_created",
        "inv_status",
      ];

      const whereArgs = { company_id: "CPN0001" };
      const company_address = await sqlQueries.fetchData(
        "company_profile",
        profile_cols,
        whereArgs
      );

      const invoiceArgs = { invoice_no: invoice_no };
      const invoice_data = await sqlQueries.fetchData(
        "invoices",
        invoice_cols,
        invoiceArgs
      );

      res.render("layout/shared_templates/a_dashboard", {
        template: "../shifts/invoice",
        user_data: req.session.user,
        moment: moment,
        company_address: company_address,
        invoice_data: invoice_data,
      });
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

//view sent invoices
router.get("/invoices/sent", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      const emp_id = req.session.user.employee_id;

      const invoice_cols = [
        "emp_id",
        "invoice_no",
        "from_date",
        "to_date",
        "inv_amount",
        "tax_payable",
        "net_pay",
        "inv_hours",
        "date_created",
        "inv_status",
        "approval_comments",
        "date_modified",
      ];

      const invoiceArgs = { emp_id: emp_id };
      const invoice_data = await sqlQueries.fetchData(
        "invoices",
        invoice_cols,
        invoiceArgs
      );

      console.log(invoice_data);

      res.render("layout/shared_templates/a_dashboard", {
        template: "../shifts/invoice_list",
        user_data: req.session.user,
        moment: moment,
        invoice_data: invoice_data,
      });
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

/////////////////////////////////////////////////////// PROGRESS /////////////////////////////////

// Shift progress form
router.get("/progress/form", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let employee_id = req.session.user.employee_id;
      let data_columns = ["shift_id"];
      let whereArgs = {
        emp_id: employee_id,
        status: "Ongoing",
      };

      let active_shift = await sqlQueries.fetchData(
        "shifts",
        data_columns,
        whereArgs
      );

      res.render("layout/shared_templates/a_dashboard", {
        template: "../shifts/add_progress",
        user_data: req.session.user,
        active_shift: active_shift,
        moment: moment,
      });
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

// Save progress

router.post(
  "/progress",
  upload.array("shift_files", 5),
  async function (req, res, next) {
    if ("user" in req.session) {
      if (req.session.user.loggedin) {
        let { _shift, notes } = req.body;
        let employee_id = req.session.user.employee_id;
        let emp_name = req.session.user.fullname;
        let report_time = moment().format("YYYY-MM-DD H:mm:ss");
        let file_json = JSON.stringify(URLS);

        let insert_values = {
          shift_id: _shift,
          emp_id: employee_id,
          emp_name: emp_name,
          notes: notes,
          report_files: file_json,
          created_at: report_time,
        };

        let request_status = await sqlQueries.tableInsert(
          "progress_reports",
          insert_values
        );

        if (request_status) {
          req.flash(
            "success",
            "&nbsp &nbsp  Progress report submitted successfully"
          );
        } else {
          req.flash(
            "error",
            "&nbsp &nbsp Progress report failed. Try again later"
          );
        }
        URLS = [];
        res.redirect("/shifts/progress/form");
      } else {
        res.redirect("/login");
      }
    } else {
      res.redirect("/login");
    }
  }
);

// get report shifts
router.get("/report/id", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let emp_id = req.session.user.employee_id;
      let whereArgs = {
        emp_id: emp_id,
        status: "Completed",
      };
      let user_shifts = await sqlQueries.getShifts(whereArgs);

      res.render("layout/shared_templates/a_dashboard", {
        template: "../shifts/progress_shift_select",
        user_data: req.session.user,
        moment: moment,
        shifts: user_shifts,
      });
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

// Select shift to display info
router.post("/select", async function (req, res, next) {
  let { _shifts } = req.body;
  res.redirect("/shifts/view/" + _shifts);
});

/////////////////////////////////////////////////////// INCIDENTS /////////////////////////////////

// Shift incident form
router.get("/incident/form", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let employee_id = req.session.user.employee_id;
      let data_columns = ["shift_id"];
      let whereArgs = {
        emp_id: employee_id,
        status: "Ongoing",
      };

      let active_shift = await sqlQueries.fetchData(
        "shifts",
        data_columns,
        whereArgs
      );

      res.render("layout/shared_templates/a_dashboard", {
        template: "../shifts/add_incident",
        user_data: req.session.user,
        active_shift: active_shift,
        moment: moment,
      });
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

// Save Incident
router.post(
  "/incidents",
  upload.array("shift_files", 5),
  async function (req, res, next) {
    if ("user" in req.session) {
      if (req.session.user.loggedin) {
        let { _shift, notes } = req.body;
        let employee_id = req.session.user.employee_id;
        let emp_name = req.session.user.fullname;
        let report_time = moment().format("YYYY-MM-DD H:mm:ss");
        let file_json = JSON.stringify(URLS);

        let insert_values = {
          shift_id: _shift,
          emp_id: employee_id,
          emp_name: emp_name,
          notes: notes,
          report_files: file_json,
          created_at: report_time,
        };

        let request_status = await sqlQueries.tableInsert(
          "incident_reports",
          insert_values
        );

        if (request_status) {
          req.flash(
            "success",
            "&nbsp &nbsp  Incident report submitted successfully"
          );
        } else {
          req.flash(
            "error",
            "&nbsp &nbsp Incident report failed. Try again later"
          );
        }
        URLS = [];
        res.redirect("/shifts/incident/form");
      } else {
        res.redirect("/login");
      }
    } else {
      res.redirect("/login");
    }
  }
);

/////////////////////////////////////////////////////// VEHICLE USE /////////////////////////////////

// Shift incident form
router.get("/vehicle/form", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let employee_id = req.session.user.employee_id;
      let active_vehicles = await getPendingVehicles(employee_id);

      if (active_vehicles.length) {
        req.flash(
          "error",
          "&nbsp &nbsp You have vehicles pending return. Return to continue"
        );

        res.redirect("/shifts/vehicle/return");
      }

      let data_columns = ["shift_id"];
      let whereArgs = {
        emp_id: employee_id,
        status: "Ongoing",
      };

      let active_shift = await sqlQueries.fetchData(
        "shifts",
        data_columns,
        whereArgs
      );

      if (active_shift.length) {
        let shiftArgs = {
          shift_id: active_shift[0].shift_id,
        };

        let shift_data = await sqlQueries.getShifts(shiftArgs);

        res.render("layout/shared_templates/a_dashboard", {
          template: "../shifts/shift_vehicle",
          user_data: req.session.user,
          active_shift: shift_data,
          moment: moment,
        });
      } else {
        res.render("layout/shared_templates/a_dashboard", {
          template: "../shifts/shift_vehicle",
          user_data: req.session.user,
          active_shift: [],
          moment: moment,
        });
      }
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

// Save vehicle details
router.post("/vehicle", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      const { _shift, v_reg, v_odo, comments, d_name } = req.body;
      let employee_id = req.session.user.employee_id;
      let emp_name = req.session.user.fullname;
      let start_time = moment().format("YYYY-MM-DD H:mm:ss");

      let insert_values = {
        shift_id: _shift,
        emp_id: employee_id,
        emp_name: emp_name,
        vehicle_reg: v_reg,
        start_mileage: v_odo,
        start_comments: comments,
        start_time: start_time,
        driver_name: d_name,
        date_used: start_time,
      };

      let request_status = await sqlQueries.tableInsert(
        "shift_vehicles",
        insert_values
      );

      if (request_status) {
        req.flash(
          "success",
          "&nbsp &nbsp  Vehicle details entered successfully"
        );
      } else {
        req.flash("error", "&nbsp &nbsp Vehicle entry failed. Try again later");
      }

      res.redirect("/shifts/vehicles/view");
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

//Vehicle return form
router.get("/vehicle/return", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let employee_id = req.session.user.employee_id;

      let active_vehicles = await getPendingVehicles(employee_id);
      if (active_vehicles.length) {
        let shiftArgs = {
          shift_id: active_vehicles[0].shift_id,
        };

        let shift_data = await sqlQueries.getShifts(shiftArgs);

        res.render("layout/shared_templates/a_dashboard", {
          template: "../shifts/vehicle_return",
          user_data: req.session.user,
          active_shift: shift_data,
          active_vehicles: active_vehicles,
          moment: moment,
        });
      } else {
        res.render("layout/shared_templates/a_dashboard", {
          template: "../shifts/vehicle_return",
          user_data: req.session.user,
          active_shift: [],
          active_vehicles: [],
          moment: moment,
        });
      }
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

// Vehicle return details to db
router.post("/vehicle/returned", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      const { _shift, v_reg, v_odo, comments } = req.body;
      let end_time = moment().format("YYYY-MM-DD H:mm:ss");

      let whereArgs = {
        shift_id: _shift,
        vehicle_reg: v_reg,
      };

      let update_data = {
        end_mileage: v_odo,
        end_comments: comments,
        end_time: end_time,
        assignment_status: "Returned",
      };

      let request_status = await sqlQueries.updateTable(
        "shift_vehicles",
        whereArgs,
        update_data
      );

      if (request_status) {
        req.flash("success", "&nbsp &nbsp  Vehicle returned successfully");
      } else {
        req.flash(
          "error",
          "&nbsp &nbsp Vehicle return failed. Try again later"
        );
      }

      res.redirect("/shifts/vehicle/return");
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

// View vehicle assignments
router.get("/vehicles/view", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let emp_id = req.session.user.employee_id;
      let whereArgs = { emp_id: emp_id };
      let shift_vehicles = await sqlQueries.getShiftVehicles(whereArgs);
      console.log(shift_vehicles);

      res.render("layout/shared_templates/a_dashboard", {
        template: "../shifts/vehicle_list",
        user_data: req.session.user,
        moment: moment,
        shift_vehicles: shift_vehicles,
      });
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

// Details shift vehicle view
router.get("/vehicles/view/(:shiftId)", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let shift_id = req.params.shiftId;
      let whereArgs = { shift_id: shift_id };
      let shift_vehicles = await sqlQueries.getShiftVehicles(whereArgs);
      console.log(shift_vehicles[0].vehicles);

      res.render("layout/shared_templates/a_dashboard", {
        template: "../shifts/view_vehicles",
        user_data: req.session.user,
        moment: moment,
        shift_vehicles: shift_vehicles,
      });
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

/////////////////////////////////////////////////////// GLOBAL FUNCTIONS /////////////////////////////////

//Get pending vehicles
async function getPendingVehicles(empId) {
  let data_columns = ["shift_id", "vehicle_reg"];
  let whereArgs = {
    emp_id: empId,
    assignment_status: "Pending Return",
  };

  let active_vehicles = await sqlQueries.fetchData(
    "shift_vehicles",
    data_columns,
    whereArgs
  );

  return active_vehicles;
}

//Create new shift if for repeat shifts
async function createShift(shiftId, clockOutDate, req) {
  let shiftData = await sqlQueries.getShiftInfo(shiftId);
  let dayName = moment(clockOutDate).format("dddd");
  let dayOfWeek = await getDayofWeekFromName(dayName);
  let nextDate = "";
  if (shiftData[0].frequency === "Weekly") {
    nextDate = await getDateFromDayofWeek(dayOfWeek, clockOutDate);
  } else if (shiftData[0].frequency === "Monthly") {
    nextDate = await getNextMonthDate(clockOutDate);
  }

  if (nextDate != "") {
    let shift_status = "Pending";
    let assigned_at = moment().format("YYYY-MM-DD H:mm:ss");
    let assigned_by = req.session.user.employee_id;
    let shift_id =
      "SHIFT" +
      moment().format("YYYYMMDDHmmss") +
      ((parseInt(crypto.randomBytes(2).toString("hex"), 16) % 9000) + 1000);

    let notification_data = {
      emp_id: shiftData[0].emp_id,
      item_type: "shift",
      message: "You have been assigned a new shift. Check your shifts",
      sender: "System",
      sender_email: "System",
      read_status: "Not Read",
      date_sent: assigned_at,
      date_modified: assigned_at,
    };

    let add_notification = await sqlQueries.tableInsert(
      "notifications",
      notification_data
    );

    let insert_values = {
      shift_id: shift_id,
      request_id: shiftData[0].request_id,
      inst_id: shiftData[0].inst_id,
      supervisor_id: shiftData[0].supervisor_id,
      emp_id: shiftData[0].emp_id,
      task_name: shiftData[0].task_name,
      task_description: shiftData[0].task_description,
      start_time:
        nextDate + " " + moment(shiftData[0].start_time).format("H:mm:ss"),
      end_time:
        nextDate + " " + moment(shiftData[0].end_time).format("H:mm:ss"),
      frequency: shiftData[0].frequency,
      rates: shiftData[0].rates,
      status: shift_status,
      assigned_at: assigned_at,
      assigned_by: assigned_by,
    };

    let request_status = await sqlQueries.tableInsert("shifts", insert_values);
  }
}

//Get date from day of week
async function getDateFromDayofWeek(dayOfWeek, referenceDate) {
  const currentDayOfWeek = moment(referenceDate).day();
  const daysUntilNext = (dayOfWeek + 7 - currentDayOfWeek) % 7 || 7;
  const nextDay = moment(referenceDate).clone().add(daysUntilNext, "days");

  return nextDay.format("YYYY-MM-DD");
}

//Get day of week from name
async function getDayofWeekFromName(dayOfWeek) {
  let day = 0;
  if (dayOfWeek === "Sunday") {
    day = 0;
  } else if (dayOfWeek === "Monday") {
    day = 1;
  } else if (dayOfWeek === "Tuesday") {
    day = 2;
  } else if (dayOfWeek === "Wednesday") {
    day = 3;
  } else if (dayOfWeek === "Thursday") {
    day = 4;
  } else if (dayOfWeek === "Friday") {
    day = 5;
  } else if (dayOfWeek === "Saturday") {
    day = 6;
  }
  return day;
}

//Get day name from date
async function getDayNamefromDate(date) {
  const dayName = moment(date).format("dddd");
  return day;
}

// Process days and add them in object
async function processDays(request_data) {
  let day_dates = [];
  let required_by = moment(request_data[0].required_by);
  let referenceDate = moment();

  if (required_by.isAfter(referenceDate)) {
    referenceDate = required_by;
  }

  // Use map to create an array of promises
  const promises = request_data[0].task_days.map(async function (day) {
    let day_number = await getDayofWeekFromName(day);
    let next_date = await getDateFromDayofWeek(day_number, referenceDate);
    day_dates.push({ name: day, date: next_date });
  });

  // Wait for all promises to complete
  await Promise.all(promises);
  return day_dates;
}

//Get next month date
async function getNextMonthDate(date) {
  let nextMonth = moment(date).add(1, "month");

  return nextMonth.format("YYYY-MM-DD");
}

module.exports = router;
