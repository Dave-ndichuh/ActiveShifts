const http = require('http');
const querystring = require('querystring');
var nodemailer = require('nodemailer');

//send password reset email
function passwordResetMail(email, token) {
 
    var email = email;
    var token = token;
 
    var mail = nodemailer.createTransport({
        host: "premium211.web-hosting.com",
        Port: 465,
        secure: true, // use TLS
        auth: {
            user: 'accounts@activeshifts.com', 
            pass: 'GA2PwkqJP_cJUVn' 
        }
    });
 
    var mailOptions = {
        from: '"Active Shifts" <accounts@activeshifts.com>',
        to: email,
        subject: 'Password Reset Link - Active Shifts',
        html: '<p>You requested for a password reset, kindly use this <a href="https://operations.activeshifts.com/pass_update?tkn=' + token + '">link</a> to reset your password. <br> <br> If you did not request this, ignore this email. <br> Thanks, <br> Active Shifts</p>'
 
    };
 
    mail.sendMail(mailOptions, function(error, info) {
        if (error) {
            console.log(1);
            console.log("Error",error);
        } else {
            console.log(0);
            console.log("Info",info);
        }
    });
}

//send password new account email
function newAccountMail(email, passwd) {
 
    var email = email;
    var password = passwd;
 
    var mail = nodemailer.createTransport({
        host: "premium211.web-hosting.com",
        Port: 465,
        secure: true, // use TLS
        auth: {
            user: 'accounts@activeshifts.com', 
            pass: 'GA2PwkqJP_cJUVn' 
        }
    });
 
    var mailOptions = {
        from: '"Active Shifts" <accounts@activeshifts.com>',
        to: email,
        subject: 'Account Details - Active Shifts',
        html: `<p>Your account has been created. <br> Username: ${email} <br> Password: ${password}<br> Login Link: <a href="https://operations.activeshifts.com">Active Shifts Login</a> <br> Thank you, <br> Active Shifts</p>`
 
    };
 
    mail.sendMail(mailOptions, function(error, info) {
        if (error) {
            console.log(1)
        } else {
            console.log(0);
        }
    });
}



//send password reset email
function newPasswordMail(email, passwd) {
 
    var email = email;
    var password = passwd;
 
    var mail = nodemailer.createTransport({
        host: "premium211.web-hosting.com",
        Port: 465,
        secure: true, // use TLS
        auth: {
            user: 'accounts@activeshifts.com', 
            pass: 'GA2PwkqJP_cJUVn' 
        }
    });
 
    var mailOptions = {
        from: '"Active Shifts" <accounts@activeshifts.com>',
        to: email,
        subject: 'New Account Password - Active Shifts',
        html: `<p>Your account password has been changed. <br> Username: ${email} <br> New Password: ${password}<br> Login Link: <a href="https://operations.activeshifts.com">Active Shifts Login</a> <br> Thank you, <br> Active Shifts</p>`
 
    };
 
    mail.sendMail(mailOptions, function(error, info) {
       if (error) {
            console.log(1);
            console.log('Error Code: ' + error.code);
		console.log('Error Message: ' + error.message);
        } else {
            console.log(0);
            console.log("Info",info);
        }
    });
}

// Send shift request response emails
function shiftRequestResponse(message, email) {
 
    var mail = nodemailer.createTransport({
        host: "premium211.web-hosting.com",
        Port: 465,
        secure: true, // use TLS
        auth: {
            user: 'shifts@activeshifts.com', 
            pass: 'dd9_PfoL$qdf' 
        }
    });
 
    var mailOptions = {
        from: '"Active Shifts" <shifts@activeshifts.com>',
        to: email,
        subject: 'Shift Request - Active Shifts',
        html: `<p>${message}<br> View shifts: <a href="https://operations.activeshifts.com/shifts/all">My shifts</a> <br> Thank you, <br> Active Shifts</p>`
 
    };
 
    mail.sendMail(mailOptions, function(error, info) {
       if (error) {
            console.log(1);
            console.log('Error Code: ' + error.code);
		console.log('Error Message: ' + error.message);
        } else {
            console.log(0);
        }
    });
}

// New shift email
function newShift(message, email) {
 
    var mail = nodemailer.createTransport({
        host: "premium211.web-hosting.com",
        Port: 465,
        secure: true, // use TLS
        auth: {
            user: 'shifts@activeshifts.com', 
            pass: 'dd9_PfoL$qdf' 
        }
    });
 
    var mailOptions = {
        from: '"Active Shifts" <shifts@activeshifts.com>',
        to: email,
        subject: 'New Shift - Active Shifts',
        html: `<p>${message}<br> View shifts: <a href="https://operations.activeshifts.com/shifts/all">My shifts</a> <br> Thank you, <br> Active Shifts</p>`
 
    };
 
    mail.sendMail(mailOptions, function(error, info) {
       if (error) {
            console.log(1);
            console.log('Error Code: ' + error.code);
		console.log('Error Message: ' + error.message);
        } else {
            console.log(0);
        }
    });
}

//New task request email
function newTaskRequest(message, email) {
 
    var mail = nodemailer.createTransport({
        host: "premium211.web-hosting.com",
        Port: 465,
        secure: true, // use TLS
        auth: {
            user: 'shifts@activeshifts.com', 
            pass: 'dd9_PfoL$qdf' 
        }
    });
 
    var mailOptions = {
        from: '"Active Shifts" <shifts@activeshifts.com>',
        to: email,
        subject: 'New Task Request - Active Shifts',
        html: `<p>${message}<br> View requests: <a href="https://operations.activeshifts.com/admin/personnel/requests/view/all">Task requests</a> <br> Thank you, <br> Active Shifts</p>`
 
    };
 
    mail.sendMail(mailOptions, function(error, info) {
       if (error) {
            console.log(1);
            console.log('Error Code: ' + error.code);
		console.log('Error Message: ' + error.message);
        } else {
            console.log(0);
        }
    });
}

//send mail function
function sendMail(post_data,options){
	const request = http.request(options, (response)=>{
		let chunks_of_data = [];

		response.on('data', (fragments) => {
			chunks_of_data.push(fragments);
		});

		response.on('end', () => {
			let response_body = Buffer.concat(chunks_of_data);
			console.log(response_body.toString());
		});

		response.on('error', (error) => {
			console.log(error);
		});
	});

	request.on('error', (error) => {
		console.log('Error Code: ' + error.code);
		console.log('Error Message: ' + error.message);
	});

	request.write(post_data);
	console.log(post_data);
	request.end();

}


module.exports = { newAccountMail, newPasswordMail, passwordResetMail, shiftRequestResponse, newShift, newTaskRequest};