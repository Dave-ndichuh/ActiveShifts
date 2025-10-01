var express = require("express");
var router = express.Router();
var session = require("express-session");
const sqlQueries = require("./queries");
var moment = require("moment");
const crypto = require("crypto");
const { get } = require("https");
const path = require("path");
const multer = require("multer");
const sendMail = require("./sendMails");
const PdfPrinter = require('pdfmake');
const fs = require('fs');
const axios = require('axios');
const haversine = require('haversine');
const pushService = require("./ExpoPushService");


// Define fonts
const fonts = {
 Roboto: {
        normal: path.join(__dirname, '../public/fonts/Poppins/Poppins-Regular.ttf'),
        bold: path.join(__dirname, '../public/fonts/Poppins/Poppins-Bold.ttf'),
        semibold: path.join(__dirname, '../public/fonts/Poppins/Poppins-SemiBold.ttf'),
        italics: path.join(__dirname, '../public/fonts/Poppins/Poppins-italic.ttf'),
        bolditalics: path.join(__dirname, '../public/fonts/Poppins/Poppins-BoldItalic.ttf')
 }
};

// Create a PDF printer
const printer = new PdfPrinter(fonts);

// Set up storage engine
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, "uploads/logos");
  },
  filename: function (req, file, cb) {
    const ext = path.extname(file.originalname);
    const file_prefix = moment().format("YYYYMMDDHmms") + "-companylogo";
    const fileName = `${file_prefix}${ext}`;

    cb(null, fileName);
  },
});

const upload = multer({ storage: storage });

//////////////////////////////////////////////////////////// COMPANY DETAILS//////////////////////////////////////////////////////
// Company description form
router.get("/description/form", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      const profile_cols = [
        "company_id",
        "company_name",
        "company_description",
        "company_phone",
        "company_mobile",
        "company_email",
        "company_address",
        "company_logo",
        "company_website",
      ];

      const whereArgs = { company_id: "CPN0001" };
      const company_data = await sqlQueries.fetchData(
        "company_profile",
        profile_cols,
        whereArgs
      );

      if (company_data.length) {
        res.render("layout/shared_templates/a_dashboard", {
          template: "../admin_views/edit_description",
          user_data: req.session.user,
          company_data: company_data,
        });
      } else {
        res.render("layout/shared_templates/a_dashboard", {
          template: "../admin_views/add_company_description",
          user_data: req.session.user,
        });
      }
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

//Save company details
router.post("/company/add", upload.single("c_logo"), (req, res) => {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      const {
        c_name,
        c_phone,
        c_mobile,
        c_email,
        c_website,
        c_address,
        c_description,
      } = req.body;

      const logoPath = req.file ? req.file.filename : null;
      const logo_URL = "/logos/" + logoPath;
      let created_at = moment().format("YYYY-MM-DD H:mm:ss");

      let insert_values = {
        company_id: "CPN0001",
        company_name: c_name,
        company_description: c_description,
        company_phone: c_phone,
        company_mobile: c_mobile,
        company_email: c_email,
        company_address: c_address,
        company_logo: logo_URL,
        company_website: c_website,
        date_created: created_at,
      };

      let request_status = sqlQueries.tableInsert(
        "company_profile",
        insert_values
      );

      if (request_status) {
        req.flash(
          "success",
          "&nbsp &nbsp  Company profile created  successfully"
        );
      } else {
        req.flash(
          "error",
          "&nbsp &nbsp Creating company profile failed. Try again later"
        );
      }

      res.redirect("/admin/description/view");
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

//Edit company details
router.post("/company/edit", upload.single("c_logo"), (req, res) => {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      const {
        c_name,
        c_phone,
        c_mobile,
        c_email,
        c_website,
        c_address,
        c_description,
      } = req.body;

      const logoPath = req.file ? req.file.filename : null;
      let created_at = moment().format("YYYY-MM-DD H:mm:ss");
      let logo_URL = "";
      let update_data = {
        company_name: c_name,
        company_description: c_description,
        company_phone: c_phone,
        company_mobile: c_mobile,
        company_email: c_email,
        company_address: c_address,
        company_website: c_website,
        date_created: created_at,
      };

      let whereArgs = {
        company_id: "CPN0001",
      };

      if (logoPath != null) {
        logo_URL = "/logos/" + logoPath;
        update_data.company_logo = logo_URL;
      }

      let request_status = sqlQueries.updateTable(
        "company_profile",
        whereArgs,
        update_data
      );

      if (request_status) {
        req.flash(
          "success",
          "&nbsp &nbsp  Company profile updated  successfully"
        );
      } else {
        req.flash(
          "error",
          "&nbsp &nbsp Updating company profile failed. Try again later"
        );
      }

      res.redirect("/admin/description/view");
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

// View company description
router.get("/description/view", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      const profile_cols = [
        "company_id",
        "company_name",
        "company_description",
        "company_phone",
        "company_mobile",
        "company_email",
        "company_address",
        "company_logo",
        "company_website",
      ];

      const whereArgs = { company_id: "CPN0001" };
      const company_data = await sqlQueries.fetchData(
        "company_profile",
        profile_cols,
        whereArgs
      );

      if (company_data.length) {
        res.render("layout/shared_templates/a_dashboard", {
          template: "../admin_views/view_description",
          user_data: req.session.user,
          company_data: company_data,
        });
      } else {
        res.render("layout/shared_templates/a_dashboard", {
          template: "../admin_views/add_company_description",
          user_data: req.session.user,
        });
      }
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

//////////////////////////////////////////////////////////// DEPARTMENTS//////////////////////////////////////////////////////
// Department form
router.get("/department/form", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      res.render("layout/shared_templates/a_dashboard", {
        template: "../admin_views/department/add",
        user_data: req.session.user,
      });
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

// Edit department form
router.get("/department/edit/(:departmentId)", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let department_id = req.params.departmentId;
      const d_cols = ["d_id", "d_code", "d_name", "d_description"];
      const whereArgs = { d_id: department_id };
      const department_data = await sqlQueries.fetchData(
        "departments",
        d_cols,
        whereArgs
      );

      res.render("layout/shared_templates/a_dashboard", {
        template: "../admin_views/department/edit",
        user_data: req.session.user,
        department_data: department_data,
      });
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

// Add department
router.post("/department/add", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let { d_code, d_name, d_description } = req.body;
      let department_id = "DPT" + moment().format("YYYYMMDDHmmss");
      let created_at = moment().format("YYYY-MM-DD H:mm:ss");

      let insert_values = {
        d_id: department_id,
        d_code: d_code,
        d_name: d_name,
        d_description: d_description,
        created_at: created_at,
      };

      let request_status = await sqlQueries.tableInsert(
        "departments",
        insert_values
      );

      if (request_status) {
        req.flash("success", "&nbsp &nbsp  Department created successfully");
      } else {
        req.flash(
          "error",
          "&nbsp &nbsp Creating department failed. Try again later"
        );
      }

      res.redirect("/admin/departments/view");
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

// Edit department
router.post("/department/update", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let { d_id, d_code, d_name, d_description } = req.body;

      let update_data = {
        d_code: d_code,
        d_name: d_name,
        d_description: d_description,
      };

      let whereArgs = {
        d_id: d_id,
      };

      let request_status = sqlQueries.updateTable(
        "departments",
        whereArgs,
        update_data
      );

      if (request_status) {
        req.flash("success", "&nbsp &nbsp  Department updated successfully");
      } else {
        req.flash(
          "error",
          "&nbsp &nbsp Updating department failed. Try again later"
        );
      }

      res.redirect("/admin/departments/view");
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

//Delete department
router.get( "/department/delete/(:departmentId)",
  async function (req, res, next) {
    if ("user" in req.session) {
      if (req.session.user.loggedin) {
        let department_id = req.params.departmentId;
        let update_data = { d_status: "Inactive" };

        let whereArgs = {
          d_id: department_id,
        };

        let request_status = sqlQueries.updateTable(
          "departments",
          whereArgs,
          update_data
        );

        if (request_status) {
          req.flash("success", "&nbsp &nbsp  Department deleted successfully");
        } else {
          req.flash(
            "error",
            "&nbsp &nbsp deleting department failed. Try again later"
          );
        }

        res.redirect("/admin/departments/view");
      } else {
        res.redirect("/login");
      }
    } else {
      res.redirect("/login");
    }
  }
);

// View departments
router.get("/departments/view", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let data_columns = [
        "d_id",
        "d_code",
        "d_name",
        "d_description",
        "d_status",
        "created_at",
      ];

      let whereArgs = {
        d_status: "Active",
      };

      let departments = await sqlQueries.fetchData(
        "departments",
        data_columns,
        whereArgs
      );

      res.render("layout/shared_templates/a_dashboard", {
        template: "../admin_views/department/view",
        user_data: req.session.user,
        department_data: departments,
        moment: moment,
      });
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

//////////////////////////////////////////////////////////// ROLES //////////////////////////////////////////////////////

// Role form
router.get("/role/form", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      res.render("layout/shared_templates/a_dashboard", {
        template: "../admin_views/role/add",
        user_data: req.session.user,
      });
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

// Edit role form
router.get("/role/edit/(:roleId)", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let role_id = req.params.roleId;
      const role_cols = [
        "role_id",
        "role_code",
        "role_name",
        "role_description",
        "dashboard",
      ];
      const whereArgs = { role_id: role_id };
      const role_data = await sqlQueries.fetchData(
        "user_roles",
        role_cols,
        whereArgs
      );

      res.render("layout/shared_templates/a_dashboard", {
        template: "../admin_views/role/edit",
        user_data: req.session.user,
        role_data: role_data,
      });
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

// Add role
router.post("/role/add", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let { role_code, role_name, role_description, role_dashboard } = req.body;
      let role_id = "RL" + moment().format("YYYYMMDDHmmss");
      let created_at = moment().format("YYYY-MM-DD H:mm:ss");
      let role_permissions = [];

      let insert_values = {
        role_id: role_id,
        role_code: role_code,
        role_name: role_name,
        role_description: role_description,
        role_permissions: JSON.stringify(role_permissions),
        dashboard: role_dashboard,
        created_at: created_at,
      };

      let request_status = await sqlQueries.tableInsert(
        "user_roles",
        insert_values
      );

      if (request_status) {
        req.flash("success", "&nbsp &nbsp  Role created successfully");
      } else {
        req.flash("error", "&nbsp &nbsp Creating role failed. Try again later");
      }

      res.redirect("/admin/roles/view");
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

// Edit role
router.post("/role/update", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let { role_id, role_code, role_name, role_description, role_dashboard } =
        req.body;

      let update_data = {
        role_code: role_code,
        role_name: role_name,
        role_description: role_description,
        dashboard: role_dashboard,
      };

      let whereArgs = {
        role_id: role_id,
      };

      let request_status = sqlQueries.updateTable(
        "user_roles",
        whereArgs,
        update_data
      );

      if (request_status) {
        req.flash("success", "&nbsp &nbsp  Role updated successfully");
      } else {
        req.flash("error", "&nbsp &nbsp Updating role failed. Try again later");
      }

      res.redirect("/admin/roles/view");
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

//Delete role
router.get("/role/delete/(:roleId)", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let role_id = req.params.roleId;
      let update_data = { role_status: "Inactive" };

      let whereArgs = {
        role_id: role_id,
      };

      let request_status = sqlQueries.updateTable(
        "user_roles",
        whereArgs,
        update_data
      );

      if (request_status) {
        req.flash("success", "&nbsp &nbsp  Role deleted successfully");
      } else {
        req.flash("error", "&nbsp &nbsp deleting role failed. Try again later");
      }

      res.redirect("/admin/roles/view");
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

// View roles
router.get("/roles/view", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let data_columns = [
        "role_id",
        "role_code",
        "role_name",
        "role_description",
        "role_status",
        "created_at",
      ];

      let whereArgs = {
        role_status: "Active",
      };

      let roles = await sqlQueries.fetchData(
        "user_roles",
        data_columns,
        whereArgs
      );

      res.render("layout/shared_templates/a_dashboard", {
        template: "../admin_views/role/view",
        user_data: req.session.user,
        role_data: roles,
        moment: moment,
      });
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

//Pemission form
router.get("/role/permissions/(:roleId)", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let role_id = req.params.roleId;
      const role_cols = [
        "role_id",
        "role_code",
        "role_name",
        "role_permissions",
      ];
      const whereArgs = { role_id: role_id };
      const role_data = await sqlQueries.fetchData(
        "user_roles",
        role_cols,
        whereArgs
      );

      console.log(role_data);

      res.render("layout/shared_templates/a_dashboard", {
        template: "../admin_views/role/permissions",
        user_data: req.session.user,
        role_data: role_data
      });
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

// Update permissions
router.post("/role/add/permissions", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let { role_id, permissions } =
        req.body;

      let update_data = {
        role_permissions: JSON.stringify(permissions),
      };

      let whereArgs = {
        role_id: role_id,
      };

      let request_status = sqlQueries.updateTable(
        "user_roles",
        whereArgs,
        update_data
      );

      if (request_status) {
        req.flash("success", "&nbsp &nbsp  Role permissions added successfully");
      } else {
        req.flash("error", "&nbsp &nbsp Updating role permissions failed. Try again later");
      }

      res.redirect("/admin/roles/view");
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});


//////////////////////////////////////////////////////////// EMPLOYEES//////////////////////////////////////////////////////

// Employee form
router.get("/employee/form", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let data_columns = ["role_id", "role_code", "role_name"];

      let whereArgs = {
        role_status: "Active",
      };

      let roles = await sqlQueries.fetchData(
        "user_roles",
        data_columns,
        whereArgs
      );
      console.log(roles);

      let d_columns = ["d_id", "d_code", "d_name"];

      let dWhereArgs = {
        d_status: "Active",
      };

      let departments = await sqlQueries.fetchData(
        "departments",
        d_columns,
        dWhereArgs
      );
      console.log(departments);

      res.render("layout/shared_templates/a_dashboard", {
        template: "../admin_views/employee/add",
        user_data: req.session.user,
        roles: roles,
        departments: departments,
      });
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

//Add employee
router.post("/employee/add", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let {
        f_name,
        m_name,
        l_name,
        emp_idno,
        emp_dob,
        emp_gender,
        emp_email,
        emp_phone,
        emp_phone_2,
        emp_street,
        emp_apartment,
        emp_city,
        emp_state,
        zip_code,
        contact_name,
        contact_phone,
        contact_phone_2,
        contact_street,
        contact_apartment,
        contact_city,
        contact_state,
        contact_code,
        contact_relationship,
        emp_id,
        emp_title,
        emp_department,
        emp_role,
        payment_type,
        pay_amount,
        job_type,
        date_hired,
        tax_type,
        tax_deducted,
      } = req.body;

      let created_at = moment().format("YYYY-MM-DD H:mm:ss");
      let user_id = "USR" + moment().format("YYYYMMDDHmmss");
      let password = await generatePassword(6);
      let hashed_pass = require("crypto")
        .createHash("md5")
        .update(password)
        .digest("hex");

      const employee = {
        user_id: user_id,
        employee_id: emp_id,
        id_no: emp_idno,
        first_name: f_name,
        middle_name: m_name,
        last_name: l_name,
        gender: emp_gender,
        dob: emp_dob,
        email: emp_email,
        phone: emp_phone,
        phone_2: emp_phone_2,
        street: emp_street,
        apartment: emp_apartment,
        city: emp_city,
        state: emp_state,
        zip_code: zip_code,
        emp_title: emp_title,
        department: emp_department,
        role: emp_role,
        payment_type: payment_type,
        pay_amount: pay_amount,
        tax_type: tax_type,
        tax_deducted: tax_deducted,
        job_type: job_type,
        date_hired: date_hired,
        date_created: created_at,
      };

      const emp_contact = {
        user_id: user_id,
        fullname: contact_name,
        phone: contact_phone,
        phone_2: contact_phone_2,
        street: contact_street,
        apartment: contact_apartment,
        city: contact_city,
        state: contact_state,
        zip_code: contact_code,
        relationship: contact_relationship,
        created_at: created_at,
      };

      const user = {
        user_id: user_id,
        email: emp_email,
        pass: hashed_pass,
        user_type: emp_role,
        created_at: created_at,
      };

      let insert_employee = await sqlQueries.tableInsert("employees", employee);

      let insert_contact = await sqlQueries.tableInsert(
        "emergency_contacts",
        emp_contact
      );

      let insert_user = await sqlQueries.tableInsert("users", user);

      if (insert_employee && insert_contact && insert_user) {
        req.flash("success", "&nbsp &nbsp  Employee added successfully");
        sendMail.newAccountMail(emp_email, password);
      } else {
        req.flash(
          "error",
          "&nbsp &nbsp Adding Employee failed. Try again later"
        );
      }

      res.redirect("/admin/employees/view");
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

// Edit employee
router.get("/employee/edit/(:userID)", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let data_columns = ["role_id", "role_code", "role_name"];

      let whereArgs = {
        role_status: "Active",
      };

      let roles = await sqlQueries.fetchData(
        "user_roles",
        data_columns,
        whereArgs
      );

      let d_columns = ["d_id", "d_code", "d_name"];

      let dWhereArgs = {
        d_status: "Active",
      };

      let departments = await sqlQueries.fetchData(
        "departments",
        d_columns,
        dWhereArgs
      );

      let emp_columns = [
        "user_id",
        "employee_id",
        "id_no",
        "first_name",
        "middle_name",
        "last_name",
        "gender",
        "dob",
        "email",
        "phone",
        "phone_2",
        "street",
        "apartment",
        "city",
        "state",
        "zip_code",
        "emp_title",
        "department",
        "role",
        "payment_type",
        "pay_amount",
        "tax_type",
        "tax_deducted",
        "job_type",
        "date_hired",
      ];

      let empWhereArgs = {
        user_id: req.params.userID,
      };

      let employee_data = await sqlQueries.fetchData(
        "employees",
        emp_columns,
        empWhereArgs
      );

      res.render("layout/shared_templates/a_dashboard", {
        template: "../admin_views/employee/edit",
        user_data: req.session.user,
        moment: moment,
        roles: roles,
        departments: departments,
        employee_data: employee_data,
      });
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

// Update employee data
router.post("/employee/update", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let {
        user_id,
        f_name,
        m_name,
        l_name,
        emp_idno,
        emp_dob,
        emp_gender,
        emp_email,
        emp_phone,
        emp_phone_2,
        emp_street,
        emp_apartment,
        emp_city,
        emp_state,
        zip_code,
        emp_id,
        emp_title,
        emp_department,
        emp_role,
        payment_type,
        pay_amount,
        job_type,
        date_hired,
        tax_type,
        tax_deducted,
      } = req.body;

      const update_data = {
        employee_id: emp_id,
        id_no: emp_idno,
        first_name: f_name,
        middle_name: m_name,
        last_name: l_name,
        gender: emp_gender,
        dob: emp_dob,
        email: emp_email,
        phone: emp_phone,
        phone_2: emp_phone_2,
        street: emp_street,
        apartment: emp_apartment,
        city: emp_city,
        state: emp_state,
        zip_code: zip_code,
        emp_title: emp_title,
        department: emp_department,
        role: emp_role,
        payment_type: payment_type,
        pay_amount: pay_amount,
        tax_type: tax_type,
        tax_deducted: tax_deducted,
        job_type: job_type,
        date_hired: date_hired,
      };

      let whereArgs = {
        user_id: user_id,
      };

      let user_data = {
        user_type: emp_role,
      }

      let request_status = sqlQueries.updateTable(
        "employees",
        whereArgs,
        update_data
      );

      if (request_status) {
        let user_update = sqlQueries.updateTable(
          "users",
          whereArgs,
          user_data
        );

        req.flash(
          "success",
          "&nbsp &nbsp  Employee information updated successfully"
        );
      } else {
        req.flash(
          "error",
          "&nbsp &nbsp Updating employee information failed. Try again later"
        );
      }

      res.redirect("/admin/employees/view");
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

// View Employees
router.get("/employees/view", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let employees = await sqlQueries.getEmployees();

      res.render("layout/shared_templates/a_dashboard", {
        template: "../admin_views/employee/view_employees",
        user_data: req.session.user,
        employees: employees,
        moment: moment,
      });
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

// View Users
router.get("/users/view", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let users = await sqlQueries.getUsers();

      res.render("layout/shared_templates/a_dashboard", {
        template: "../admin_views/users/view",
        user_data: req.session.user,
        users: users,
        moment: moment,
      });
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

// View emergency contacts
router.get("/contacts/view", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let whereArgs = { 1: 1 };
      let contacts = await sqlQueries.getEmergencyContacts(whereArgs, false);

      res.render("layout/shared_templates/a_dashboard", {
        template: "../admin_views/employee/emergency_contacts",
        user_data: req.session.user,
        contacts: contacts,
        moment: moment,
      });
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

// Edit Emergency contact
router.get("/contact/edit/(:userID)", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let user_id = req.params.userID;
      let whereArgs = {
        user_id: user_id,
      };
      let contact = await sqlQueries.getEmergencyContacts(whereArgs, true);

      res.render("layout/shared_templates/a_dashboard", {
        template: "../admin_views/employee/edit_contact",
        user_data: req.session.user,
        contact: contact,
        moment: moment,
      });
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

// Update emergency contact details
router.post("/contact/update", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let {
        user_id,
        contact_name,
        contact_phone,
        contact_phone_2,
        contact_street,
        contact_apartment,
        contact_city,
        contact_state,
        contact_code,
        contact_relationship,
      } = req.body;

      const update_data = {
        fullname: contact_name,
        phone: contact_phone,
        phone_2: contact_phone_2,
        street: contact_street,
        apartment: contact_apartment,
        city: contact_city,
        state: contact_state,
        zip_code: contact_code,
        relationship: contact_relationship,
      };

      let whereArgs = {
        user_id: user_id,
      };

      let request_status = sqlQueries.updateTable(
        "emergency_contacts",
        whereArgs,
        update_data
      );

      if (request_status) {
        req.flash("success", "&nbsp &nbsp  Contact updated successfully");
      } else {
        req.flash(
          "error",
          "&nbsp &nbsp Updating contact failed. Try again later"
        );
      }

      res.redirect("/admin/contacts/view");
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

// Deactivate User
router.get("/user/deactivate/(:userID)", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let user_id = req.params.userID;
      let update_data = { user_status: "Inactive" };

      let whereArgs = {
        user_id: user_id,
      };

      let request_status = sqlQueries.updateTable(
        "users",
        whereArgs,
        update_data
      );

      if (request_status) {
        req.flash("success", "&nbsp &nbsp  User deactivated successfully");
      } else {
        req.flash(
          "error",
          "&nbsp &nbsp deactivating user failed. Try again later"
        );
      }

      res.redirect("/admin/users/view");
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

// Deactivate Institution Admin
router.get("/user/deactivate2/(:userID)", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let user_id = req.params.userID;
      let update_data = { user_status: "Inactive" };

      let whereArgs = {
        user_id: user_id,
      };

      let request_status = sqlQueries.updateTable(
        "users",
        whereArgs,
        update_data
      );

      if (request_status) {
        req.flash("success", "&nbsp &nbsp  User deactivated successfully");
      } else {
        req.flash(
          "error",
          "&nbsp &nbsp deactivating user failed. Try again later"
        );
      }

      if (req.session.user.inst_id === "") {
        res.redirect("/admin/institution/admins");
      } else {
        res.redirect("/admin/institution/users/view");
      }
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

// Activate User
router.get("/user/activate/(:userID)", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let user_id = req.params.userID;
      let update_data = { user_status: "Active" };

      let whereArgs = {
        user_id: user_id,
      };

      let request_status = sqlQueries.updateTable(
        "users",
        whereArgs,
        update_data
      );

      if (request_status) {
        req.flash("success", "&nbsp &nbsp  User activated successfully");
      } else {
        req.flash(
          "error",
          "&nbsp &nbsp Activating user failed. Try again later"
        );
      }

      res.redirect("/admin/users/view");
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

// Activate Institution Admin
router.get("/user/activate2/(:userID)", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let user_id = req.params.userID;
      let update_data = { user_status: "Active" };

      let whereArgs = {
        user_id: user_id,
      };

      let request_status = sqlQueries.updateTable(
        "users",
        whereArgs,
        update_data
      );

      if (request_status) {
        req.flash("success", "&nbsp &nbsp  User activated successfully");
      } else {
        req.flash(
          "error",
          "&nbsp &nbsp Activating user failed. Try again later"
        );
      }

      if (req.session.user.inst_id === "") {
        res.redirect("/admin/institution/admins");
      } else {
        res.redirect("/admin/institution/users/view");
      }
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

//reset password
router.get("/user/resetPass/(:userID)", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let user_id = req.params.userID;
      let password = await generatePassword(6);
      let hashed_pass = require("crypto")
        .createHash("md5")
        .update(password)
        .digest("hex");

      let data_columns = ["email"];

      let whereArgs = {
        user_id: user_id,
      };

      let user_email = await sqlQueries.fetchData(
        "users",
        data_columns,
        whereArgs
      );

      let update_data = { pass: hashed_pass };
      let request_status = sqlQueries.updateTable(
        "users",
        whereArgs,
        update_data
      );

      if (request_status) {
        req.flash("success", "&nbsp &nbsp  Reset password sent successfully");
        sendMail.newPasswordMail(user_email[0].email, password);
      } else {
        req.flash(
          "error",
          "&nbsp &nbsp Sending reset password failed. Try again later"
        );
      }

      res.redirect("/admin/users/view");
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

//reset password
router.get("/user/resetPass2/(:userID)", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let user_id = req.params.userID;
      let password = await generatePassword(6);
      let hashed_pass = require("crypto")
        .createHash("md5")
        .update(password)
        .digest("hex");

      let data_columns = ["email"];

      let whereArgs = {
        user_id: user_id,
      };

      let user_email = await sqlQueries.fetchData(
        "users",
        data_columns,
        whereArgs
      );

      let update_data = { pass: hashed_pass };
      let request_status = sqlQueries.updateTable(
        "users",
        whereArgs,
        update_data
      );

      if (request_status) {
        req.flash("success", "&nbsp &nbsp  Reset password sent successfully");
        sendMail.newPasswordMail(user_email[0].email, password);
      } else {
        req.flash(
          "error",
          "&nbsp &nbsp Sending reset password failed. Try again later"
        );
      }

      if (req.session.user.inst_id === "") {
        res.redirect("/admin/institution/admins");
      } else {
        res.redirect("/admin/institution/users/view");
      }
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

// View Off Requests
router.get("/timeoff/view", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let whereArgs = {
        1: 1,
      };

      let request_data = await sqlQueries.getAllOffRequests(whereArgs);
      console.log(request_data);

      res.render("layout/shared_templates/a_dashboard", {
        template: "../admin_views/off_request/view",
        user_data: req.session.user,
        request_data: request_data,
        moment: moment,
      });
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

// Time Off Actions form
router.get("/timeoff/action/(:requestID)", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let request_id = req.params.requestID;
      let whereArgs = {
        request_id: request_id,
      };

      let request_data = await sqlQueries.getAllOffRequests(whereArgs);
      console.log(request_data);

      res.render("layout/shared_templates/a_dashboard", {
        template: "../admin_views/off_request/action",
        user_data: req.session.user,
        request_data: request_data,
        moment: moment,
      });
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

// Save Timeoff Action
router.post("/timeoff/action", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      const { request_id, emp_id, action, comment } = req.body;

      let modified_at = moment().format("YYYY-MM-DD H:mm:ss");
      let modified_by = req.session.user.employee_id;
      let whereArgs = { request_id: request_id };

      let notification_data = {
        emp_id: emp_id,
        item_type: "off_request",
        message: "The status of your Time off request has been updated.",
        sender: "System",
        sender_email: "System",
        read_status: "Not Read",
        date_sent: modified_at,
        date_modified: modified_at,
      };

      let add_notification = await sqlQueries.tableInsert(
        "notifications",
        notification_data
      );

      let update_data = {
        comments: comment,
        status: action,
        modified_at: modified_at,
        modified_by: modified_by,
      };

      let request_status = sqlQueries.updateTable(
        "off_requests",
        whereArgs,
        update_data
      );

      if (request_status) {
        req.flash("success", "&nbsp &nbsp  Request status changed  successful");
      } else {
        req.flash(
          "error",
          "&nbsp &nbsp Request status change failed. Try again later"
        );
      }

      res.redirect("/admin/timeoff/view");
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

//////////////////////////////////////////////////////////// INSTITUTIONS//////////////////////////////////////////////////////

// Add institution form
router.get("/institution/form", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      res.render("layout/shared_templates/a_dashboard", {
        template: "../admin_views/institution/add",
        user_data: req.session.user,
      });
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

// Add institution
router.post("/institution/add", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      const {
        i_name,
        i_phone,
        i_mobile,
        i_email,
        i_address,
        contact_name,
        contact_phone,
        contact_email,
      } = req.body;

      let inst_id = "INST" + moment().format("YYYYMMDDHmmss");
      let user_id = "IUSR" + moment().format("YYYYMMDDHmmss");
      let created_by = req.session.user.employee_id;
      let created_at = moment().format("YYYY-MM-DD H:mm:ss");
      let password = await generatePassword(6);
      let hashed_pass = require("crypto")
        .createHash("md5")
        .update(password)
        .digest("hex");

      let insert_values = {
        inst_id: inst_id,
        name: i_name,
        email: i_email,
        phone: i_phone,
        mobile: i_mobile,
        contact_person: contact_name,
        contact_phone: contact_phone,
        contact_email: contact_email,
        address: i_address,
        location: "null",
        date_created: created_at,
      };

      let inst_user = {
        inst_id: inst_id,
        user_id: user_id,
        user_name: contact_name,
        user_phone: contact_phone,
        user_email: contact_email,
        admin_view: "Yes",
        created_by: created_by,
        created_at: created_at,
      };

      const user = {
        user_id: user_id,
        email: contact_email,
        pass: hashed_pass,
        user_type: "RLINSTADM",
        created_at: created_at,
      };

      let insert_user = await sqlQueries.tableInsert("users", user);
      let insert_inst_user = await sqlQueries.tableInsert(
        "institution_admins",
        inst_user
      );

      let request_status = await sqlQueries.tableInsert(
        "institutions",
        insert_values
      );

      if (request_status) {
        req.flash("success", "&nbsp &nbsp  Institution created successfully");
        sendMail.newAccountMail(contact_email, password);
      } else {
        req.flash(
          "error",
          "&nbsp &nbsp Creating institution failed. Try again later"
        );
      }

      res.redirect("/admin/institutions/view");
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

// Edit institution form
router.get("/institution/edit/(:instId)", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let inst_id = req.params.instId;
      const inst_cols = [
        "inst_id",
        "name",
        "email",
        "phone",
        "mobile",
        "contact_person",
        "contact_phone",
        "contact_email",
        "address",
        "location",
        "inst_status",
        "date_created",
      ];
      const whereArgs = { inst_id: inst_id };
      const institution_data = await sqlQueries.fetchData(
        "institutions",
        inst_cols,
        whereArgs
      );

      console.log(institution_data);


      res.render("layout/shared_templates/a_dashboard", {
        template: "../admin_views/institution/edit",
        user_data: req.session.user,
        institution_data: institution_data,
      });
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

// Update  institution
router.post("/institution/update", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      const {
        inst_id,
        i_name,
        i_phone,
        i_mobile,
        i_email,
        i_address,
        contact_name,
        contact_phone,
        contact_email,
        latitude,
        longitude
      } = req.body;

      let location = {
        latitude: latitude,
        longitude:longitude
      }

      let update_data = {
        name: i_name,
        email: i_email,
        phone: i_phone,
        mobile: i_mobile,
        contact_person: contact_name,
        contact_phone: contact_phone,
        contact_email: contact_email,
        address: i_address,
        location: JSON.stringify(location),
      };

      let whereArgs = {
        inst_id: inst_id,
      };

      let request_status = sqlQueries.updateTable(
        "institutions",
        whereArgs,
        update_data
      );

      if (request_status) {
        req.flash("success", "&nbsp &nbsp  Institution updated successfully");
      } else {
        req.flash(
          "error",
          "&nbsp &nbsp Updating institution failed. Try again later"
        );
      }

      res.redirect("/admin/institutions/view");
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

//Update institution location
router.post("/institution/location", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      const {
        inst_id,
        latitude,
        longitude
      } = req.body;

      let location = {
        latitude: latitude,
        longitude:longitude
      }

      let update_data = {
        location: JSON.stringify(location),
      };

      let whereArgs = {
        inst_id: inst_id,
      };

      let request_status = sqlQueries.updateTable(
        "institutions",
        whereArgs,
        update_data
      );

      if (request_status) {
        req.flash("success", "&nbsp &nbsp  Institution location updated successfully");
      } else {
        req.flash(
          "error",
          "&nbsp &nbsp Updating institution location failed. Try again later"
        );
      }

      res.redirect("/admin/institution/details");
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

//Delete institution
router.get("/institution/delete/(:instId)", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let inst_id = req.params.instId;
      let update_data = { inst_status: "Inactive" };

      let whereArgs = {
        inst_id: inst_id,
      };

      let request_status = sqlQueries.updateTable(
        "institutions",
        whereArgs,
        update_data
      );

      if (request_status) {
        req.flash("success", "&nbsp &nbsp  Institution deleted successfully");
      } else {
        req.flash(
          "error",
          "&nbsp &nbsp Deleting institition failed. Try again later"
        );
      }

      res.redirect("/admin/institutions/view");
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

// Admin View all institutions
router.get("/institutions/view", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let data_columns = [
        "inst_id",
        "name",
        "email",
        "phone",
        "mobile",
        "contact_person",
        "contact_phone",
        "contact_email",
        "address",
        "location",
        "inst_status",
        "date_created",
      ];

      let whereArgs = {
        inst_status: "Active",
      };

      let institution_data = await sqlQueries.fetchData(
        "institutions",
        data_columns,
        whereArgs
      );
      
      res.render("layout/shared_templates/a_dashboard", {
        template: "../admin_views/institution/view",
        user_data: req.session.user,
        institution_data: institution_data,
        moment: moment,
      });
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

// View institution details
router.get("/institution/details", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let inst_id = req.session.user.inst_id;
      let data_columns = [
        "inst_id",
        "name",
        "email",
        "phone",
        "mobile",
        "contact_person",
        "contact_phone",
        "contact_email",
        "address",
        "location",
        "inst_status",
        "date_created",
      ];

      let whereArgs = {
        inst_id: inst_id,
      };

      let institution_data = await sqlQueries.fetchData(
        "institutions",
        data_columns,
        whereArgs
      );
      
      res.render("layout/shared_templates/a_dashboard", {
        template: "../admin_views/institution/institution_details",
        user_data: req.session.user,
        institution_data: institution_data,
        moment: moment,
      });
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});


// Institution user form
router.get("/institution/user/form", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let inst_cols = ["inst_id", "name"];

      let whereArgs = { 1: 1 };

      let institutions = await sqlQueries.fetchData(
        "institutions",
        inst_cols,
        whereArgs
      );

      res.render("layout/shared_templates/a_dashboard", {
        template: "../admin_views/users/inst_admin",
        user_data: req.session.user,
        institutions: institutions,
      });
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

// Institution admin form
router.get("/institution/user/form2", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      res.render("layout/shared_templates/a_dashboard", {
        template: "../admin_views/institution/add_admin",
        user_data: req.session.user,
      });
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

// Institution admin edit form
router.get("/institution/user/edit/(:userID)", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let user_id = req.params.userID;

      let inst_cols = ["inst_id", "name"];

      let whereArgs = { 1: 1 };

      let institutions = await sqlQueries.fetchData(
        "institutions",
        inst_cols,
        whereArgs
      );

      let admin_cols = [
        "user_id",
        "inst_id",
        "user_name",
        "user_phone",
        "user_email",
      ];

      let args = { user_id: user_id };
      let admin_data = await sqlQueries.fetchData(
        "institution_admins",
        admin_cols,
        args
      );

      let template = "../admin_views/users/edit_inst_admin";

      if (req.session.user.inst_id != "") {
        console.log("This is an institution admin");
        template = "../admin_views/institution/edit_admin";
      }

      res.render("layout/shared_templates/a_dashboard", {
        template: template,
        user_data: req.session.user,
        admin_data: admin_data,
        institutions: institutions,
      });
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

// Add institution admin
router.post("/institution/add/user", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      const { admin_name, admin_phone, admin_email, inst_id } = req.body;

      let user_id = "IUSR" + moment().format("YYYYMMDDHmmss");
      let created_by = req.session.user.employee_id;
      let created_at = moment().format("YYYY-MM-DD H:mm:ss");
      let password = await generatePassword(6);
      let hashed_pass = require("crypto")
        .createHash("md5")
        .update(password)
        .digest("hex");

      let inst_user = {
        inst_id: inst_id,
        user_id: user_id,
        user_name: admin_name,
        user_phone: admin_phone,
        user_email: admin_email,
        admin_view: "Yes",
        created_by: created_by,
        created_at: created_at,
      };

      const user = {
        user_id: user_id,
        email: admin_email,
        pass: hashed_pass,
        user_type: "RLINSTADM",
        created_at: created_at,
      };

      let insert_user = await sqlQueries.tableInsert("users", user);
      let insert_inst_user = await sqlQueries.tableInsert(
        "institution_admins",
        inst_user
      );

      if (insert_user && insert_inst_user) {
        req.flash(
          "success",
          "&nbsp &nbsp  Institution admin created successfully"
        );
        sendMail.newAccountMail(admin_email, password);
      } else {
        req.flash(
          "error",
          "&nbsp &nbsp Creating institution admin failed. Try again later"
        );
      }
      if (req.session.user.inst_id === "") {
        res.redirect("/admin/institution/admins");
      } else {
        res.redirect("/admin/institution/users/view");
      }
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

// Edit institution admin
router.post("/institution/update/user", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      const { admin_name, admin_phone, admin_email, inst_id, user_id } =
        req.body;

      let created_by = req.session.user.employee_id;
      let created_at = moment().format("YYYY-MM-DD H:mm:ss");

      let inst_user = {
        inst_id: inst_id,
        user_name: admin_name,
        user_phone: admin_phone,
        user_email: admin_email,
        admin_view: "Yes",
        created_by: created_by,
        created_at: created_at,
      };

      const user = {
        user_id: user_id,
        email: admin_email,
        created_at: created_at,
      };

      let whereArgs = {
        user_id: user_id,
      };

      let insert_inst_user = sqlQueries.updateTable(
        "institution_admins",
        whereArgs,
        inst_user
      );

      let insert_user = sqlQueries.updateTable("users", whereArgs, user);

      if (insert_user && insert_inst_user) {
        req.flash(
          "success",
          "&nbsp &nbsp  Institution admin updated successfully"
        );
      } else {
        req.flash(
          "error",
          "&nbsp &nbsp Updating institution admin failed. Try again later"
        );
      }

      if (req.session.user.inst_id === "") {
        res.redirect("/admin/institution/admins");
      } else {
        res.redirect("/admin/institution/users/view");
      }
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

// View all institution Admins
router.get("/institution/admins", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let whereArgs = { 1: 1 };
      let users = await sqlQueries.getInstitutionAdmins(whereArgs);

      res.render("layout/shared_templates/a_dashboard", {
        template: "../admin_views/users/institutions",
        user_data: req.session.user,
        users: users,
        user_type: "admin",
        moment: moment,
      });
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

// View institution Users
router.get("/institution/users/view", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let inst_id = req.session.user.inst_id;
      let whereArgs = {
        "ia.inst_id": inst_id,
      };

      let users = await sqlQueries.getInstitutionAdmins(whereArgs);

      res.render("layout/shared_templates/a_dashboard", {
        template: "../admin_views/users/institutions",
        user_data: req.session.user,
        users: users,
        user_type: "inst_admin",
        moment: moment,
      });
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

//////////////////////////////////////////////////////////// TASKS//////////////////////////////////////////////////////

// Personnel request form
router.get("/request/form", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      res.render("layout/shared_templates/a_dashboard", {
        template: "../admin_views/tasks/request",
        user_data: req.session.user,
      });
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

// Add Personnel request
router.post("/personnel/request", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      const {
        task_name,
        task_desc,
        task_hrs,
        task_workers,
        hourly_rates,
        shift_time,
        frequency,
        days,
        required_by,
      } = req.body;

      const task_days = Array.isArray(days)
        ? JSON.stringify(days)
        : JSON.stringify([]);
      console.log(task_days);

      let request_id =
        "RQST" +
        moment().format("YYYYMMDDHmmss") +
        ((parseInt(crypto.randomBytes(2).toString("hex"), 16) % 9000) + 1000);

      let request_date = moment().format("YYYY-MM-DD H:mm:ss");
      let inst_id = req.session.user.inst_id;
      let getEmail = await sqlQueries.fetchData("company_profile", ['company_email'], {1:1} );
      let getInstName = await sqlQueries.fetchData("institutions", ['name'], {inst_id: inst_id} );
      let company_email = getEmail[0].company_email;
      let inst_name = getInstName[0].name;

      let insert_values = {
        request_id: request_id,
        inst_id: inst_id,
        task_name: task_name,
        task_desc: task_desc,
        task_days: task_days,
        hours_per_day: task_hrs,
        shift_time: shift_time,
        task_frequency: frequency,
        task_workers: task_workers,
        hourly_rates: hourly_rates,
        required_by: required_by,
        request_date: request_date,
      };

      let request_status = await sqlQueries.tableInsert(
        "task_requests",
        insert_values
      );

      if (request_status) {
        let email_message = `New task requiring personnel at ${inst_name} <br>
          Task: <strong>${task_name} </strong> <br>
          Task Description: ${task_desc}<br>
          Required by: ${required_by}<br>`;

        let task_email = sendMail.newTaskRequest(email_message, company_email);
        req.flash("success", "&nbsp &nbsp  Request submitted successfully");
      } else {
        req.flash("error", "&nbsp &nbsp Request failed. Try again later");
      }

      res.redirect("/admin/personnel/requests/view");
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});


//Suspend Request
router.get("/request/suspend/(:request_id)", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let request_id = req.params.request_id;
      let employee_id = req.session.user.employee_id;
      let date_modified = moment().format("YYYY-MM-DD H:mm:ss");

      let whereArgs = {
        request_id: request_id,
      };

      let update_data = {
        request_status: "Suspended",
        date_modified: date_modified,
        modified_by: employee_id,
      };

      let request_status = await sqlQueries.updateTable(
        "task_requests",
        whereArgs,
        update_data
      );

      if (request_status) {
        req.flash("success", "&nbsp &nbsp  Request Suspended successfully");
      } else {
        req.flash(
          "error",
          "&nbsp &nbsp Suspending Request failed. Try again later"
        );
      }

      res.redirect("/admin/personnel/requests/view/all");
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

// View all personnel requests
router.get("/personnel/requests/view/all", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let whereArgs = {
        1: 1,
      };

      let request_data = await sqlQueries.getActivePersonnelRequests(whereArgs);

      res.render("layout/shared_templates/a_dashboard", {
        template: "../admin_views/tasks/view_requests",
        user_data: req.session.user,
        request_data: request_data,
        moment: moment,
      });
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

// View institution personnel requests
router.get("/personnel/requests/view", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let whereArgs = {
        "trq.inst_id": req.session.user.inst_id,
      };

      let request_data = await sqlQueries.getActivePersonnelRequests(whereArgs);

      res.render("layout/shared_templates/a_dashboard", {
        template: "../admin_views/tasks/view_requests",
        user_data: req.session.user,
        request_data: request_data,
        moment: moment,
      });
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

// View request shifts
router.get("/view/request/(:requestID)", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let request_id = req.params.requestID;
      let whereArgs = {
        "trq.request_id": request_id,
      };

      let sArgs = {
        "st.request_id": request_id
      }

      let request_data = await sqlQueries.getActivePersonnelRequests(whereArgs);

      let getRequestShifts = await sqlQueries.getAllShifts(sArgs)

      res.render("layout/shared_templates/a_dashboard", {
        template: "../admin_views/tasks/request_view",
        user_data: req.session.user,
        request_data: request_data,
        shift_data: getRequestShifts,
        moment: moment,
      });
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

// Print task report
router.get('/task/report/(:requestID)', async function(req, res) {

  let request_id = req.params.requestID;
      let whereArgs = {
        "trq.request_id": request_id,
      };

      let sArgs = {
        "st.request_id": request_id
      }
      console.log("Printing report");

      let request_data = await sqlQueries.getActivePersonnelRequests(whereArgs);
      let getRequestShifts = await sqlQueries.getAllShifts(sArgs)
      console.log(getRequestShifts);
      console.log("Number Of Shifts: " + getRequestShifts.length);

// Define the table header
const tableBody = [
    [{ text: 'No', bold: true }, { text: 'Shift ID', bold: true }, { text: 'Assignment', bold: true }, { text: 'Time', bold: true }]
];

// Loop through the data array and add each row to the table body with an index in the first column
for (let i = 0; i < getRequestShifts.length; i++) {
  tableBody.push(
    [
      i + 1, 
      getRequestShifts[0].shift_id, 
      "Employee: " + getRequestShifts[0].emp_name + "\n Supervisor: " + getRequestShifts[0].shift_sup, 
      [
        { text: "Start: " + getRequestShifts[0].start_time + "\nEnd: " + getRequestShifts[0].end_time + "\n" },
        { text: "Status: " + getRequestShifts[0].status, bold: true } 
      ]
    ]
  );
  
}

// Define the document content
const docDefinition = {
    pageSize: 'A4',  // Set the page size to A4
    pageMargins: [40, 10, 10, 30],
    pageOrientation: 'landscape',
    content: [
        { text: getRequestShifts[0].inst_name, fontSize: 16, bold: true, margin: [0, 30, 0, 10] },
        { text: "Request ID: " + getRequestShifts[0].request_id, fontSize: 12, semibold: true, margin: [0, 5, 0, 10] },
        { text: "Task Name: " + getRequestShifts[0].task_name, fontSize: 12, semibold: true, margin: [0, 0, 0, 10] },
        { text: "Task Description: " + getRequestShifts[0].task_name, fontSize: 12, semibold: true, margin: [0, 0, 0, 10] },
        { text: "Days: " + request_data[0].task_days, fontSize: 12, semibold: true, margin: [0, 0, 0, 10] },
        { text: "Frequency: " + request_data[0].task_frequency, fontSize: 12, semibold: true, margin: [0, 0, 0, 10] },
        { text: "Workers: " + request_data[0].task_workers, fontSize: 12, semibold: true, margin: [0, 0, 0, 10] },
        { text: "Hours/Day: " + request_data[0].hours_per_day, fontSize: 12, semibold: true, margin: [0, 0, 0, 10] },
        { text: "Hourly Rates: " + request_data[0].hourly_rates + " USD", fontSize: 12, semibold: true, margin: [0, 0, 0, 10] },
        { text: "Assigned Shifts", fontSize: 16, bold: true, margin: [0, 20, 0, 10] },
        
        {
            table: {
                headerRows: 1,  // Specify that the first row is the header
                widths: ['5%', '25%', '35%', '30%'],  // Full width for the table columns (proportional)
                body: tableBody  // Insert the dynamically generated table rows here
            }
        }
    ]
};

// Create the PDF document
const pdfDoc = printer.createPdfKitDocument(docDefinition);

// Set the response headers to download the PDF
res.setHeader('Content-Type', 'application/pdf');
res.setHeader('Content-Disposition', `attachment; filename=${getRequestShifts[0].request_id}.pdf`);

// Pipe the PDF document directly to the response
pdfDoc.pipe(res);
pdfDoc.end();
});

// Assign shifts form
router.get("/task/assign/shift/(:request_id)", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let request_id = req.params.request_id;
      console.log("Request ID222:" + request_id)
      let whereArgs = {
        request_id: request_id,
      };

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
      let request_data = await sqlQueries.getActivePersonnelRequests(whereArgs);
      console.log(request_data);
      
      let day_dates = await processDays(request_data);

      let task_data = {
        request_id: request_data[0].request_id,
        inst_id: request_data[0].inst_id,
        inst_name: request_data[0].name,
        task_name: request_data[0].task_name,
        task_desc: request_data[0].task_desc,
        task_hrs: request_data[0].hours_per_day,
        task_days: day_dates,
        employees: employees,
      };

      res.render("layout/shared_templates/a_dashboard", {
        template: "../admin_views/tasks/assign_shifts",
        user_data: req.session.user,
        task_info: task_data,
        moment: moment,
      });
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});


//Save shift assignment
router.post("/shift/assign", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      const {
        inst_id,
        request_id,
        task_name,
        task_desc,
        employee,
        shift_sup,
        days,
        start_time,
        end_time,
        hourly_rates,
        frequency,
      } = req.body;
      let shift_emp = employee;
      let shift_status = "Pending";
      let assigned_at = moment().format("YYYY-MM-DD H:mm:ss");
      let assigned_by = req.session.user.employee_id;
      let success = true;
      let shift_conflicts = [];

      if (employee === "open") {
        shift_emp = "";
        shift_status = "Open";
      } else {
        let notification_data = {
          emp_id: shift_emp,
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

      }

      

      for (let i = 0; i < days.length; i++) {
        let shift_start = moment(days[i] + " " + start_time).format("YYYY-MM-DD H:mm:ss");
        let shift_end = moment(days[i] + " " + end_time).format("YYYY-MM-DD H:mm:ss");
        let getShifts = await sqlQueries.checkShiftsAtInterval(shift_start, shift_end, shift_emp);

        if (getShifts.length){
          for(let j=0; j<getShifts.length; j++) {
            shift_conflicts.push(moment(getShifts[j].start_time).format("YYYY-MM-DD H:mm:ss") + " - " + moment(getShifts[j].end_time).format("YYYY-MM-DD H:mm:ss"));
          }

          console.log(shift_conflicts);
        }else {
        let shift_id =
          "SHIFT" +
          moment().format("YYYYMMDDHmmss") +
          ((parseInt(crypto.randomBytes(2).toString("hex"), 16) % 9000) + 1000);

        let insert_values = {
          shift_id: shift_id,
          request_id: request_id,
          inst_id: inst_id,
          supervisor_id: shift_sup,
          emp_id: shift_emp,
          task_name: task_name,
          task_description: task_desc,
          start_time: shift_start,
          end_time: shift_end,
          frequency: frequency,
          rates: hourly_rates,
          status: shift_status,
          assigned_at: assigned_at,
          assigned_by: assigned_by,
        };

        let request_status = await sqlQueries.tableInsert(
          "shifts",
          insert_values
        );

        if (request_status) {
          if (shift_status != "Open") {
            let getEmpEmail = await sqlQueries.fetchData(
              "employees",
              ["user_id", "email"],
              { employee_id: shift_emp }
            );
            let getInstName = await sqlQueries.fetchData(
              "institutions",
              ["name"],
              { inst_id: inst_id }
            );
            let emp_email = getEmpEmail[0].email;
            let user_id = getEmpEmail[0].user_id;
            let inst_name = getInstName[0].name;

             //Send new shift email
            let email_message = `You have been assigned a new shift at ${inst_name} <br>
            Task: <strong>${task_name} </strong> <br>
            Task Description: ${task_desc}<br>
            Start time: ${shift_start}<br>
            End time: ${shift_end}<br>`;

            sendMail.newShift(email_message, emp_email);
            
            //Send new shift notification
            pushService.getUserToken(
              { user_id: user_id },
              "New Shift",
              "You have been assigned a new shift. Check your shifts",
              "notification"
            );
            
          }
        } else {
          success = false;
        }
      }

      }

      if (success) {
        if(shift_conflicts.length) {
        let shift_times = shift_conflicts.join(', ');
          req.flash(
            "error",
            `&nbsp &nbsp Employee has other shifts at ${shift_times}`
          );
        } else{
          req.flash("success", "&nbsp &nbsp  Shift assigned successfully");
        }
       
      } else {
        req.flash(
          "error",
          "&nbsp &nbsp Asigning shift failed. Try again later"
        );
      }

      res.redirect("/admin/shifts/view");
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

// Cancel Shift
router.get("/shift/cancel/(:shift_id)", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let shift_id = req.params.shift_id;
      let employee_id = req.session.user.employee_id;
      let date_modified = moment().format("YYYY-MM-DD H:mm:ss");

      let whereArgs = {
        shift_id: shift_id,
      };

      let update_data = {
        status: "Canceled",
        modification: "Shift Canceled",
        date_modified: date_modified,
        modified_by: employee_id,
      };

      let request_status = await sqlQueries.updateTable(
        "shifts",
        whereArgs,
        update_data
      );

      if (request_status) {
        req.flash("success", "&nbsp &nbsp  Shift Canceled successfully");
      } else {
        req.flash(
          "error",
          "&nbsp &nbsp Cancelling shift failed. Try again later"
        );
      }

      res.redirect("/admin/shifts/view");
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

// View Asigned Shifts
router.get("/shifts/view", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let whereArgs = {
        1: 1,
      };

      let shift_data = await sqlQueries.getAllShifts(whereArgs);

      res.render("layout/shared_templates/a_dashboard", {
        template: "../admin_views/shifts/view_all",
        user_data: req.session.user,
        shift_data: shift_data,
        moment: moment,
      });
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

// View User Shifts
router.get("/user/shifts/view/(:empID)", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let emp_id = req.params.empID;
      let whereArgs = {
       emp_id: emp_id,
      };

      let shift_data = await sqlQueries.getAllShifts(whereArgs);

      res.render("layout/shared_templates/a_dashboard", {
        template: "../admin_views/shifts/view_all",
        user_data: req.session.user,
        shift_data: shift_data,
        moment: moment,
      });
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

// View institution Shifts
router.get("/institution/shifts/view", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let whereArgs = {
        "st.inst_id": req.session.user.inst_id,
      };

      let shift_data = await sqlQueries.getAllShifts(whereArgs);

      res.render("layout/shared_templates/a_dashboard", {
        template: "../admin_views/shifts/view_all",
        user_data: req.session.user,
        shift_data: shift_data,
        moment: moment,
      });
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

// View open Shifts
router.get("/shifts/view/open", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let whereArgs = {
        status: "Pending",
        request_status: "Pending"
      };

      let shift_data = await sqlQueries.getAllShifts(whereArgs);

      res.render("layout/shared_templates/a_dashboard", {
        template: "../admin_views/shifts/requests",
        user_data: req.session.user,
        shift_data: shift_data,
        moment: moment,
      });
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});


// Shift Request approve
router.get("/shift/request/approve/(:shift_id)", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let shift_id = req.params.shift_id;
      let employee_id = req.session.user.employee_id;
      let date_modified = moment().format("YYYY-MM-DD H:mm:ss");

      let emp_id = await sqlQueries.fetchData("shifts", ['emp_id'], {shift_id: shift_id} );
      let emp_email = await sqlQueries.fetchData("employees", ['user_id','email'], {employee_id: emp_id[0].emp_id} );

      let whereArgs = {
        shift_id: shift_id,
      };

      let update_data = {
        request_status: "Approved",
        modification: "Shift Request Approved",
        date_modified: date_modified,
        modified_by: employee_id,
      };

      let request_status = await sqlQueries.updateTable(
        "shifts",
        whereArgs,
        update_data
      );

      if (request_status) {
        let notification_data = {
          emp_id: emp_id[0].emp_id,
          item_type: "shift",
          message: `Request for shift ID: ${shift_id} has been approved.`,
          sender: "System",
          sender_email: "System",
          read_status: "Not Read",
          date_sent: date_modified,
          date_modified: date_modified,
        };

        let add_notification = await sqlQueries.tableInsert(
          "notifications",
          notification_data
        );

        //Send email notification
        sendMail.shiftRequestResponse( 
          `Request for shift ID: ${shift_id} has been approved.`,
           emp_email[0].email 
          );
        
        //Send push notification
        pushService.getUserToken(
          {user_id: emp_email[0].user_id},
          "Shift Request",
          `Request for shift ID: ${shift_id} has been approved.`,
          "notification"
          );

        req.flash("success", "&nbsp &nbsp  Shift Request Approved");
      } else {
        req.flash(
          "error",
          "&nbsp &nbsp Request approval failed. Try again later"
        );
      }

      res.redirect("/admin/shifts/view");
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

//Decline shift request
router.get("/shift/request/decline/(:shift_id)", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let shift_id = req.params.shift_id;
      let employee_id = req.session.user.employee_id;
      let date_modified = moment().format("YYYY-MM-DD H:mm:ss");
      let emp_id = await sqlQueries.fetchData("shifts", ['emp_id'], {shift_id: shift_id} );
      let emp_email = await sqlQueries.fetchData("employees", ['user_id','email'], {employee_id: emp_id[0].emp_id} );

      let whereArgs = {
        shift_id: shift_id,
      };

      let update_data = {
        status: "Open",
        request_status: "Approved",
        modification: "Shift Request Declined",
        date_modified: date_modified,
        modified_by: employee_id,
      };

      let request_status = await sqlQueries.updateTable(
        "shifts",
        whereArgs,
        update_data
      );

      if (request_status) {
        let notification_data = {
          emp_id: emp_id[0].emp_id,
          item_type: "shift",
          message: `Request for shift ID: ${shift_id} has been declined.`,
          sender: "System",
          sender_email: "System",
          read_status: "Not Read",
          date_sent: date_modified,
          date_modified: date_modified,
        };

        let add_notification = await sqlQueries.tableInsert(
          "notifications",
          notification_data
        );

        //Send request declined email
        let response_mail = sendMail.shiftRequestResponse( 
          `Request for shift ID: ${shift_id} has been declined.`,
           emp_email[0].email 
          );

        //Send push notification
        pushService.getUserToken(
          {user_id: emp_email[0].user_id},
          "Shift Request",
          `Request for shift ID: ${shift_id} has been declined.`,
          "notification"
          );

        req.flash("success", "&nbsp &nbsp  Shift Request Declined");
      } else {
        req.flash(
          "error",
          "&nbsp &nbsp Request not declined. Try again later"
        );
      }

      res.redirect("/admin/shifts/view");
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

// View Completed Shifts
router.get("/shifts/view/completed", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let whereArgs = {
        status: "Completed",
      };

      let shift_data = await sqlQueries.getAllShifts(whereArgs);

      res.render("layout/shared_templates/a_dashboard", {
        template: "../admin_views/shifts/view_all",
        user_data: req.session.user,
        shift_data: shift_data,
        moment: moment,
      });
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

// View completed shifts at institution
router.get("/institution/shifts/completed", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let whereArgs = {
        status: "Completed",
        "st.inst_id": req.session.user.inst_id,
      };

      let shift_data = await sqlQueries.getAllShifts(whereArgs);

      res.render("layout/shared_templates/a_dashboard", {
        template: "../admin_views/shifts/view_all",
        user_data: req.session.user,
        shift_data: shift_data,
        moment: moment,
      });
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

// View Declined Shifts
router.get("/shifts/view/declined", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let whereArgs = {
        status: "Declined",
      };

      let shift_data = await sqlQueries.getAllShifts(whereArgs);

      console.log(shift_data);

      res.render("layout/shared_templates/a_dashboard", {
        template: "../admin_views/shifts/view_all",
        user_data: req.session.user,
        shift_data: shift_data,
        moment: moment,
      });
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

// Edit shift details
router.get("/shift/edit/(:shiftID)", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let shift_id = req.params.shiftID;
      let whereArgs = {
        shift_id: shift_id,
      };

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
      let shift_data = await sqlQueries.getAllShifts(whereArgs);

      let shift = {
        shift_data: shift_data,
        employees: employees,
      };

      console.log("Shift Data: ", shift);

      res.render("layout/shared_templates/a_dashboard", {
        template: "../admin_views/shifts/swap_shift",
        user_data: req.session.user,
        shift: shift,
        moment: moment,
      });
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

// Update shift details
router.post("/shift/update", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      const {
        shift_id,
        shift_date,
        employee,
        shift_sup,
        start_time,
        end_time,
        hourly_rates,
        frequency,
      } = req.body;

      let shift_emp = employee;
      let shift_status = "Pending";

      if (employee === "none") {
        shift_emp = "";
        shift_status = "Open";
      }
      let modified_at = moment().format("YYYY-MM-DD H:mm:ss");
      let modified_by = req.session.user.employee_id;
      let whereArgs = { shift_id: shift_id };

      let update_data = {
        supervisor_id: shift_sup,
        emp_id: shift_emp,
        start_time: shift_date + " " + start_time + ":00",
        end_time: shift_date + " " + end_time + ":00",
        frequency: frequency,
        rates: hourly_rates,
        status: shift_status,
        modification: "Shift data updated",
        date_modified: modified_at,
        modified_by: modified_by,
      };

      console.log(update_data);

      let request_status = sqlQueries.updateTable(
        "shifts",
        whereArgs,
        update_data
      );

      if (request_status) {
        req.flash("success", "&nbsp &nbsp  Shift updated successfully");
      } else {
        req.flash(
          "error",
          "&nbsp &nbsp Updating shift failed. Try again later"
        );
      }

      res.redirect("/admin/shifts/view");
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

//Admin shift clock in form
router.get("/shift/clockin/form/(:shiftID)", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let shift_id = req.params.shiftID;

      res.render("layout/shared_templates/a_dashboard", {
        template: "../admin_views/shifts/clock_in",
        user_data: req.session.user,
        shift_id: shift_id,
      });
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

// Update shift clock in time
router.post("/shift/clockin", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      const { shift_id, shift_date, clockin_time, reason } = req.body;

      let modified_at = moment().format("YYYY-MM-DD H:mm:ss");
      let modified_by = req.session.user.employee_id;
      let whereArgs = { shift_id: shift_id };

      let update_data = {
        clock_in: shift_date + " " + clockin_time + ":00",
        status: "Ongoing",
        clocked_in_by: modified_by,
        clockin_comments: reason,
        modification: "Admin shift clock-in",
        date_modified: modified_at,
        modified_by: modified_by,
      };

      let request_status = sqlQueries.updateTable(
        "shifts",
        whereArgs,
        update_data
      );

      if (request_status) {
        req.flash("success", "&nbsp &nbsp  Shift Clock-in  successful");
      } else {
        req.flash(
          "error",
          "&nbsp &nbsp Shift Clock-in failed. Try again later"
        );
      }

      res.redirect("/admin/shifts/view");
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

//Admin shift clock out form
router.get("/shift/clockout/form/(:shiftID)", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let shift_id = req.params.shiftID;

      res.render("layout/shared_templates/a_dashboard", {
        template: "../admin_views/shifts/clock_out",
        user_data: req.session.user,
        shift_id: shift_id,
      });
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

// Update shift clock out time
router.post("/shift/clockout", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      const { shift_id, shift_date, clockout_time, reason } = req.body;

      let modified_at = moment().format("YYYY-MM-DD H:mm:ss");
      let modified_by = req.session.user.employee_id;
      let whereArgs = { shift_id: shift_id };

      let update_data = {
        clock_out: shift_date + " " + clockout_time + ":00",
        status: "Completed",
        clocked_out_by: modified_by,
        clockout_comments: reason,
        modification: "Admin shift clock-out",
        date_modified: modified_at,
        modified_by: modified_by,
      };

      let request_status = sqlQueries.updateTable(
        "shifts",
        whereArgs,
        update_data
      );

      let newShift = await createShift(shift_id, shift_date, req);

      if (request_status) {
        req.flash("success", "&nbsp &nbsp  Shift Clock-out  successful");
      } else {
        req.flash(
          "error",
          "&nbsp &nbsp Shift Clock-out failed. Try again later"
        );
      }

      res.redirect("/admin/shifts/view");
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

// Approve shift worked hours
router.get("/shift/approve/(:shift_Id)", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let shift_id = req.params.shift_Id;
      let pay_id =
        "PMNT" +
        moment().format("YYYYMMDDHmmss") +
        ((parseInt(crypto.randomBytes(2).toString("hex"), 16) % 9000) + 1000);
      let modification = "Shift verification";
      let approval_status = "Approved";
      let modified_at = moment().format("YYYY-MM-DD H:mm:ss");
      let modified_by = req.session.user.employee_id;
      let whereArgs = { shift_id: shift_id };

      let update_data = {
        approval_status: approval_status,
        modification: modification,
        date_modified: modified_at,
        modified_by: modified_by,
      };

      let request_status = await sqlQueries.updateTable(
        "shifts",
        whereArgs,
        update_data
      );

      let shift_data = await sqlQueries.getShiftPay(whereArgs);
      let insert_values = {
        pay_id: pay_id,
        inst_id: shift_data[0].inst_id,
        request_id: shift_data[0].request_id,
        shift_id: shift_data[0].shift_id,
        emp_id: shift_data[0].emp_id,
        paid_rates: shift_data[0].paid_rates,
        request_rates: shift_data[0].request_rates,
        clock_in: moment(shift_data[0].clock_in).format("YYYY-MM-DD H:mm:ss"),
        clock_out: moment(shift_data[0].clock_out).format("YYYY-MM-DD H:mm:ss"),
        hours_worked: shift_data[0].hours_worked,
        emp_paid: shift_data[0].emp_paid,
        inst_paid: shift_data[0].inst_paid,
        total_earned: shift_data[0].total_earned,
        date_approved: modified_at,
        approved_by: modified_by,
      };

      console.log(insert_values);

      let pay_insert = await sqlQueries.tableInsert(
        "shift_payments",
        insert_values
      );

      if (request_status && pay_insert) {
        req.flash("success", "&nbsp &nbsp  Shift verification  successful");
      } else {
        req.flash(
          "error",
          "&nbsp &nbsp Shift verification failed. Try again later"
        );
      }

      res.redirect("/admin/shifts/view/completed");
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

// Dispute shift worked hours
router.get("/shift/decline/(:shift_Id)", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let shift_id = req.params.shift_Id;
      let modification = "Shift verification";
      let approval_status = "Declined";
      let modified_at = moment().format("YYYY-MM-DD H:mm:ss");
      let modified_by = req.session.user.employee_id;
      let whereArgs = { shift_id: shift_id };

      let update_data = {
        approval_status: approval_status,
        modification: modification,
        date_modified: modified_at,
        modified_by: modified_by,
      };

      let request_status = sqlQueries.updateTable(
        "shifts",
        whereArgs,
        update_data
      );

      if (request_status) {
        req.flash(
          "success",
          "&nbsp &nbsp  Shift verification declined successfully"
        );
      } else {
        req.flash(
          "error",
          "&nbsp &nbsp Shift verification decline failed. Try again later"
        );
      }

      res.redirect("/admin/shifts/view/completed");
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

//View Shift Vehicles
router.get("/shift/vehicles", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let vehicle_cols = [
        "shift_id",
        "emp_id",
        "emp_name",
        "vehicle_reg",
        "start_mileage",
        "end_mileage",
        "start_comments",
        "end_comments",
        "start_time",
        "end_time",
        "assignment_status",
        "driver_name",
        "date_used",
      ];
      const whereArgs = { 1: 1 };
      const vehicle_data = await sqlQueries.fetchData(
        "shift_vehicles",
        vehicle_cols,
        whereArgs
      );

      res.render("layout/shared_templates/a_dashboard", {
        template: "../admin_views/shifts/vehicles",
        user_data: req.session.user,
        vehicle_data: vehicle_data,
        moment: moment,
      });
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

// Get institution Dashboard
router.get("/idashboard", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      const inst_id = req.session.user.inst_id;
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

      let whereArgs = { "sp.inst_id": inst_id };
      let dates = [fromDateTime, toDateTime];

      const invoice_data = await sqlQueries.getInvoiceData(dates, whereArgs);

      res.render("layout/shared_templates/a_dashboard", {
        template: "../admin_views/institution/dashboard",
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

// Get dashboard data between dates
router.post("/worked/hours", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      const inst_id = req.session.user.inst_id;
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

      let whereArgs = { "sp.inst_id": inst_id };
      let dates = [fromDateTime, toDateTime];

      const invoice_data = await sqlQueries.getInvoiceData(dates, whereArgs);
      console.log(invoice_data);

      res.render("layout/shared_templates/a_dashboard", {
        template: "../admin_views/institution/dashboard",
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

//Admin Dashboard
router.get("/dashboard", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      const inst_id = req.session.user.inst_id;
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

      let whereArgs = { 1: 1 };
      let dates = [fromDateTime, toDateTime];

      const invoice_data = await sqlQueries.getInvoiceData(dates, whereArgs);

      let inst_cols = ["COUNT(inst_id) AS inst_no"];
      const instArgs = { inst_status: "Active" };
      const inst_data = await sqlQueries.fetchData(
        "institutions",
        inst_cols,
        instArgs
      );

      let active_employees = await sqlQueries.getActiveEmployees();

      res.render("layout/shared_templates/a_dashboard", {
        template: "../admin_views/dashboard",
        user_data: req.session.user,
        invoice_data: invoice_data,
        invoice_dates: invoice_dates,
        inst_data: inst_data,
        emp_data: active_employees,
      });
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

// Get admin dashboard data between dates
router.post("/employee/hours", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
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

      let whereArgs = { 1: 1 };
      let dates = [fromDateTime, toDateTime];

      const invoice_data = await sqlQueries.getInvoiceData(dates, whereArgs);
      console.log(invoice_data);

      let inst_cols = ["COUNT(inst_id) AS inst_no"];
      const instArgs = { inst_status: "Active" };
      const inst_data = await sqlQueries.fetchData(
        "institutions",
        inst_cols,
        instArgs
      );

      let active_employees = await sqlQueries.getActiveEmployees();

      res.render("layout/shared_templates/a_dashboard", {
        template: "../admin_views/dashboard",
        user_data: req.session.user,
        invoice_data: invoice_data,
        invoice_dates: invoice_dates,
        inst_data: inst_data,
        emp_data: active_employees,
      });
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

//////////////////////////////////////////////////////////// PAYMENTS//////////////////////////////////////////////////////

// View shift payments
router.get("/shifts/payments", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let whereArgs = {
        1: 1,
      };

      let shift_data = await sqlQueries.getShiftPayments(whereArgs);

      console.log(shift_data);

      res.render("layout/shared_templates/a_dashboard", {
        template: "../admin_views/payments/shifts/payments",
        user_data: req.session.user,
        shift_data: shift_data,
        moment: moment,
      });
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

//Select institution to invoice
router.get("/institution/select", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let inst_cols = ["inst_id", "name"];

      let whereArgs = { 1: 1 };

      let institutions = await sqlQueries.fetchData(
        "institutions",
        inst_cols,
        whereArgs
      );

      res.render("layout/shared_templates/a_dashboard", {
        template: "../admin_views/payments/invoices/inst_select",
        user_data: req.session.user,
        institutions: institutions,
      });
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

// Select invoice date range
router.post("/invoice/dates", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let inst_id = req.body.inst_id;

      let whereArgs = {
        inst_id: inst_id,
      };

      const invoice_date = await sqlQueries.getLastInvoiceDate(
        "company_invoices",
        whereArgs
      );

      if (invoice_date.invoice_date == "") {
        req.flash("error", " &nbsp; No shift worked in that institution.");
      }

      res.render("layout/shared_templates/a_dashboard", {
        template: "../admin_views/payments/invoices/invoice_dates",
        user_data: req.session.user,
        invoice_date: invoice_date.invoice_date,
        inst_id: inst_id,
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
      const { inst_id, s_date, e_date } = req.body;

      const fromDateTime = moment(s_date + " 00:00:00").format(
        "YYYY-MM-DD H:mm:ss"
      );
      const toDateTime = moment(e_date + " 23:59:59").format(
        "YYYY-MM-DD H:mm:ss"
      );

      let invoice_dates = {
        fromDate: s_date,
        toDate: e_date,
        fromDateTime: fromDateTime,
        toDateTime: toDateTime,
      };

      let whereArgs = { "sp.inst_id": inst_id };
      let dates = [fromDateTime, toDateTime];

      const invoice_data = await sqlQueries.getInvoiceData(dates, whereArgs);

      if (invoice_data[0].total_shifts > 0) {
        res.render("layout/shared_templates/a_dashboard", {
          template: "../admin_views/payments/invoices/work_summary",
          user_data: req.session.user,
          invoice_data: invoice_data,
          invoice_dates: invoice_dates,
        });
      } else {
        req.flash("error", " &nbsp; No shift worked in that institution.");
        res.render("layout/shared_templates/a_dashboard", {
          template: "../admin_views/payments/invoices/invoice_dates",
          user_data: req.session.user,
          invoice_date: s_date,
          inst_id: inst_id,
        });
      }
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
      let { inst_id, from_date, to_date, inv_amount, inv_hours } = req.body;
      let invoice_no =
        "INV-" +
        moment().format("YYYYMMDD") +
        ((parseInt(crypto.randomBytes(2).toString("hex"), 16) % 9000) + 1000);

      const date_created = moment().format("YYYY-MM-DD H:mm:ss");
      let created_by = req.session.user.employee_id;

      let insert_values = {
        inst_id: inst_id,
        invoice_no: invoice_no,
        from_date: from_date,
        to_date: to_date,
        inv_amount: inv_amount,
        inv_hours: inv_hours,
        date_created: date_created,
        created_by: created_by,
        inv_status: "Pending",
        date_modified: date_created,
      };

      let request_status = await sqlQueries.tableInsert(
        "company_invoices",
        insert_values
      );
      res.redirect("/admin/invoice/view/" + invoice_no);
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

      const profile_cols = [
        "company_name",
        "company_phone",
        "company_email",
        "company_address",
        "company_logo",
      ];

      const invoice_cols = [
        "inst_id",
        "invoice_no",
        "from_date",
        "to_date",
        "inv_amount",
        "inv_hours",
        "date_created",
        "inv_status",
      ];

      const inst_cols = ["name", "email", "phone", "address"];

      const whereArgs = { company_id: "CPN0001" };
      const company_address = await sqlQueries.fetchData(
        "company_profile",
        profile_cols,
        whereArgs
      );

      const invoiceArgs = { invoice_no: invoice_no };
      const invoice_data = await sqlQueries.fetchData(
        "company_invoices",
        invoice_cols,
        invoiceArgs
      );

      const instArgs = { inst_id: invoice_data[0].inst_id };
      const inst_data = await sqlQueries.fetchData(
        "institutions",
        inst_cols,
        instArgs
      );

      res.render("layout/shared_templates/a_dashboard", {
        template: "../admin_views/payments/invoices/invoice",
        user_data: req.session.user,
        moment: moment,
        inst_data: inst_data,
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
      const invoiceArgs = { 1: 1 };
      const invoice_data = await sqlQueries.getSentInvoices(invoiceArgs);

      console.log(invoice_data);

      res.render("layout/shared_templates/a_dashboard", {
        template: "../admin_views/payments/invoices/invoice_list",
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

// View institution received invoices
router.get("/invoices/received/(:instID)", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let inst_id = req.params.instID;
      const invoiceArgs = { "cp.inst_id": inst_id };
      const invoice_data = await sqlQueries.getSentInvoices(invoiceArgs);

      console.log(invoice_data);

      res.render("layout/shared_templates/a_dashboard", {
        template: "../admin_views/payments/invoices/invoice_list",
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

//Mark invoice form
router.get("/invoice/pay/(:invNo)", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let invoice_no = req.params.invNo;

      res.render("layout/shared_templates/a_dashboard", {
        template: "../admin_views/payments/invoices/mark_paid",
        user_data: req.session.user,
        invoice_no: invoice_no,
      });
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

// Mark invoice as paid
router.post("/invoice/paid", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let { invoice_no, comments } = req.body;
      let inst_id = req.session.user.inst_id;
      let update_data = {
        inv_status: "Paid",
        approval_comments: comments,
      };

      let whereArgs = {
        invoice_no: invoice_no,
      };

      let request_status = await sqlQueries.updateTable(
        "company_invoices",
        whereArgs,
        update_data
      );

      if (request_status) {
        req.flash(
          "success",
          "&nbsp &nbsp  Invoice marked as paid successfully"
        );
      } else {
        req.flash(
          "error",
          "&nbsp &nbsp Invoice status update failed. Try again later"
        );
      }

      res.redirect(`/admin/invoices/received/${inst_id}`);
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

//Employee invoices view
router.get("/employee/invoices", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      const invoiceArgs = { 1:1};
      const invoice_data = await sqlQueries.getEmployeeInvoices(invoiceArgs);

      console.log(invoice_data);

      res.render("layout/shared_templates/a_dashboard", {
        template: "../admin_views/payments/invoices/employees",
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

//Mark employee invoice form
router.get("/inv/pay/(:invNo)", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let invoice_no = req.params.invNo;

      res.render("layout/shared_templates/a_dashboard", {
        template: "../admin_views/payments/invoices/employee_pay",
        user_data: req.session.user,
        invoice_no: invoice_no,
      });
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

// Mark employee invoice as paid
router.post("/inv/paid", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let { invoice_no, comments } = req.body;
      let inst_id = req.session.user.inst_id;
      let update_data = {
        inv_status: "Paid",
        approval_comments: comments,
      };

      let whereArgs = {
        invoice_no: invoice_no,
      };

      let request_status = await sqlQueries.updateTable(
        "invoices",
        whereArgs,
        update_data
      );

      if (request_status) {
        req.flash(
          "success",
          "&nbsp &nbsp  Invoice marked as paid successfully"
        );
      } else {
        req.flash(
          "error",
          "&nbsp &nbsp Invoice status update failed. Try again later"
        );
      }

      res.redirect(`/admin/employee/invoices`);
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});


//////////////////////////////////////////////////////////// SETTINGS//////////////////////////////////////////////////////

// Settings form
router.get("/settings/form", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let settings = {};

      let setting_cols = [
        "clockin_bfr",
        "clockin_aftr",
        "clockout_aftr",
        "payment_time",
        "min_payment",
      ];

      const whereArgs = { 1: 1 };
      const settings_data = await sqlQueries.fetchData(
        "system_settings",
        setting_cols,
        whereArgs
      );

      if (settings_data.length) {
        settings = {
          clockin_bfr: settings_data[0].clockin_bfr,
          clockin_aftr: settings_data[0].clockin_aftr,
          clockout_aftr: settings_data[0].clockout_aftr,
          payment_time: settings_data[0].payment_time,
          min_payment: settings_data[0].min_payment,
          tb_values: true,
        };
      } else {
        settings = {
          clockin_bfr: "",
          clockin_aftr: "",
          clockout_aftr: "",
          payment_time: "",
          min_payment: "",
          tb_values: false,
        };
      }

      res.render("layout/shared_templates/a_dashboard", {
        template: "../admin_views/settings/system",
        user_data: req.session.user,
        settings: settings,
      });
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

// Save settings
router.post("/settings/save", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      const {
        clockin_bfr,
        clockin_aftr,
        clockout_aftr,
        payment_time,
        min_payment,
        tb_values,
      } = req.body;

      console.log(tb_values);

      let modified_at = moment().format("YYYY-MM-DD H:mm:ss");
      let modified_by = req.session.user.employee_id;
      let request_status = false;

      if (tb_values === "true") {
        let whereArgs = { 1: 1 };
        let update_data = {
          clockin_bfr: clockin_bfr,
          clockin_aftr: clockin_aftr,
          clockout_aftr: clockout_aftr,
          payment_time: payment_time,
          min_payment: min_payment,
          date_modified: modified_at,
          modified_by: modified_by,
        };

        request_status = sqlQueries.updateTable(
          "system_settings",
          whereArgs,
          update_data
        );
      } else {
        let insert_values = {
          clockin_bfr: clockin_bfr,
          clockin_aftr: clockin_aftr,
          clockout_aftr: clockout_aftr,
          payment_time: payment_time,
          min_payment: min_payment,
          date_modified: modified_at,
          modified_by: modified_by,
        };

        request_status = await sqlQueries.tableInsert(
          "system_settings",
          insert_values
        );
      }

      if (request_status) {
        req.flash("success", "&nbsp &nbsp  Settings saved successfully");
      } else {
        req.flash(
          "error",
          "&nbsp &nbsp Saving settings failed. Try again later"
        );
      }

      res.redirect("/admin/settings/form");
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

//////////////////////////////////////////////////////////// Taxes//////////////////////////////////////////////////////

// Tax tier form
router.get("/tax/form", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      tax_settings = {
        tier_id: "",
        tier_number: "",
        tax_rate: "",
        single_lower: "",
        single_upper: "",
        married_lower: "",
        married_upper: "",
        head_lower: "",
        head_upper: "",
        tb_values: false,
      };

      res.render("layout/shared_templates/a_dashboard", {
        template: "../admin_views/payments/taxes/brackets",
        user_data: req.session.user,
        tax_settings: tax_settings,
      });
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

// Tax tier edit form
router.get("/tax/form/(:tierID)", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let tier_id = req.params.tierID;
      let tax_settings = {};

      let setting_cols = [
        "id",
        "tier_number",
        "tax_rate",
        "single_lower",
        "single_upper",
        "married_lower",
        "married_upper",
        "head_lower",
        "head_upper",
      ];

      const whereArgs = { id: tier_id };
      const settings_data = await sqlQueries.fetchData(
        "tax_tiers",
        setting_cols,
        whereArgs
      );

      tax_settings = {
        tier_id: settings_data[0].id,
        tier_number: settings_data[0].tier_number,
        tax_rate: settings_data[0].tax_rate,
        single_lower: settings_data[0].single_lower,
        single_upper: settings_data[0].single_upper,
        married_lower: settings_data[0].married_lower,
        married_upper: settings_data[0].married_upper,
        head_lower: settings_data[0].head_lower,
        head_upper: settings_data[0].head_upper,
        tb_values: true,
      };

      res.render("layout/shared_templates/a_dashboard", {
        template: "../admin_views/payments/taxes/brackets",
        user_data: req.session.user,
        tax_settings: tax_settings,
      });
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

// Save tax tier
router.post("/tax/save", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      const {
        tier_id,
        tier_number,
        tax_rate,
        single_lower,
        single_upper,
        married_lower,
        married_upper,
        head_lower,
        head_upper,
        tb_values,
      } = req.body;

      let created_at = moment().format("YYYY-MM-DD H:mm:ss");
      let created_by = req.session.user.employee_id;
      let request_status = false;

      let tier_data = {
        tier_number: tier_number,
        tax_rate: tax_rate,
        single_lower: single_lower,
        single_upper: single_upper,
        married_lower: married_lower,
        married_upper: married_upper,
        head_lower: head_lower,
        head_upper: head_upper,
        created_at: created_at,
        created_by: created_by,
      };

      if (tb_values === "true") {
        let whereArgs = { id: tier_id };

        request_status = sqlQueries.updateTable(
          "tax_tiers",
          whereArgs,
          tier_data
        );
      } else {
        request_status = await sqlQueries.tableInsert("tax_tiers", tier_data);
      }

      if (request_status) {
        req.flash("success", "&nbsp &nbsp  Tax tier saved successfully");
      } else {
        req.flash(
          "error",
          "&nbsp &nbsp Saving tax tier failed. Try again later"
        );
      }

      res.redirect("/admin/tax/view");
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

// View tax tiers
// Tax tier edit form
router.get("/tax/view", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let tier_cols = [
        "id",
        "tier_number",
        "tax_rate",
        "single_lower",
        "single_upper",
        "married_lower",
        "married_upper",
        "head_lower",
        "head_upper",
        "created_at",
        "created_by",
      ];

      const whereArgs = { 1: 1 };
      const tax_settings = await sqlQueries.fetchData(
        "tax_tiers",
        tier_cols,
        whereArgs
      );

      res.render("layout/shared_templates/a_dashboard", {
        template: "../admin_views/payments/taxes/view_brackets",
        user_data: req.session.user,
        tax_settings: tax_settings,
        moment: moment,
      });
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

// Delete tax tier
router.get("/tax/delete/(:tierID)", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let tier_id = req.params.tierID;

      let whereArgs = {
        id: tier_id,
      };

      let request_status = sqlQueries.deleteFromTable("tax_tiers", whereArgs);

      if (request_status) {
        req.flash("success", "&nbsp &nbsp  Tax tier deleted successfully");
      } else {
        req.flash(
          "error",
          "&nbsp &nbsp Deleting tax tier failed. Try again later"
        );
      }

      res.redirect("/admin/tax/view");
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

// Calculate taxes and save invoice
router.get("/tax/calculation", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let tax_payable = await sqlQueries.calculateTax(3000, "single", 2);
      console.log("Tax Payable", tax_payable);
      res.redirect("/admin/tax/view");
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

//////////////////////////////////////////////////////////// FUNCTIONS//////////////////////////////////////////////////////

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

// Generate user password
async function generatePassword(length) {
  const uppercase = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const lowercase = "abcdefghijklmnopqrstuvwxyz";
  const numbers = "0123456789";
  const special = "!@#$%^&*()_+[]{}|;:,.<>?";

  const allCharacters = uppercase + lowercase + numbers + special;
  let password = "";

  password += uppercase[Math.floor(Math.random() * uppercase.length)];
  password += lowercase[Math.floor(Math.random() * lowercase.length)];
  password += numbers[Math.floor(Math.random() * numbers.length)];
  password += special[Math.floor(Math.random() * special.length)];

  for (let i = password.length; i < length; i++) {
    password += allCharacters[Math.floor(Math.random() * allCharacters.length)];
  }

  password = password
    .split("")
    .sort(() => 0.5 - Math.random())
    .join("");

  return password;
}

//Get date from day of week
async function getDateFromDayofWeek(dayOfWeek, referenceDate) {
  const currentDayOfWeek = moment(referenceDate).day();
  const daysUntilNext = (dayOfWeek + 7 - currentDayOfWeek) % 7 || 0;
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
  let task_days = [];
  if(typeof(request_data[0].task_days) === 'string') {
    task_days = JSON.parse(request_data[0].task_days);
  } else {
    task_days = request_data[0].task_days;
  }

  const promises = task_days.map(async function (day) {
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
