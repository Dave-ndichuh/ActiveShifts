var createError = require("http-errors");
var express = require("express");
var session = require('express-session');
var moment = require('moment');
const MySQLStore = require('express-mysql-session')(session);
var bodyParser = require('body-parser');
var path = require("path");
var cookieParser = require("cookie-parser");
var mysql = require('mysql');
var logger = require("morgan");
var flash = require('express-flash');

const cron = require('node-cron');
const fs = require('fs');
const util = require('util');

const logFile = fs.createWriteStream(path.join(__dirname, 'debug.log'), { flags: 'w' });
const logStdout = process.stdout;
const logStderr = process.stderr;

console.log = (d) => {
  logFile.write(util.format(d) + '\n');
  logStdout.write(util.format(d) + '\n');
  logStderr.write(util.format(d) + '\n');
};

const access = fs.createWriteStream(path.join(__dirname, 'stdout.log'), { flags: 'w' });
process.stdout.write = process.stderr.write = access.write.bind(access);

process.on('uncaughtException', (err) => {
    
  console.error((err && err.stack) ? err.stack : err);
});

try {
  // Your application code here
} catch (err) {
  console.error(err);
}

require('dotenv').config();
var indexRouter = require("./routes/index");
var userRouter = require("./routes/users");
var shiftsRouter = require("./routes/shifts");
var adminRouter = require("./routes/admin");
var notificationRouter = require("./routes/notifications");
var chatRouter = require("./routes/chats");


var app = express();

const options = {
  host: 'localhost',
  user: 'actikacg_operator',
  password: 'D3y_tumpxUMdpdr',
  database: 'actikacg_main',
  clearExpired: true,
  checkExpirationInterval: 1800000,
  expiration: 1800000,
  createDatabaseTable: true,
  connectionLimit: 200,
  endConnectionOnClose: true,
  multipleStatements: true,
  charset: 'utf8mb4',
  schema: {
    tableName: 'sessions',
    columnNames: {
      session_id: 'session_id',
      expires: 'expires',
      data: 'data'
    }
  }
};



const connections = mysql.createConnection(options);
const sessionStore = new MySQLStore({}, connections);

app.use(
  session({
    secret: 'secret2021',
    resave: true,
    saveUninitialized:true,
    
    store: sessionStore,      // assigning sessionStore to the session
  })
);

//set time zone
process.env.TZ = 'Africa/Nairobi';



app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// view engine setup
app.set("views", path.join(__dirname, "views"));
app.set("view engine", "ejs");

app.use(logger("dev"));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, "uploads")));
//app.use(express.static('uploads'));

app.use(
  "/script-adminlte",
  express.static(path.join(__dirname, "/node_modules/admin-lte/"))
);

app.use(flash());

app.use("/", indexRouter);
app.use("/users", userRouter);
app.use("/shifts", shiftsRouter);
app.use("/admin", adminRouter);
app.use("/notifications", notificationRouter);
app.use("/chats", chatRouter);

// Catch 404 and forward to error handler
app.use(function(req, res, next) {
  console.log(`404 Error: ${req.method} ${req.url} from IP: ${req.ip}`);
  next(createError(404));
});



app.use((req, res, next) => {
  res.set('Cache-Control', 'no-store')
  next()
})

app.use(function (req, res, next) {
  if (!req.session.user.loggedin) {
    res.header('Cache-Control', 'private, no-cache, no-store, must-revalidate');
    res.header('Expires', '-1');
    res.header('Pragma', 'no-cache');
  }
  next();
});

// error handler
app.use(function (err, req, res, next) {
  // set locals, only providing error in development
  res.locals.message = err.message;
  res.locals.error = req.app.get("env") === "development" ? err : {};

  // render the error page
  res.status(err.status || 500);
  res.render("error");
  
});





module.exports = app;
