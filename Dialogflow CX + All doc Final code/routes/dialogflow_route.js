const express = require("express");
const router = express.Router();
const bodyParser = require("body-parser");
const csv = require("csv-parser");
const fs = require("fs").promises; // Using fs.promises for better async support
const { Readable } = require("stream");
const CONTROLLER = require("../controllers/export_controller");
const app = express();
app.use(bodyParser.json());

const csvFilePath = "./Doctors-Data-updated.csv";

async function loadDoctorData() {
  try {
    const data = await fs.readFile(csvFilePath, "utf8");
    // console.log("Data in csvfile", data);
    const doctorData = [];

    return new Promise((resolve, reject) => {
      const readStream = Readable.from(data.split("\n"));

      readStream
        .pipe(csv())
        .on("data", (data) => {
          // console.log("data receiving in readstream", data);
          doctorData.push(data);
        })
        .on("end", () => {
          resolve(doctorData);
        })
        .on("error", (error) => {
          reject(error);
        });
    });
  } catch (error) {
    throw error;
  }
}

router.post("/webhook", async (req, res) => {
  console.log("Inside the webhook");

  let user_input;

  if (req.body.intentInfo.parameters && req.body.intentInfo.parameters.letter) {
    user_input =
      req.body.intentInfo.parameters.letter.resolvedValue.toUpperCase();
  } else {
    user_input = req.body.pageInfo.formInfo.parameterInfo[0].displayName;
  }

  try {
    const doctorData = await loadDoctorData();

    if (user_input === "All") {
      const doctorNames = doctorData.map((doctor) => doctor["Doctor Name"]);
      console.log("doctorNames", doctorNames);
      if (doctorNames.length > 0) {
        const responseText = `All doctors: ${doctorNames.join(", ")}`;
        res.send(CONTROLLER.util.formatResponseForDialogflow([responseText]));
        console.log("responseText", responseText);
      } else {
        const responseText = "No doctors found in the CSV file.";
        res.send(CONTROLLER.util.formatResponseForDialogflow([responseText]));
      }
    } else if (req.body.pageInfo.formInfo) {
      console.log(" user input to fileter the doctors data is", user_input);

      console.log("Doctors data", doctorData);
      const filteredDoctors = doctorData.filter((doctor) =>
        doctor["Doctor Name"].toUpperCase().startsWith(user_input)
      );

      const doctorNames = filteredDoctors.map(
        (doctor) => doctor["Doctor Name"]
      );

      if (doctorNames.length > 0) {
        const responseText = `Doctors whose names start with '${user_input}': ${doctorNames.join(
          ", "
        )}`;
        res.send(CONTROLLER.util.formatResponseForDialogflow([responseText]));
      } else {
        const responseText = `No doctors found whose names start with ${user_input}`;
        res.send(CONTROLLER.util.formatResponseForDialogflow([responseText]));
      }
    } else {
      const responseText =
        "Invalid input. Please enter 'All' or a single letter.";
      res.send(CONTROLLER.util.formatResponseForDialogflow([responseText]));
    }
  } catch (error) {
    console.error("Error:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
});

router.post("/dialogflow", async (req, res) => {
  let tag = req.body.fulfillmentInfo.tag;

  console.log("A new request came...");
  console.log("tag:", tag);

  if (tag === "sampleResponse") {
    let responseData = CONTROLLER.sampleResponse.handleSampleResponse(req);
    res.send(responseData);
  } else {
    res.send(
      CONTROLLER.util.formatResponseForDialogflow([
        "This is from the webhook.",
        "There is no tag set for this request.",
      ])
    );
  }
});

module.exports = {
  router,
};
