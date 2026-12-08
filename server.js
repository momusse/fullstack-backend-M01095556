const express = require('express');
const cors = require('cors');
const app = express();

app.use(cors());

app.get("/", (req, res) => {
  res.send("Server running");
});

app.get("/api/message", (req, res) => {
  res.json({ msg: "Hello from backend API" });
});

const lessons = [
  {
    id: 1,
    subject: "Maths",
    location: "London",
    price: 20,
    spaces: 5,
  },
  {
    id: 2,
    subject: "English",
    location: "Harrow",
    price: 15,
    spaces: 5,
  },
  {
    id: 3,
    subject: "Science",
    location: "Edgware",
    price: 25,
    spaces: 5,
  },
  {
    id: 4,
    subject: "History",
    location: "Wembley",
    price: 18,
    spaces: 5,
  },
];

app.get("/api/lessons", (req, res) => {
  res.json(lessons);
});

app.listen(3000, () => console.log("Server started"));