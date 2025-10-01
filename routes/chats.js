var express = require("express");
var router = express.Router();
var session = require("express-session");
var connection = require("../lib/db_conn");
var moment = require("moment");
const sqlQueries = require("./queries");
const pushService = require("./ExpoPushService");

//COUNT unread chats
router.get("/count", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let emp_id = req.session.user.employee_id;
      let chats = await sqlQueries.entryCount("chats", ["id"], {
        receiver: emp_id,
        read_status: "Not Read",
        receiver_status: "NOT DELETED",
      });

      res.json({ chat_count: chats[0].total_entries });
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

//Get contacts
router.get("/contacts/(:user_id)", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      const user_id = req.params.user_id;
      let contacts = await sqlQueries.getActiveContacts([user_id]);

      res.render("layout/shared_templates/a_dashboard", {
        user_data: req.session.user,
        search_term: "",
        contacts: contacts,
        template: "../messages/chats/contact_list",
      });
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

//Search contacts
router.post("/search", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      const search_term = req.body.search_term;
      var user_id = req.session.user.employee_id;
      var processed_term = search_term.replace(/\s/g, "* ");
      let contacts = await sqlQueries.searchActiveContacts(processed_term, [
        user_id,
      ]);
      console.log("Cow");
      console.log(contacts);

      res.render("layout/shared_templates/a_dashboard", {
        user_data: req.session.user,
        search_term: search_term,
        contacts: contacts,
        template: "../messages/chats/contact_list",
      });
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

//GET chats
router.get("/view", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let emp_id = req.session.user.employee_id;
      let user_chats = await sqlQueries.getUserChats([
        emp_id,
        emp_id,
        emp_id,
        emp_id,
      ]);

      res.render("layout/shared_templates/a_dashboard", {
        user_data: req.session.user,
        moment: moment,
        template: "../messages/chats/conversation_list",
        chat_data: user_chats,
      });
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

//View conversation
router.get("/message/(:user_id)", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let sender_id = req.session.user.employee_id;
      let receiver_id = req.params.user_id;

      let whereArgs = { sender: receiver_id, receiver: sender_id };
      let update_data = { read_status: "Read" };

      let read_status = sqlQueries.updateTable("chats", whereArgs, update_data);

      var chat_messages = await sqlQueries.getChatMsgs([
        receiver_id,
        sender_id,
        receiver_id,
        sender_id,
      ]);

      console.log(chat_messages);

      let new_chat = true;
      let chat_data = [];

      if (chat_messages.length) {
        new_chat = false;
        chat_data = chat_messages;
      } else {
        let user_cols = [
          "employee_id AS user_id",
          "CONCAT(first_name, ' ', last_name) AS chat_name",
          `'${sender_id}-${receiver_id}' AS chat_room`,
        ];

        const userArgs = { employee_id: receiver_id };
        const user_data = await sqlQueries.fetchData(
          "employees",
          user_cols,
          userArgs
        );

        chat_data = user_data;
      }

      res.render("layout/shared_templates/a_dashboard", {
        user_data: req.session.user,
        moment: moment,
        template: "../messages/chats/msg_view",
        new_chat: new_chat,
        chat_data: chat_data,
      });
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

//Send Message
router.post("/send", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let receiver_id = req.body.user_id;
      let chat_room = req.body.chat_room;
      let chat_id = req.body.chat_id;
      let msg = req.body.message;
      let date_sent = moment().format("YYYY-MM-DD H:mm:ss");
      let sender_id = req.session.user.employee_id;
      let sender_name = req.session.user.fullname;
      let getUserId = await sqlQueries.fetchData("employees", ["user_id"], {
        employee_id: receiver_id,
      });
      const user_id = getUserId[0].user_id;

      let message_data = {
        chat_id: chat_id,
        chat_room: chat_room,
        sender: sender_id,
        sender_name: sender_name,
        receiver: receiver_id,
        message: msg,
        date_sent: date_sent,
      };

      let chat_insert = await sqlQueries.tableInsert("chats", message_data);

      if (chat_insert) {
        //Send new shift notification
        pushService.getUserToken(
          { user_id: user_id },
          `${sender_name} Sent you a message`,
          msg,
          "Message"
        );

        res.status(200).json({ error: false });
      } else {
        res.status(200).json({ error: true });
      }
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

//Get sent Message
router.post("/get-message", async function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      const { chat_id, msg_type } = req.body;
      var message_data = [];
      var message_template = "";

      if (msg_type == "Sent") {
        message_template = "../messages/chats/sent_msg";
        message_data = await sqlQueries.getSentMsgs([chat_id]);
      } else if (msg_type == "Received") {
        message_template = "../messages/chats/received_msg";
        message_data = await sqlQueries.getReceivedMsgs([chat_id]);
      }

      if (!message_data.length) {
        let message = {
          error: true,
          html: "",
        };

        res.json(message);
      } else {
        message_data.forEach((row) => {
          res.render(
            message_template,
            {
              row: row,
              user_data: req.session.user,
              moment: moment,
            },
            (err, html) => {
              if (err) {
                console.error("Error rendering template:", err);
                let message = {
                  error: true,
                  html: "",
                };
                res.json(message);
              } else {
                var message = {
                  error: false,
                  html: html,
                };
                res.json(message);
              }
            }
          );
        });
      }
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

//Delete Chat
router.get("/delete/(:user_id)", function (req, res, next) {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      var sender_id = req.session.user.employee_id;
      var receiver_id = req.params.user_id;

      let sentArgs = { receiver: receiver_id, sender: sender_id };
      let receivedArgs = { sender: receiver_id, receiver: sender_id };
      let sent_data = { sender_status: "DELETED" };
      let received_data = { receiver_status: "DELETED" };

      let update_sent = sqlQueries.updateTable("chats", sentArgs, sent_data);

      let update_received = sqlQueries.updateTable(
        "chats",
        receivedArgs,
        received_data
      );

      res.redirect("/chats/view");
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

// Handle DELETE request to delete a message by ID
router.post("/delete-message", (req, res) => {
  if ("user" in req.session) {
    if (req.session.user.loggedin) {
      let receiver_id = req.body.user_id;
      let message_id = req.body.message_id;
      let message_type = req.body.message_type;
      let sender_id = req.session.user.employee_id;
      let update_status = 0;

      if (message_type == "Received") {
        let receivedArgs = {
          chat_id: message_id,
          sender: receiver_id,
          receiver: sender_id,
        };
        let received_data = { receiver_status: "DELETED" };
        update_status = sqlQueries.updateTable(
          "chats",
          receivedArgs,
          received_data
        );
      } else {
        let sentArgs = {
          chat_id: message_id,
          receiver: receiver_id,
          sender: sender_id,
        };
        let sent_data = { sender_status: "DELETED" };
        update_status = sqlQueries.updateTable("chats", sentArgs, sent_data);
      }

      if (update_status) {
        console.log("Message deleted successfully");
        res.status(200).json({ error: false });
      } else {
        console.log("Message delete failed");
        res.status(200).json({ error: true });
      }
    } else {
      res.redirect("/login");
    }
  } else {
    res.redirect("/login");
  }
});

module.exports = router;
