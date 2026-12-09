// Car list, shared with module.exports
const fleet = [
  { id: "s-class", brand: "Mercedes-Benz", model: "S-Class", category: "Sedan", image: "s_class.jpeg", seats: 5, engine: "3.0L", price: 180, colorA: "#2b2f3a", colorB: "#5b6170" },
  { id: "7-series", brand: "BMW", model: "7 Series", category: "Sedan", image: "7_series.avif", seats: 5, engine: "3.0L", price: 170, colorA: "#1d2b45", colorB: "#3f5a8a" },
  { id: "range-rover", brand: "Land Rover", model: "Range Rover", category: "SUV", image: "range_rover.webp", seats: 5, engine: "4.4L", price: 220, colorA: "#2e3b2c", colorB: "#617a5a" },
  { id: "911", brand: "Porsche", model: "911 Carrera", category: "Sport", image: "carrera.jpeg", seats: 2, engine: "3.0L", price: 300, colorA: "#4a1f1f", colorB: "#a53a2e" },
  { id: "model-s", brand: "Tesla", model: "Model S", category: "Electric", image: "electric.jpeg", seats: 5, engine: "Electric", price: 150, colorA: "#1f2a33", colorB: "#4c6a80" },
  { id: "g-class", brand: "Mercedes-AMG", model: "G 63", category: "SUV", image: "g63.jpeg", seats: 5, engine: "4.0L", price: 260, colorA: "#2a2622", colorB: "#7a6a52" },
];

const extras = { driver: 50, insurance: 20 };

module.exports = { fleet, extras };
