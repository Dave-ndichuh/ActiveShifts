var app = require('./app');
var http = require('http');
const {initializeSocket }= require('./routes/socket');
var server = http.createServer(app);

initializeSocket(server);
server.listen();