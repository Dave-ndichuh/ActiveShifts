const express = require("express");
var session = require("express-session");
const pool = require("../lib/db_conn");
const moment = require("moment");

//------------------------------------------------------- AUTHENTICATION, USER DATA, SESSION DATA--------------------------------------------------------------//

//Authenticate User
async function userAuth(req, username, password, remember) {
  const connection = await pool.getConnection();
  try {
    let user_data = {};
    let user_cols = ["user_type"];

    let whereArgs = {
      email: username,
      pass: password,
      user_status: "Active",
    };

    let user_info = await fetchData("users", user_cols, whereArgs);

    if (user_info.length) {
      if (user_info[0].user_type === "RLINSTADM") {
        let admin_cols = [
          "inst_id",
          "user_id",
          "user_name",
          "user_phone",
          "user_email",
        ];
        let args = { user_email: username };

        const inst_user = await fetchData(
          "institution_admins",
          admin_cols,
          args
        );

        user_data = {
          loggedin: true,
          inst_id: inst_user[0].inst_id,
          user_id: inst_user[0].user_id,
          employee_id: inst_user[0].user_id,
          fullname: inst_user[0].user_name,
          email: inst_user[0].user_email,
          phone: inst_user[0].user_phone,
          role: "Institution Admin",
          role_permisions: [],
          dashboard: "institution",
        };
      } else {
        let auth_query = `
        SELECT 
        us.user_id,
        emp.employee_id, 
        us.email,
        emp.phone, 
        CONCAT(emp.first_name, ' ', emp.last_name) AS fullname,
         usr.role_name,
         usr.role_permissions,
         usr.dashboard 
        FROM users us 
        INNER JOIN employees emp ON us.user_id = emp.user_id 
        INNER JOIN user_roles usr ON us.user_type = usr.role_id
        WHERE us.email = ? `;

        const [rows, fields] = await connection.execute(auth_query, [username]);
        user_data = {
          loggedin: true,
          inst_id: "",
          user_id: rows[0].user_id,
          employee_id: rows[0].employee_id,
          fullname: rows[0].fullname,
          email: rows[0].email,
          phone: rows[0].phone,
          role: rows[0].role_name,
          role_permissions: rows[0].role_permissions,
          dashboard: rows[0].dashboard,
        };
      }

      connection.release();

      // Store user data in session
      req.session.user = user_data;
      console.log(req.session.user);
      // Set session expiration time based on rememberMe flag
      const expiresIn = remember ? 30 * 24 * 60 * 60 * 1000 : null;
      req.session.cookie.expires = expiresIn;
      req.session.cookie.maxAge = expiresIn;
      resaveSession(req);

      return { error: false, msg: "&nbsp &nbsp Login Successful" };
    } else {
      return {
        error: true,
        msg: "&nbsp &nbsp Error: Login failed: Wrong username or password",
      };
    }
  } catch (error) {
    connection.release();
    console.log("error", error);
    return { error: true, msg: "&nbsp &nbsp Error: Login failed. Try again." };
  }
}

//Check if user exists using email
async function checkUser(email) {
  const connection = await pool.getConnection();
  try {
    let user_query = `SELECT COUNT(user_id) AS users FROM users WHERE email = ?;`;

    const [rows, fields] = await connection.execute(user_query, [email]);

    connection.release();

    if (rows[0].users > 0) {
      return true;
    } else {
      console.log("error:  Error: User with email not found");
      return false;
    }
  } catch (error) {
    connection.release();
    console.log("error", error);
    return false;
  }
}

//Check if token exists
async function checkToken(token) {
  const connection = await pool.getConnection();
  try {
    let token_query = `SELECT email, token_time FROM users WHERE token = ? ;`;

    const [rows, fields] = await connection.execute(token_query, [token]);
    connection.release();

    const present_time = moment().format("YYYY-MM-DD H:mm:ss");
    const token_time = moment(rows[0].token_time).format("YYYY-MM-DD H:mm:ss");
    const expiry_time = moment(token_time)
      .clone()
      .add(15, "minutes")
      .format("YYYY-MM-DD H:mm:ss");

    if (expiry_time > present_time) {
      return { valid: true, email: rows[0].email };
    } else {
      return { valid: false, email: "" };
    }
  } catch (error) {
    connection.release();
    console.log("error", error);
    return { valid: false, email: "" };
  }
}

// Get User Push Token
async function getPushToken(whereArgs) {
  const connection = await pool.getConnection();
  try {
    const whereColumns = Object.keys(whereArgs)
      .map((key) => `${key} = ?`)
      .join(" AND ");
      console.log(whereArgs);
    let  token_query = `SELECT push_token FROM users WHERE ${whereColumns} ;`;
    

    const [token, fields] = await connection.execute(token_query, [
      ...Object.values(whereArgs),
    ]);

    connection.release();

    if (token.length > 0) {
      return token[0].push_token;
    } else {
      console.log("error:  Error: No token found");
      return "";
    }
  } catch (error) {
    connection.release();
    console.log("error", error);
    return "";
  }

}

//Update user data with email
async function updateUser(email, update_data) {
  const connection = await pool.getConnection();
  try {
    const columnsToUpdate = Object.keys(update_data)
      .map((key) => `${key} = ?`)
      .join(", ");
    let update_query = `UPDATE users SET ${columnsToUpdate} WHERE email = ? ;`;
    const values = [...Object.values(update_data), email];

    const [result] = await connection.execute(update_query, values);

    connection.release();

    if (result.affectedRows > 0) {
      return result.affectedRows;
    } else {
      console.log("error:  Error: failed to update user data");
      return 0;
    }
  } catch (error) {
    connection.release();
    console.log("error", error);
    return 0;
  }
}

// Get all active users
async function getUsers() {
  const connection = await pool.getConnection();
  try {
    let user_query = `
      SELECT 
        us.user_id,
        emp.employee_id,
        CONCAT(emp.first_name, ' ', emp.last_name) AS fullname,
        emp.phone,
        us.email,
        usr.role_name,
        us.user_status,
        us.created_at
      FROM users us
      INNER JOIN employees emp ON us.user_id = emp.user_id
      INNER JOIN user_roles usr ON us.user_type = usr.role_id
      ORDER BY us.created_at DESC`;

    const [rows, fields] = await connection.execute(user_query);

    connection.release();

    if (rows.length > 0) {
      return rows;
    } else {
      console.log("error:  Error: No users fetched");
      return [];
    }
  } catch (error) {
    connection.release();
    console.log("error", error);
    return [];
  }
}

// Get instituion admins
async function getInstitutionAdmins(whereArgs) {
  const connection = await pool.getConnection();
  try {
    const whereColumns = Object.keys(whereArgs)
      .map((key) => `${key} = ?`)
      .join(" AND ");

    let user_query = `
      SELECT 
        us.user_id,
        ia.inst_id,
        ist.name,
        ia.user_name,
        ia.user_phone,
        ia.user_email,
        us.user_status,
        us.created_at
      FROM users us
      INNER JOIN institution_admins ia ON us.user_id = ia.user_id
      INNER JOIN institutions ist ON ia.inst_id = ist.inst_id
      WHERE ${whereColumns}
      ORDER BY us.created_at DESC`;

    const [rows, fields] = await connection.execute(user_query, [
      ...Object.values(whereArgs),
    ]);

    connection.release();

    if (rows.length > 0) {
      return rows;
    } else {
      console.log("error:  Error: No users fetched");
      return [];
    }
  } catch (error) {
    connection.release();
    console.log("error", error);
    return [];
  }
}

// Get all employees
async function getEmployees() {
  const connection = await pool.getConnection();
  try {
    let employee_query = `
          SELECT
            emp.user_id,
            emp.employee_id,
            emp.id_no,
            CONCAT(emp.first_name, ' ', emp.last_name) AS fullname,
            emp.gender,
            emp.dob,
            emp.email,
            emp.phone,
            emp.phone_2,
            emp.street,
            emp.apartment,
            emp.city,
            emp.state,
            emp.zip_code,
            emp.emp_title,
            dpt.d_name,
            usr.role_name,
            emp.payment_type,
            emp.pay_amount,
            emp.tax_type,
            emp.tax_deducted,
            emp.job_type,
            emp.date_hired
          FROM employees emp
          INNER JOIN departments dpt ON emp.department = dpt.d_id
          INNER JOIN user_roles usr ON emp.role = usr.role_id
          ORDER BY emp.date_created DESC`;

    const [rows, fields] = await connection.execute(employee_query);

    connection.release();

    if (rows.length > 0) {
      return rows;
    } else {
      console.log("error:  Error: No users fetched");
      return [{}];
    }
  } catch (error) {
    connection.release();
    console.log("error", error);
    return [{}];
  }
}

// Get employee emergency contacts
async function getEmergencyContacts(whereArgs, hasArgs) {
  const connection = await pool.getConnection();
  try {
    let whereColumns = [];
    if (hasArgs) {
      whereColumns = Object.keys(whereArgs)
        .map((key) => `ec.${key} = ?`)
        .join(" AND ");
    } else {
      whereColumns = Object.keys(whereArgs)
        .map((key) => `${key} = ?`)
        .join(" AND ");
    }

    let contact_query = `
        SELECT 
          ec.user_id,
          emp.employee_id,
          CONCAT(emp.first_name, ' ', emp.last_name) AS employee_name,
          ec.fullname,
          ec.phone, 
          ec.phone_2, 
          ec.street, 
          ec.apartment, 
          ec.city, 
          ec.state, 
          ec.zip_code, 
          ec.relationship,
          ec.created_at
        FROM emergency_contacts AS ec
        INNER JOIN employees emp ON ec.user_id = emp.user_id
        WHERE ${whereColumns}
        ORDER BY ec.created_at DESC`;

    const [rows, fields] = await connection.execute(contact_query, [
      ...Object.values(whereArgs),
    ]);

    connection.release();

    if (rows.length > 0) {
      return rows;
    } else {
      console.log("error:  Error: No contacts fetched");
      return [{}];
    }
  } catch (error) {
    connection.release();
    console.log("error", error);
    return [{}];
  }
}

// Get employee time off requests
async function getAllOffRequests(whereArgs) {
  const connection = await pool.getConnection();
  try {
    const whereColumns = Object.keys(whereArgs)
      .map((key) => `${key} = ?`)
      .join(" AND ");

    let request_query = `
            SELECT 
              ofr.request_id,
              ofr.emp_id,
              ofr.reason,
              ofr.from_date,
              ofr.to_date,
              ofr.emp_cover,
              ofr.comments,
              ofr.status,
              ofr.created_at,
              ofr.modified_at,
              CONCAT(emp.first_name, " ", emp.last_name) AS emp_name,
              CONCAT(cov.first_name, " ", cov.last_name) AS employee_cover,
              CONCAT(empl.first_name, " ", empl.last_name) AS modified_by
            FROM off_requests ofr
            INNER JOIN employees emp ON ofr.emp_id = emp.employee_id
            LEFT JOIN employees cov ON ofr.emp_cover = cov.employee_id
            LEFT JOIN employees empl ON ofr.modified_by = empl.employee_id
            WHERE ${whereColumns}; `;

    const [rows, fields] = await connection.execute(request_query, [
      ...Object.values(whereArgs),
    ]);

    connection.release();

    if (rows.length > 0) {
      return rows;
    } else {
      console.log("error:  No requests found");
      return [];
    }
  } catch (error) {
    connection.release();
    console.log("error", error);
    return [];
  }
}

//get active employees
async function getActiveEmployees() {
  const connection = await pool.getConnection();
  try {
    let user_query = `
            SELECT 
              COUNT(emp.user_id) AS active_emps
            FROM users us
            INNER JOIN employees emp ON us.user_id = emp.user_id
            WHERE us.user_status = 'Active'; `;

    const [rows, fields] = await connection.execute(user_query);

    connection.release();

    if (rows.length > 0) {
      return rows;
    } else {
      return [];
    }
  } catch (error) {
    connection.release();
    console.log("error", error);
    return [];
  }
}


//------------------------------------------------------- SHIFTS DATA--------------------------------------------------------------//

// Admin Get all Shifts
async function getAllShifts(whereArgs) {
  const connection = await pool.getConnection();
  try {
    const whereColumns = Object.keys(whereArgs)
      .map((key) => `${key} = ?`)
      .join(" AND ");

    let shift_query = `
            SELECT 
              st.shift_id,
              st.request_id,
              st.emp_id,
              CONCAT(emp.first_name, " ", emp.last_name) AS emp_name,
              st.supervisor_id,
              CONCAT(sp.first_name, " ", sp.last_name) AS shift_sup,
              st.task_name,
              st.task_description,
              ist.name AS inst_name,
              DATE_FORMAT(st.start_time, '%Y-%m-%d %H:%i:%s') AS start_time,
              DATE_FORMAT(st.end_time, '%Y-%m-%d %H:%i:%s') AS end_time,
              st.rates,
              st.clock_in,
              st.clock_out,
              st.shift_comments,
              st.frequency,
              st.status,
              st.request_status,
              DATE_FORMAT(st.assigned_at, '%Y-%m-%d %H:%i:%s') AS assigned_at,
              CONCAT(empl.first_name, " ", empl.last_name) AS assign_name,
              st.clocked_in_by,
              st.clocked_out_by,
              st.clockin_comments,
              st.clockout_comments,
              st.approval_status
            FROM shifts st
            INNER JOIN institutions ist ON st.inst_id = ist.inst_id
            LEFT JOIN employees emp ON st.emp_id = emp.employee_id
            INNER JOIN employees empl ON st.assigned_by = empl.employee_id
            LEFT JOIN employees sp ON st.supervisor_id = sp.employee_id
            WHERE ${whereColumns}
            ORDER BY st.assigned_at DESC; `;

    const [rows, fields] = await connection.execute(shift_query, [
      ...Object.values(whereArgs),
    ]);

    connection.release();

    if (rows.length > 0) {
      return rows;
    } else {
      console.log("error:  No shifts found");
      return [];
    }
  } catch (error) {
    connection.release();
    console.log("error", error);
    return [];
  }
}

//Get user shifts
async function getActiveShifts(whereArgs) {
  const connection = await pool.getConnection();
  try {
    const whereColumns = Object.keys(whereArgs)
      .map((key) => `${key} = ?`)
      .join(" AND ");

    let shift_query = `
            SELECT 
                institutions.name AS title,
                DATE_FORMAT(shifts.start_time, '%Y-%m-%d %H:%i:%s') AS start,
                DATE_FORMAT(shifts.end_time, '%Y-%m-%d %H:%i:%s') AS end,
                CONCAT('/shifts/view/', shifts.shift_id) AS url,
                "#00a65a" AS backgroundColor,
                "#00a65a" AS borderColor
            FROM 
                shifts
            INNER JOIN 
                institutions ON shifts.inst_id = institutions.inst_id 
            WHERE ${whereColumns}; `;

    const [rows, fields] = await connection.execute(shift_query, [
      ...Object.values(whereArgs),
    ]);

    connection.release();

    if (rows.length > 0) {
      let user_shifts = JSON.stringify(rows);
      return user_shifts;
    } else {
      console.log("error:  No shifts found for user");
      return [];
    }
  } catch (error) {
    connection.release();
    console.log("error", error);
    return [];
  }
}

//Get specified shifts
async function getShifts(whereArgs) {
  const connection = await pool.getConnection();
  try {
    const whereColumns = Object.keys(whereArgs)
      .map((key) => `sf.${key} = ?`)
      .join(" AND ");

    let shift_query = `
            SELECT 
              sf.shift_id,
              sf.emp_id,
              ist.name,
              sf.task_name, 
              sf.task_description,
              sf.rates, 
              DATE_FORMAT(sf.start_time, '%Y-%m-%d %H:%i:%s') AS start_time,
              DATE_FORMAT(sf.end_time, '%Y-%m-%d %H:%i:%s') AS end_time,
              DATE_FORMAT(sf.clock_in, '%Y-%m-%d %H:%i:%s') AS clock_in,
              DATE_FORMAT(sf.clock_out, '%Y-%m-%d %H:%i:%s') AS clock_out,
              sf.shift_comments,
              sf.status,
              sf.assigned_at 
            FROM shifts sf
            INNER JOIN institutions ist 
            ON sf.inst_id = ist.inst_id
            WHERE ${whereColumns}
            ORDER BY sf.start_time DESC ; `;

    const [rows, fields] = await connection.execute(shift_query, [
      ...Object.values(whereArgs),
    ]);

    connection.release();

    if (rows.length > 0) {
      return rows;
    } else {
      console.log("error:  No shifts found for user");
      return {};
    }
  } catch (error) {
    connection.release();
    console.log("error", error);
    return {};
  }
}

// Get user next shift
async function getNextShift(whereArgs) {
  const connection = await pool.getConnection();
  const current_time = moment().subtract(30, 'minutes').format('YYYY-MM-DD HH:mm:ss');

  try {
    const whereColumns = Object.keys(whereArgs)
      .map((key) => `sf.${key} = ?`)
      .join(" AND ");

    let shift_query = `
           SELECT 
              sf.shift_id,
              sf.emp_id,
              ist.name, 
              sf.task_name,
              sf.task_description,
              sf.rates, 
              DATE_FORMAT(sf.start_time, '%Y-%m-%d %H:%i:%s') AS start_time,
              DATE_FORMAT(sf.end_time, '%Y-%m-%d %H:%i:%s') AS end_time,
              DATE_FORMAT(sf.clock_in, '%Y-%m-%d %H:%i:%s') AS clock_in,
              DATE_FORMAT(sf.clock_out, '%Y-%m-%d %H:%i:%s') AS clock_out,
              sf.shift_comments,
              sf.status,
              sf.assigned_at 
            FROM shifts sf
            INNER JOIN institutions ist 
            ON sf.inst_id = ist.inst_id
            WHERE ${whereColumns}
              AND sf.start_time >= '${current_time}'
              AND sf.status = 'Pending'
            ORDER BY sf.start_time ASC LIMIT 1 ;  `;

    const [rows, fields] = await connection.execute(shift_query, [
      ...Object.values(whereArgs),
    ]);

    connection.release();

    if (rows.length > 0) {
      return rows;
    } else {
      console.log("error:  No shifts found for user");
      return {};
    }
  } catch (error) {
    connection.release();
    console.log("error", error);
    return {};
  }
}

// Get shifts between dates
async function getShiftsBtnDates(whereArgs) {
  const connection = await pool.getConnection();
  try {
    let shift_query = `
        SELECT 
            s.rates,
            s.clock_in,
            s.clock_out,
            ROUND(TIMESTAMPDIFF(SECOND, s.clock_in, s.clock_out) / 3600, 2) AS hours_worked,
            s.rates * ROUND(TIMESTAMPDIFF(SECOND, s.clock_in, s.clock_out) / 3600, 2) AS total_earned,
            (SELECT COUNT(DISTINCT DATE(clock_in)) 
            FROM shifts
            WHERE 
                clock_in BETWEEN ? AND ?
                AND emp_id = ?
                AND status = 'Completed') AS days_worked
        FROM 
            shifts s
        WHERE 
            s.clock_in BETWEEN ? AND ?
            AND s.emp_id = ?
            AND s.status = 'Completed'; `;

    const [rows, fields] = await connection.execute(shift_query, whereArgs);

    connection.release();

    if (rows.length > 0) {
      return rows;
    } else {
      console.log("error:  No shifts worked between those dates.");
      return {};
    }
  } catch (error) {
    connection.release();
    console.log("error", error);
    return {};
  }
}

//Get existing shifts between intervals
async function checkShiftsAtInterval(startDate, endDate, empID) {
  const connection = await pool.getConnection();
  try {
    let shift_query = `
            SELECT 
              start_time, 
              end_time 
            FROM shifts 
            WHERE 
            emp_id = '${empID}'
            AND
              ((start_time BETWEEN '${startDate}' AND '${endDate}'
            OR
              end_time BETWEEN '${startDate}' AND '${endDate}')
            OR
              (start_time < '${startDate}' AND end_time > '${endDate}' )); `;

    console.log(shift_query);

    const [rows, fields] = await connection.execute(shift_query); 

    connection.release();

    if (rows.length > 0) {
      return rows;
    } else {
      console.log("info:  No shifts found");
      return {};
    }
  } catch (error) {
    connection.release();
    console.log("error", error);
    return {};
  }
}


//Get shift info
async function getShiftInfo(shiftId) {
  const connection = await pool.getConnection();
  try {
    let shift_query = `
            SELECT 
              sf.request_id,
              sf.shift_id,
              sf.emp_id,
              sf.supervisor_id,
              sf.inst_id,
              ist.name, 
              ist.address, 
              ist.email, 
              ist.phone, 
              ist.contact_person, 
              ist.contact_phone,
              ist.location,
              sf.task_name, 
              sf.task_description,
              sf.rates,
              sf.frequency, 
              DATE_FORMAT(sf.start_time, '%Y-%m-%d %H:%i:%s') AS start_time,
              DATE_FORMAT(sf.end_time, '%Y-%m-%d %H:%i:%s') AS end_time,
              DATE_FORMAT(sf.clock_in, '%Y-%m-%d %H:%i:%s') AS clock_in,
              DATE_FORMAT(sf.clock_out, '%Y-%m-%d %H:%i:%s') AS clock_out,
              sf.shift_comments,
              sf.status,
              sf.assigned_at,
              CONCAT(sp.first_name, " ", sp.last_name) AS shift_sup,
              sp.phone AS sup_phone,
              CONCAT(empl.first_name, " ", empl.last_name) AS assign_name,
              empl.phone AS assign_phone,
              sf.approval_status
            FROM shifts sf
            INNER JOIN institutions ist ON sf.inst_id = ist.inst_id
            INNER JOIN employees empl ON sf.assigned_by = empl.employee_id
            LEFT JOIN employees sp ON sf.supervisor_id = sp.employee_id
            WHERE sf.shift_id = ? ; `;

    const [rows, fields] = await connection.execute(shift_query, [shiftId]);

    connection.release();

    if (rows.length > 0) {
      return rows;
    } else {
      console.log("error:  No shifts found for user");
      return {};
    }
  } catch (error) {
    connection.release();
    console.log("error", error);
    return {};
  }
}

//Get vehicle assignment details
async function getShiftVehicles(whereArgs) {
  const connection = await pool.getConnection();
  const whereColumns = Object.keys(whereArgs)
    .map((key) => `s.${key} = ?`)
    .join(" AND ");

  try {
    let vehicle_query = `
              SELECT
              s.shift_id,
              ist.name,
              s.task_description,
              DATE_FORMAT(s.start_time, '%Y-%m-%d') AS shift_date,
              JSON_ARRAYAGG(
                  JSON_OBJECT(
                      'emp_id', sv.emp_id,
                      'emp_name', sv.emp_name,
                      'vehicle_reg', sv.vehicle_reg,
                      'start_mileage', sv.start_mileage,
                      'end_mileage', sv.end_mileage,
                      'start_comments', sv.start_comments,
                      'end_comments', sv.end_comments,
                      'start_time', sv.start_time,
                      'end_time', sv.end_time,
                      'assignment_status', sv.assignment_status,
                      'driver_name', sv.driver_name,
                      'date_used',  sv.date_used     
                  )) AS vehicles
          FROM
              shifts s
          RIGHT JOIN
              shift_vehicles sv ON s.shift_id = sv.shift_id
          INNER JOIN institutions ist ON s.inst_id = ist.inst_id
          WHERE ${whereColumns}
          GROUP BY s.shift_id 
          ORDER BY clock_in DESC ; `;

    const [rows, fields] = await connection.execute(vehicle_query, [
      ...Object.values(whereArgs),
    ]);

    connection.release();

    if (rows.length > 0) {
      return rows;
    } else {
      console.log("error:  No vehicle assignments found");
      return [{}];
    }
  } catch (error) {
    connection.release();
    console.log("error", error);
    return [{}];
  }
}

//------------------------------------------------------- PERSONNEL REQUESTS--------------------------------------------------------------//
//Get PERSONNEL Requests
async function getActivePersonnelRequests(whereArgs) {
  const connection = await pool.getConnection();
  try {
    const whereColumns = Object.keys(whereArgs)
      .map((key) => `${key} = ?`)
      .join(" AND ");

    let request_query = `
           SELECT 
              trq.request_id,
              trq.inst_id, 
              ist.name, 
              trq.task_name, 
              trq.task_desc, 
              trq.task_days, 
              trq.hours_per_day, 
              trq.shift_time, 
              trq.task_frequency, 
              trq.task_workers, 
              trq.hourly_rates, 
              trq.required_by, 
              trq.request_date, 
              trq.request_status, 
              trq.date_modified 
          FROM task_requests trq
          INNER JOIN institutions ist ON trq.inst_id = ist.inst_id 
          WHERE ${whereColumns}
          ORDER BY trq.request_date DESC;`;

    const [rows, fields] = await connection.execute(request_query, [
      ...Object.values(whereArgs),
    ]);

    connection.release();

    if (rows.length > 0) {
      return rows;
    } else {
      console.log("error:  No Personnel requests found");
      return [];
    }
  } catch (error) {
    connection.release();
    console.log("error", error);
    return [];
  }
}


//------------------------------------------------------- PAYMENTS DATA--------------------------------------------------------------//

//Calculate shift clocked in time and total earned
async function getShiftPay(whereArgs) {
  const connection = await pool.getConnection();
  const whereColumns = Object.keys(whereArgs)
    .map((key) => `s.${key} = ?`)
    .join(" AND ");

  try {
    let shift_query = `
        SELECT 
            s.request_id,
            s.inst_id,
            s.shift_id,
            s.emp_id,
            s.rates AS paid_rates,
            tr.hourly_rates AS request_rates,
            s.clock_in,
            s.clock_out,
            ROUND(TIMESTAMPDIFF(SECOND, s.clock_in, s.clock_out) / 3600, 2) AS hours_worked,
            s.rates * ROUND(TIMESTAMPDIFF(SECOND, s.clock_in, s.clock_out) / 3600, 2) AS emp_paid,
            tr.hourly_rates * ROUND(TIMESTAMPDIFF(SECOND, s.clock_in, s.clock_out) / 3600, 2) AS inst_paid,
            (tr.hourly_rates * ROUND(TIMESTAMPDIFF(SECOND, s.clock_in, s.clock_out) / 3600, 2)) - 
            (s.rates * ROUND(TIMESTAMPDIFF(SECOND, s.clock_in, s.clock_out) / 3600, 2)) AS total_earned
        FROM 
            shifts s
        INNER JOIN 
            task_requests tr ON s.request_id = tr.request_id
        WHERE ${whereColumns}; `;

    const [rows, fields] = await connection.execute(shift_query, [
      ...Object.values(whereArgs),
    ]);

    connection.release();

    if (rows.length > 0) {
      return rows;
    } else {
      console.log("error:  No shift found.");
      return [];
    }
  } catch (error) {
    connection.release();
    console.log("error", error);
    return [];
  }
}

// Get shift payments
async function getShiftPayments(whereArgs) {
  const connection = await pool.getConnection();
  const whereColumns = Object.keys(whereArgs)
    .map((key) => `${key} = ?`)
    .join(" AND ");

  try {
    let shift_query = `
        SELECT
            sp.pay_id,
            sp.request_id,
            sp.shift_id, 
            sp.emp_id,
            CONCAT(emp.first_name, ' ', emp.last_name) AS emp_name,
            inst.name AS inst_name,
            s.task_name,
            sp.paid_rates,
            sp.request_rates,
            sp.clock_in,
            sp.clock_out,
            sp.hours_worked,
            sp.emp_paid,
            sp.inst_paid,
            sp.total_earned,
            sp.date_approved,
            sp.approved_by
        FROM 
            shift_payments sp
        INNER JOIN 
            shifts s  ON s.shift_id = sp.shift_id
        INNER JOIN 
            employees emp ON s.emp_id = emp.employee_id

        INNER JOIN
            institutions inst ON s.inst_id = inst.inst_id
        WHERE ${whereColumns}
        ORDER BY sp.date_approved DESC; `;

    const [rows, fields] = await connection.execute(shift_query, [
      ...Object.values(whereArgs),
    ]);

    connection.release();

    if (rows.length > 0) {
      return rows;
    } else {
      console.log("error:  No shift found.");
      return [];
    }
  } catch (error) {
    connection.release();
    console.log("error", error);
    return [];
  }
}
//Get first shift date
async function getLastInvoiceDate(tableName, whereArgs) {
  const connection = await pool.getConnection();
  const whereColumns = Object.keys(whereArgs)
    .map((key) => `${key} = ?`)
    .join(" AND ");
  try {
    let invoice_date = "";

    let invoice_query = `
            SELECT 
              DATE_FORMAT(to_date, '%Y-%m-%d') AS to_date
            FROM ${tableName} 
            WHERE ${whereColumns}
            ORDER BY to_date DESC LIMIT 1; `;

    let shift_query = `
            SELECT 
              DATE_FORMAT(clock_in, '%Y-%m-%d') AS from_date
            FROM shift_payments
            WHERE ${whereColumns}
            ORDER BY clock_in ASC LIMIT 1 `;

    const [invoices, columns] = await connection.execute(invoice_query, [
      ...Object.values(whereArgs),
    ]);
    const [shifts, fields] = await connection.execute(shift_query, [
      ...Object.values(whereArgs),
    ]);

    connection.release();

    if (invoices.length > 0) {
      invoice_date = invoices[0].to_date;
    } else if (shifts.length > 0) {
      invoice_date = shifts[0].from_date;
    }

    return { invoice_date: invoice_date };
  } catch (error) {
    connection.release();
    console.log("error", error);
    return [];
  }
}

// Get invoice amounts between given dates
async function getInvoiceData(dates, whereArgs) {
  const connection = await pool.getConnection();
  const whereColumns = Object.keys(whereArgs)
  .map((key) => `${key} = ?`)
  .join(" AND ");

  try {
    var invoice_query = `
            SELECT
                sp.inst_id, 
                inst.name,
                COALESCE(SUM(sp.hours_worked), 0) AS total_hours,
                COALESCE(SUM(sp.emp_paid), 0) AS employee_pay,
                COALESCE(SUM(sp.inst_paid), 0) AS institution_pay,
                COALESCE(SUM(sp.total_earned), 0) AS total_earned,
                COUNT(pay_id) AS total_shifts,
                COUNT(DISTINCT DATE(sp.clock_in)) AS shift_days
            FROM shift_payments sp
            INNER JOIN institutions inst ON sp.inst_id = inst.inst_id
            WHERE sp.date_approved BETWEEN ? AND ?
            AND ${whereColumns}; `;

    const [invoice_data, fields]= await connection.execute(invoice_query,
      [ ...dates, ...Object.values(whereArgs),
    ]);

    connection.release();
    if (invoice_data.length > 0) {
      return invoice_data;
    } else {
      console.log("error:  No payments on shifts");
      return [];
    }
  } catch (error) {
    connection.release();
    console.log("error", error);
    return [];
  }
}

//get all sent invoices
async function getSentInvoices(whereArgs) {
  const connection = await pool.getConnection();
  const whereColumns = Object.keys(whereArgs)
  .map((key) => `${key} = ?`)
  .join(" AND ");

  try {
    var invoice_query = `
            SELECT 
                cp.inst_id,
                inst.name,
                cp.invoice_no,
                cp.from_date,
                cp.to_date,
                cp.inv_amount,
                cp.inv_hours,
                cp.date_created,
                cp.inv_status,
                cp.approval_comments,
                cp.date_modified
            FROM company_invoices cp
            INNER JOIN institutions inst ON cp.inst_id = inst.inst_id
            WHERE ${whereColumns}
            ORDER BY cp.date_created DESC
            `;

    const [invoice_data, fields]= await connection.execute(invoice_query, [
      ...Object.values(whereArgs),
    ]);

    connection.release();

    if (invoice_data.length) {
      return invoice_data;
    } else {
      console.log("error:  No invoices sent.");
      return [];
    }
  } catch (error) {
    connection.release();
    console.log("error", error);
    return [];
  }
}

// Get employee invoices
async function getEmployeeInvoices(whereArgs) {
  const connection = await pool.getConnection();
  const whereColumns = Object.keys(whereArgs)
  .map((key) => `${key} = ?`)
  .join(" AND ");

  try {
    var invoice_query = `
            SELECT 
               inv.emp_id,
               CONCAT(emp.first_name, ' ', emp.last_name) AS emp_name,
               inv.invoice_no,
               inv.from_date,
               inv.to_date,
               inv.inv_amount,
               inv.tax_payable,
               inv.net_pay,
               inv.inv_hours,
               inv.date_created,
               inv.inv_status,
               inv.approval_comments,
               inv.date_modified
            FROM invoices inv
            INNER JOIN employees emp ON inv.emp_id = emp.employee_id
            WHERE ${whereColumns}
            ORDER BY inv.date_created DESC
            `;

    const [invoice_data, fields]= await connection.execute(invoice_query, [
      ...Object.values(whereArgs),
    ]);

    connection.release();

    if (invoice_data.length) {
      return invoice_data;
    } else {
      console.log("error:  No invoices sent.");
      return [];
    }
  } catch (error) {
    connection.release();
    console.log("error", error);
    return [];
  }
}

//------------------------------------------------------- CHATS--------------------------------------------------------------//
//Get user shifts
async function getUserChats(whereArgs) {
  const connection = await pool.getConnection();
  try {
    var chat_query = `
            WITH CombinedChats AS (
          SELECT 
              c.sender AS user_id,
              c.sender,
              c.sender_name AS chat_name,
              c.receiver,
              c.chat_id,
              c.message,
              c.read_status,
              c.date_sent
          FROM chats c
          WHERE 
              c.receiver = ?
              AND c.receiver_status = 'NOT DELETED' 
              AND c.date_sent = (
                  SELECT MAX(date_sent)
                  FROM chats
                  WHERE 
                      sender = c.sender
                      AND receiver = ?
                      AND c.receiver_status = 'NOT DELETED' 
              )
      
          UNION
          
          SELECT 
              c.receiver AS user_id,
              c.sender,
              CONCAT(emp.first_name, ' ', emp.last_name) AS chat_name,
              c.receiver,
              c.chat_id,
              c.message,
              c.read_status,
              c.date_sent
          FROM chats c
          LEFT JOIN employees emp
          ON c.receiver = emp.employee_id
          WHERE 
              c.sender = ?
              AND c.sender_status = 'NOT DELETED'
              AND c.date_sent = (
                  SELECT MAX(date_sent)
                  FROM chats
                  WHERE 
                      sender = ?
                      AND receiver = c.receiver
                      AND c.sender_status = 'NOT DELETED'
              )
      )
      
      SELECT 
          user_id,
          sender,
          chat_name,
          receiver,
          chat_id,
          message,
          read_status,
          date_sent
      FROM (
          SELECT 
              user_id,
              sender,
              chat_name,
              receiver,
              chat_id,
              message,
              read_status,
              date_sent,
              ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY date_sent DESC) AS rn
          FROM CombinedChats
      ) AS ranked_chats
      WHERE rn = 1
      ORDER BY date_sent DESC;
      `;

    const [rows, fields] = await connection.execute(chat_query, whereArgs);

    connection.release();

    if (rows.length > 0) {
      let user_chats = rows;
      return user_chats;
    } else {
      console.log("error:  No chats found for user");
      return [];
    }
  } catch (error) {
    connection.release();
    console.log("error", error);
    return [];
  }
}

// Get system contacts
async function getActiveContacts(whereArgs) {
  const connection = await pool.getConnection();
  try {
    let request_query = `
           SELECT
              emp.employee_id AS user_id,
              CONCAT(emp.first_name, ' ', emp.last_name) AS full_name,
              ur.role_name AS role
            FROM employees emp
            INNER JOIN user_roles ur ON emp.role = ur.role_id
            INNER JOIN users us ON emp.user_id = us.user_id
            WHERE us.user_status = 'Active'
            AND employee_id != ?
            ORDER BY emp.date_created DESC`;

    const [rows, fields] = await connection.execute(request_query, whereArgs);

    connection.release();

    if (rows.length > 0) {
      return rows;
    } else {
      console.log("error:  No Personnel requests found");
      return [];
    }
  } catch (error) {
    connection.release();
    console.log("error", error);
    return [];
  }
}

// Search Contacts
async function searchActiveContacts(searchTerm, whereArgs) {
  const connection = await pool.getConnection();
  try {
    let request_query = `
           SELECT 
              emp.user_id, 
              CONCAT(emp.first_name, ' ', emp.last_name) AS full_name, 
              ur.role_name AS role
          FROM employees emp 
          INNER JOIN user_roles ur ON emp.role = ur.role_id 
          INNER JOIN users us ON emp.user_id = us.user_id 
          WHERE us.user_status = 'Active' 
            AND emp.employee_id != ?
            AND (
                  CONCAT(emp.first_name, ' ', IFNULL(emp.middle_name, ''), ' ', emp.last_name) LIKE '%${searchTerm}%'
              OR emp.employee_id LIKE '%${searchTerm}%'
              OR ur.role_name LIKE '%${searchTerm}%'
                )
          ORDER BY emp.date_created DESC;`;

    const [rows, fields] = await connection.execute(request_query, whereArgs);

    connection.release();

    if (rows.length > 0) {
      return rows;
    } else {
      console.log("error:  No Personnel requests found");
      return [];
    }
  } catch (error) {
    connection.release();
    console.log("error", error);
    return [];
  }
}

//Get Chat Messages
async function getChatMsgs(whereArgs) {
  const connection = await pool.getConnection();
  try {
    var chat_query = ` 
          SELECT * 
              FROM (
                  SELECT 
                      c.sender AS user_id,
                      c.sender_name AS chat_name,
                      c.chat_id,
                      c.chat_room,
                      c.message,
                      c.date_sent,
                    'Received' AS msg_type
                  FROM chats c
                  WHERE c.sender = ?
                    AND c.receiver = ?
                      AND c.receiver_status= 'NOT DELETED'
              
                  UNION
              
                  SELECT 
                      c.receiver AS user_id,
                      CONCAT(emp.first_name, ' ', emp.last_name) AS chat_name,
                      c.chat_id,
                      c.chat_room,
                      c.message,
                      c.date_sent,
                    'Sent' AS msg_type
                  FROM chats c
                  LEFT JOIN employees emp
                      ON c.receiver = emp.employee_id
                  WHERE c.receiver = ? 
                      AND c.sender= ?
                      AND c.sender_status = 'NOT DELETED'
              ) AS subquery
              ORDER BY date_sent DESC;  `;

    const [rows, fields] = await connection.execute(chat_query, whereArgs);

    connection.release();

    if (rows.length > 0) {
      let user_chats = rows;
      return user_chats;
    } else {
      console.log("error:  No chats found for user");
      return [];
    }
  } catch (error) {
    connection.release();
    console.log("error", error);
    return [];
  }
}

// Get Sent messages
async function getSentMsgs(whereArgs) {
  const connection = await pool.getConnection();
  try {
    let message_query = `
                  SELECT 
                      emp.user_id,
                      CONCAT(emp.first_name, ' ', emp.last_name) AS chat_name,
                      c.chat_id,
                      c.chat_room,
                      c.message,
                      c.date_sent,
                    'Sent' AS msg_type
                  FROM chats c
                  LEFT JOIN employees emp
                      ON c.receiver = emp.employee_id
                  WHERE chat_id= ?
                  `;

    const [rows, fields] = await connection.execute(message_query, whereArgs);

    connection.release();

    if (rows.length > 0) {
      let user_chats = rows;
      return user_chats;
    } else {
      console.log("error:  No chats found for user");
      return [];
    }
  } catch (error) {
    connection.release();
    console.log("error", error);
    return [];
  }
}

// Get received messages
async function getReceivedMsgs(whereArgs) {
  const connection = await pool.getConnection();
  try {
    let message_query = `
    SELECT 
        c.sender AS user_id,
        c.sender_name AS chat_name,
        c.chat_id,
        c.chat_room,
        c.message,
        c.date_sent,
      'Received' AS msg_type
    FROM chats c
    WHERE chat_id= ?
    `;

    const [rows, fields] = await connection.execute(message_query, whereArgs);

    connection.release();

    if (rows.length > 0) {
      let user_chats = rows;
      return user_chats;
    } else {
      console.log("error:  No chats found for user");
      return [];
    }
  } catch (error) {
    connection.release();
    console.log("error", error);
    return [];
  }
}

//------------------------------------------------------- UNIVERSAL TABLE MANIPULATION FUNCTIONS--------------------------------------------------------------//

//insert into any table
async function tableInsert(tableName, values) {
  const connection = await pool.getConnection();
  try {
    const columns = Object.keys(values).join(", ");
    const placeholders = Object.keys(values)
      .map(() => "?")
      .join(", ");

    const insertQuery = `INSERT INTO ${tableName} (${columns}) VALUES (${placeholders})`;
    const valueArray = Object.values(values);

    const [result] = await connection.execute(insertQuery, valueArray);

    connection.release();

    if (result.affectedRows > 0) {
      return result.affectedRows;
    } else {
      console.error("Error: failed to insert data");
      return 0;
    }
  } catch (error) {
    connection.release();
    console.error("Error:", error);
    return 0;
  }
}

//Fetch data from  any table
async function fetchData(tableName, dataColumns, whereArgs) {
  const connection = await pool.getConnection();
  try {
    const columnsToFetch = dataColumns.toString();

    const whereColumns = Object.keys(whereArgs)
      .map((key) => `${key} = ?`)
      .join(" AND ");

    let fetch_query = `SELECT ${columnsToFetch} FROM ${tableName} WHERE ${whereColumns} ;`;

    const [result] = await connection.execute(fetch_query, [
      ...Object.values(whereArgs),
    ]);

    connection.release();
    if (result.length > 0) {
      return result;
    } else {
      console.log("error:  Error: failed to fetch data");
      return [];
    }
  } catch (error) {
    connection.release();
    console.log("error", error);
    return [];
  }
}

//Update any table
async function updateTable(tableName, whereArgs, updateData) {
  const connection = await pool.getConnection();
  try {
    const columnsToUpdate = Object.keys(updateData)
      .map((key) => `${key} = ?`)
      .join(", ");

    const whereColumns = Object.keys(whereArgs)
      .map((key) => `${key} = ?`)
      .join(" AND ");

    let update_query = `UPDATE ${tableName} SET ${columnsToUpdate} WHERE ${whereColumns} ;`;
    const values = [...Object.values(updateData), ...Object.values(whereArgs)];

    const [result] = await connection.execute(update_query, values);

    connection.release();

    if (result.affectedRows > 0) {
      return result.affectedRows;
    } else {
      console.log("error:  Error: failed to update data");
      return 0;
    }
  } catch (error) {
    connection.release();
    console.log("error", error);
    return 0;
  }
}

//delete from table
async function deleteFromTable(tableName, whereArgs) {
  const connection = await pool.getConnection();
  try {
    const whereColumns = Object.keys(whereArgs)
      .map((key) => `${key} = ?`)
      .join(" AND ");

    let delete_query = `DELETE FROM ${tableName} WHERE ${whereColumns} ;`;

    const [result] = await connection.execute(delete_query, [
      ...Object.values(whereArgs),
    ]);

    connection.release();

    if (result.affectedRows > 0) {
      return result.affectedRows;
    } else {
      console.log("error:  Error: failed to delete data");
      return 0;
    }
  } catch (error) {
    connection.release();
    console.log("error", error);
    return 0;
  }
}

// Count entries
async function entryCount(tableName, countCol, whereArgs) {
  const connection = await pool.getConnection();
  try {
    const columnToCount = countCol.toString();

    const whereColumns = Object.keys(whereArgs)
      .map((key) => `${key} = ?`)
      .join(" AND ");

    let fetch_query = `SELECT COUNT (${columnToCount}) AS total_entries FROM ${tableName} WHERE ${whereColumns} ;`;

    const [result] = await connection.execute(fetch_query, [
      ...Object.values(whereArgs),
    ]);

    connection.release();

    if (result.length > 0) {
      return result;
    } else {
      console.log("error:  Error: failed to fetch data");
      return [];
    }
  } catch (error) {
    connection.release();
    console.log("error", error);
    return [];
  }
}

//------------------------------------------------------- UNIVERSAL FUNCTIONS--------------------------------------------------------------//

//Resave session
function resaveSession(req) {
  // Store user data in session
  req.session.save((err) => {
    // save the session
    if (err) {
      console.error(err);
      //res.status(200).send("Error saving session");
    }
  });
}

//calculate progressive tax
async function calculateTax(employeeIncome, filingStatus, paymentPeriod) {
  const connection = await pool.getConnection();
  try {
    const [rows] = await connection.query('SELECT * FROM tax_tiers ORDER BY tier_number ASC');

    let totalTax = 0;
    let taxedIncome = 0;
    let taxableIncome = employeeIncome;
    let annualIncome = employeeIncome * (52 / paymentPeriod);

    // Iterate through each tax tier to calculate the progressive tax
    for (const row of rows) {
      let lowerBound, upperBound;

      switch (filingStatus) {
        case 'Single':
          lowerBound = row.single_lower;
          upperBound = row.single_upper;
          break;
        case 'Married':
          lowerBound = row.married_lower;
          upperBound = row.married_upper;
          break;
        case 'Head':
          lowerBound = row.head_lower;
          upperBound = row.head_upper;
          break;
        default:
          throw new Error('Invalid filing status');
      }

      // Calculate the amount of income in the current tier
      if(upperBound === 0) {
        totalTax += (annualIncome - lowerBound) * (row.tax_rate / 100);
        taxedIncome += annualIncome - lowerBound;
        break;
      } else {
          if(annualIncome > upperBound) {
            totalTax += (upperBound - lowerBound) * (row.tax_rate / 100);
            taxedIncome += upperBound - lowerBound;
          }else {
            totalTax += (annualIncome - taxedIncome) * (row.tax_rate / 100);
            taxedIncome += annualIncome - taxedIncome;
            break;
          }
      
      }

    }

    return {
      annualIncome: annualIncome,
      annualTax: totalTax.toFixed(2),
      taxAmount: (totalTax / (52/paymentPeriod)).toFixed(2),
      taxRate: (totalTax / annualIncome) * 100
    };
  } catch (error) {
    console.error('Error calculating tax:', error.message);
    throw error;
  }
}


module.exports = {
  userAuth,
  checkUser,
  checkToken,
  getPushToken,
  updateUser,
  getUsers,
  getInstitutionAdmins,
  getEmployees,
  getActiveEmployees,
  getEmergencyContacts,
  getAllOffRequests,
  getActiveShifts,
  getAllShifts,
  getShifts,
  getNextShift,
  getShiftsBtnDates,
  checkShiftsAtInterval,
  getShiftInfo,
  getShiftPay,
  getShiftPayments,
  getInvoiceData,
  getEmployeeInvoices,
  getShiftVehicles,
  getActivePersonnelRequests,
  getLastInvoiceDate,
  getSentInvoices,
  getUserChats,
  getActiveContacts,
  searchActiveContacts,
  getChatMsgs,
  getSentMsgs,
  getReceivedMsgs,
  tableInsert,
  fetchData,
  updateTable,
  deleteFromTable,
  entryCount,
  resaveSession,
  calculateTax,
};
