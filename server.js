const express = require("express");
const cors = require("cors");
const path = require("path");
const fs = require("fs");
const { MongoClient, ObjectId } = require("mongodb");

const app = express();
const PORT = process.env.PORT || 3000;
const MONGO_URI = process.env.MONGO_URI;

app.use(cors());
app.use(express.json());

// Logger middleware
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  next();
});

// Static file middleware for lesson images
app.use("/images", (req, res) => {
  const filePath = path.join(__dirname, "images", req.url);

  fs.access(filePath, fs.constants.F_OK, (err) => {
    if (err) {
      return res.status(404).json({ error: "Image not found" });
    }
    res.sendFile(filePath);
  });
});

let db;

async function connectDB() {
  const client = new MongoClient(MONGO_URI);
  await client.connect();
  db = client.db("afterschool");
  console.log("Connected to MongoDB Atlas");
}

app.get("/", (req, res) => {
  res.send("Server running");
});

// GET all lessons
app.get("/lessons", async (req, res) => {
  try {
    const lessons = await db.collection("lessons").find({}).toArray();
    res.json(lessons);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch lessons" });
  }
});

// POST a new order
app.post("/orders", async (req, res) => {
  try {
    const order = req.body;
    const result = await db.collection("orders").insertOne(order);
    res.status(201).json({ message: "Order created", insertedId: result.insertedId });
  } catch (error) {
    res.status(500).json({ error: "Failed to create order" });
  }
});

// PUT update any attribute of a lesson by _id
app.put("/lessons/:id", async (req, res) => {
  try {
    const lessonId = req.params.id;
    const updatedFields = req.body;

    const result = await db
      .collection("lessons")
      .updateOne({ _id: new ObjectId(lessonId) }, { $set: updatedFields });

    if (result.matchedCount === 0) {
      return res.status(404).json({ error: "Lesson not found" });
    }

    res.json({ message: "Lesson updated" });
  } catch (error) {
    res.status(500).json({ error: "Failed to update lesson" });
  }
});

// GET search lessons by subject, location, price, or spaces
app.get("/search", async (req, res) => {
  try {
    const query = req.query.q || "";
    const regex = new RegExp(query, "i");
    const numericQuery = Number(query);

    const filter = {
      $or: [{ subject: regex }, { location: regex }],
    };

    if (!isNaN(numericQuery) && query.trim() !== "") {
      filter.$or.push({ price: numericQuery });
      filter.$or.push({ spaces: numericQuery });
    }

    const results = await db.collection("lessons").find(filter).toArray();
    res.json(results);
  } catch (error) {
    res.status(500).json({ error: "Search failed" });
  }
});

// GET enrolment count (total spaces purchased) for a specific lesson
app.get("/enrolment/:lessonid", async (req, res) => {
  try {
    const lessonId = req.params.lessonid;
    const orders = await db
      .collection("orders")
      .find({ lessonIDs: lessonId })
      .toArray();

    let enrolmentCount = 0;
    for (const order of orders) {
      for (const id of order.lessonIDs) {
        if (id === lessonId) {
          enrolmentCount++;
        }
      }
    }

    res.json({ lessonId: lessonId, enrolment: enrolmentCount });
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch enrolment" });
  }
});

connectDB()
  .then(() => {
    app.listen(PORT, () => console.log(`Server started on port ${PORT}`));
  })
  .catch((err) => {
    console.error("Failed to connect to MongoDB:", err);
  });