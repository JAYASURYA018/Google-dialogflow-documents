const express = require("express");
const router = express.Router();
const CONTROLLER = require("../controllers/export_controller");

router.get("/", (req, res) => {
  // res.send('Hello World');
  res.send(
    CONTROLLER.util.formatResponseForDialogflow([
      "This is from the webhook.",
      "There is no tag set for this request.",
    ])
  );
});

module.exports = {
  router,
};
