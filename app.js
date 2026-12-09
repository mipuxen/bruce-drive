console.log("Bruce Drive: app starting");
const express = require("express");
const mongodb = require("mongodb");
const { fleet, extras } = require("./data/fleet");
const app = express();

// MongoDB: database "RentCar", collection "bookings"
const db = require("./server").db();
const bookings = db.collection("bookings");

function maskName(fullName) {
  const parts = fullName.split(" "); // "Shukhratbek Khoshimov" -> ["Shukhratbek", "Khoshimov"]
  const first = parts[0].slice(0, 2) + "***"; // "Sh***"
  const last = parts.length > 1 ? " " + parts[parts.length - 1][0] + "." : ""; // " K."
  return first + last; // "Sh*** K."
}

function maskPhone(phone) {
  return phone.slice(-4).padStart(phone.length, "*"); // "010-1234-8698" -> "*********8698"
}

const messages = {
  booked: {
    text: "Ariza qabul qilindi! Tez orada siz bilan bog`lanamiz.",
    ok: true,
  },
  deleted: { text: "Buyurtma o`chirildi.", ok: true },
  reset: { text: "Hamma buyurtmalar o`chirildi.", ok: true },
  invalid: { text: "Ma`lumotlarni to`liq va to`g`ri kiriting.", ok: false },
  dberror: { text: "Bazada xatolik bo`ldi. Qayta urinib ko`ring.", ok: false },
};

// 1: Entry code
app.use(express.static("public"));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 2: Session code

// 3: Views code (BSSR)
app.set("views", "views");
app.set("view engine", "ejs");

// 4: Routing code

// READ: find all bookings, newest first
function renderHome(req, res, isAdmin) {
  bookings
    .find()
    .sort({ createdAt: -1 })
    .toArray((err, data) => {
      if (err) {
        console.log(err);
        return res.end("something went wrong");
      }

      const msg = messages[req.query.msg];
      const revenue = data.reduce((sum, b) => sum + b.total, 0);

      const shownBookings = isAdmin
        ? data
        : data.map((b) => ({
            ...b,
            fullName: maskName(b.fullName),
            phone: maskPhone(b.phone),
          }));

      res.render("home", {
        isAdmin: isAdmin,
        fleet: fleet,
        extras: extras,
        bookings: shownBookings,
        revenue: revenue,
        selectedCar: req.query.car || "",
        message: msg ? msg.text : "",
        messageOk: msg ? msg.ok : true,
      });
    });
}

app.get("/", (req, res) => renderHome(req, res, false));
app.get("/admin", (req, res) => renderHome(req, res, true));

// CREATE: save a new booking
app.post("/book", (req, res) => {
  console.log(req.body);
  const car = fleet.find((c) => c.id === req.body.car);
  const days = Number(req.body.days);
  const fullName = (req.body.fullName || "").trim();
  const phone = (req.body.phone || "").trim();

  if (
    !car ||
    !fullName ||
    !phone ||
    !req.body.pickupDate ||
    !(days >= 1 && days <= 30)
  ) {
    return res.redirect("/?msg=invalid#book");
  }

  const driver = req.body.driver === "on";
  const insurance = req.body.insurance === "on";
  const perDay =
    car.price +
    (driver ? extras.driver : 0) +
    (insurance ? extras.insurance : 0);

  const newBooking = {
    fullName: fullName,
    phone: phone,
    carId: car.id,
    carName: car.brand + " " + car.model,
    pickupDate: req.body.pickupDate,
    days: days,
    driver: driver,
    insurance: insurance,
    total: perDay * days,
    createdAt: new Date(),
  };

  // MongoDB adds _id by itself
  bookings.insertOne(newBooking, (err, data) => {
    if (err) {
      console.log(err);
      return res.redirect("/?msg=dberror#book");
    }
    res.redirect("/?msg=booked#bookings");
  });
});

// DELETE one booking by _id
app.post("/delete", (req, res) => {
  let id;
  try {
    id = new mongodb.ObjectId(req.body.id); // string -> ObjectId
  } catch (err) {
    return res.redirect("/admin?msg=dberror#bookings");
  }

  bookings.deleteOne({ _id: id }, (err, data) => {
    if (err) {
      console.log(err);
      return res.redirect("/admin?msg=dberror#bookings");
    }
    res.redirect("/admin?msg=deleted#bookings");
  });
});

// DELETE all bookings
app.post("/reset", (req, res) => {
  bookings.deleteMany({}, (err, data) => {
    if (err) {
      console.log(err);
      return res.redirect("/admin?msg=dberror#bookings");
    }
    res.redirect("/admin?msg=reset#bookings");
  });
});

module.exports = app;
