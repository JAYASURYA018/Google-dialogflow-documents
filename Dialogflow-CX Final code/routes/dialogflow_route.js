const express = require("express");
const router = express.Router();
const bodyParser = require("body-parser");
const csv = require("csv-parser");
const fs = require("fs").promises; // Using fs.promises for better async support
const { Readable } = require("stream");

const app = express();
app.use(bodyParser.json());

const csvFilePath = "./Doctors-Data-updated.csv";

async function loadDoctorData() {
  try {
    const data = await fs.readFile(csvFilePath, "utf8");
    console.log("Data in csvfile", data);
    const doctorData = [];

    return new Promise((resolve, reject) => {
      const readStream = Readable.from(data.split("\n"));

      readStream
        .pipe(csv())
        .on("data", (data) => {
          console.log("data receiving in readstream", data);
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
  const user_input = req.body.text;
  console.log(user_input);
  if (user_input) {
    let letter = user_input.slice(-1).toUpperCase();
    console.log("Letter to filter the doctor:", letter);

    try {
      const doctorData = await loadDoctorData();
      console.log("doctor data in webhook to filter", doctorData);

      const filteredDoctors = doctorData.filter((doctor) =>
        doctor["Doctor Name"].toUpperCase().startsWith(letter)
      );
      console.log(
        "filteredDoctors whose names start with the specified letter:",
        filteredDoctors
      );

      const doctorNames = filteredDoctors.map(
        (doctor) => doctor["Doctor Name"]
      );
      console.log("doctorNames:", doctorNames);

      if (doctorNames.length > 0) {
        const responseText = `Doctors whose names start with '${letter}': ${doctorNames.join(
          ","
        )}`;
        const response = {
          fulfillmentResponse: {
            messages: [{ text: { text: [responseText] } }],
          },
          pageInfo: {
            object: "",
          },
          sessionInfo: {
            object: "",
          },
          payload: {
            object: "",
          },
        };
        res.json(response);
      } else {
        const responseText = `No doctors found whose names start with ${letter}`;
        const response = {
          fulfillmentResponse: {
            messages: [{ text: { text: [responseText] } }],
          },
          pageInfo: {
            object: "",
          },
          sessionInfo: {
            object: "",
          },
          payload: {
            object: "",
          },
        };
        res.json(response);
      }
    } catch (error) {
      console.error("Error:", error);
      res.status(500).json({ error: "Internal Server Error" });
    }
  } else {
    res.status(400).json({ error: "Bad Request" });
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
