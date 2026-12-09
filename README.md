<p align="center">
  <img src="docs/screenshot.png" alt="Bruce Luxury Rent Car screenshot" width="100%" />
</p>

<h1 align="center">Bruce Drive</h1>

<p align="center"><b>Bruce Luxury Rent Car</b></p>

<p align="center">
  A luxury car rental web app built with <b>Node.js, Express, EJS and MongoDB</b>
</p>

## Features

- **Fleet:** 6 luxury cars (Mercedes S-Class, BMW 7 Series, Range Rover, Porsche 911, Tesla Model S, G 63) with photos, class, seats, engine and price per day
- **Quick select:** "Choose this car" opens the form with that car already selected (`req.query`)
- **Booking form:** name, phone, car, pickup date, number of days, plus extras (driver +$50/day, insurance +$20/day)
- **Server-side price:** total = (car price + extras) × days
- **Bookings list:** saved in MongoDB, newest first; delete one booking or clear all
- **Privacy:** customer names and phone numbers are masked on the public page
- **Admin login:** `/admin`, `/delete` and `/reset` ask for a username and password from `.env` (HTTP Basic Auth, until the session login is added)
- **4 languages:** English, O‘zbekcha, 한국어, Русский; picked with `?lang=`, remembered in a cookie, otherwise taken from the browser language
- **Messages:** success and error messages after every action

## Tech stack

| Part | Tool |
| --- | --- |
| Runtime | Node.js |
| Server | Express |
| Templates | EJS (server-side rendering) |
| Database | MongoDB Atlas (`mongodb` driver) |
| Dev tool | nodemon |

## Getting started

```bash
git clone https://github.com/mipuxen/bruce-drive.git
cd bruce-drive
npm install
cp .env.example .env   # then put your MongoDB connection string and an admin password in .env
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Routes

| Route | Method | What it does |
| --- | --- | --- |
| `/` | GET | Reads bookings from MongoDB and renders the page; `?car=` preselects a car, `?msg=` shows a message |
| `/admin` | GET | Admin login, then the same page with full names, phones and delete buttons |
| `/book` | POST | Validates the form, calculates the total, saves the booking with `insertOne` |
| `/delete` | POST | Admin only: deletes one booking by `_id` with `deleteOne` |
| `/reset` | POST | Admin only: deletes all bookings with `deleteMany` |

Every POST ends with `res.redirect("/?msg=...")`, so the page reloads with fresh data.
Bookings are stored in the `bookings` collection of the `RentCar` database, so they survive a server restart.

## Project structure

```
bruce-drive/
├── data/
│   └── fleet.js        # car list, shared with module.exports
├── locales/            # page text: en.json, uz.json, ko.json, ru.json
├── public/             # files the browser downloads directly
│   └── images/         # car photos
├── views/
│   └── home.ejs        # page template rendered by the server
├── app.js              # Express: entry, views and routing code
├── server.js           # connects to MongoDB, then starts the server
├── .env.example        # template for MONGO_URL and the admin login
└── package.json
```

## What I learned building it

- Express server structure: entry, session, views and routing code
- `express.static("public")`: the file `public/images/car.jpeg` is served at `/images/car.jpeg`
- GET vs POST, `req.query` and `req.body`
- Form data is always text, so numbers need `Number()`; a checked checkbox sends `"on"`
- EJS tags: `<% %>` runs code, `<%= %>` prints a value
- `res.render()`, `res.redirect()` and `res.json()`
- Node modules with `module.exports` and `require()`
- Git workflow: `add`, `commit`, `push`
- MongoDB Atlas: the connection string, keeping secrets in `.env`, starting the server only after the database connects, and `insertOne`, `find().sort().toArray()`, `deleteOne`, `deleteMany`

## Note

Car photos are used only for learning purposes and belong to their owners.

## Author

**Khoshimov Shukhratbek** · AI Agentic Software Engineer (in progress)
GitHub: [@mipuxen](https://github.com/mipuxen)
