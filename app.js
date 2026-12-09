console.log("Bruce Drive: app starting");
const express = require("express");
const mongodb = require("mongodb");
const { fleet, extras } = require("./data/fleet");
const crypto = require("crypto");
const app = express();

// Languages: one file per language in /locales
const locales = {
  en: require("./locales/en.json"),
  uz: require("./locales/uz.json"),
  ko: require("./locales/ko.json"),
  ru: require("./locales/ru.json"),
};
const languageCodes = Object.keys(locales);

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

// Message keys used in "?msg=", the text itself lives in /locales
const messageTypes = {
  booked: true,
  deleted: true,
  reset: true,
  invalid: false,
  dberror: false,
};

// Admin check (temporary, until the session login is added)
// The browser asks for a username and password, both come from .env
function sameText(a, b) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

function requireAdmin(req, res, next) {
  const user = process.env.ADMIN_USER || "admin";
  const password = process.env.ADMIN_PASSWORD;
  if (!password) {
    return res.status(403).send("Admin is turned off: set ADMIN_PASSWORD in .env");
  }

  const header = req.headers.authorization || "";
  const encoded = header.startsWith("Basic ") ? header.slice(6) : "";
  const [givenUser, ...rest] = Buffer.from(encoded, "base64").toString().split(":");
  const givenPassword = rest.join(":");

  if (sameText(givenUser, user) && sameText(givenPassword, password)) {
    return next();
  }
  res.set("WWW-Authenticate", 'Basic realm="Bruce Drive admin"');
  res.status(401).send("Admin login required");
}

// Language: "?lang=ko" wins, then the saved cookie, then the browser language
function chooseLanguage(req, res, next) {
  const cookie = (req.headers.cookie || "").match(/(?:^|;\s*)lang=(\w+)/);
  let lang = req.query.lang;

  if (languageCodes.includes(lang)) {
    res.cookie("lang", lang, { maxAge: 365 * 24 * 60 * 60 * 1000, sameSite: "lax" });
  } else if (cookie && languageCodes.includes(cookie[1])) {
    lang = cookie[1];
  } else {
    lang = req.acceptsLanguages(...languageCodes) || "en";
  }

  res.locals.lang = lang;
  res.locals.t = locales[lang];
  res.locals.locales = locales;
  res.locals.fill = (text, n) => text.replace("{n}", n); // "{n} days" -> "3 days"
  next();
}

// 1: Entry code
app.use(express.static("public"));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(chooseLanguage);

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

      const msgKey = req.query.msg;
      const hasMessage = Object.hasOwn(messageTypes, msgKey || "");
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
        message: hasMessage ? res.locals.t.messages[msgKey] : "",
        messageOk: hasMessage ? messageTypes[msgKey] : true,
      });
    });
}

app.get("/", (req, res) => renderHome(req, res, false));
app.get("/admin", requireAdmin, (req, res) => renderHome(req, res, true));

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
app.post("/delete", requireAdmin, (req, res) => {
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
app.post("/reset", requireAdmin, (req, res) => {
  bookings.deleteMany({}, (err, data) => {
    if (err) {
      console.log(err);
      return res.redirect("/admin?msg=dberror#bookings");
    }
    res.redirect("/admin?msg=reset#bookings");
  });
});

module.exports = app;
