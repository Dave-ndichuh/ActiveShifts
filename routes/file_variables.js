var express = require('express');
const path = require('path');

const REPORTS_FOLDER = path.join(__dirname, "../uploads", "reports");
const REPORTS_WEB_URL = "https://operations.activeshifts.com/uploads/reports/";


module.exports = {REPORTS_FOLDER, REPORTS_WEB_URL};