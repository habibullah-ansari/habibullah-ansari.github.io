# TripEase: flight, train and bus ticket booking (frontend demo)

A complete online travel booking flow built with plain HTML5, CSS3 and JavaScript. One app, three travel types.

## What it does
**Flights**
1. Search by from, to, date, passengers and class (Economy or Business)
2. Filter (non-stop, 1 stop) and sort (time, price, duration)
3. Pick seats on a live seat map (3+3 in Economy, 2+2 in Business)

**Trains**
1. Search and see every class per train (Sleeper, AC 3 Tier, AC 2 Tier, AC First) with fare and live status: Available, RAC or Waiting list
2. Choose a class, add passengers with berth preference
3. Coach and berth are allocated automatically for confirmed tickets. RAC and waiting list tickets show their number.

**Buses**
1. Search, filter by bus type, sort, and pick seats on a 2+2 seat map

**For every travel type**
- Passenger details with validation (name, age, gender, mobile, email)
- Fare summary, payment step, and an e-ticket with booking ID (PNR) and barcode, ready to print
- **My bookings** page to view tickets again or cancel (refund shown: flight 70%, train 85%, bus 80%)

## Technologies
HTML5, CSS3 (Flexbox, Grid, responsive layout, print styles), JavaScript, LocalStorage.

## Files
```
index.html        page structure
css/style.css     design and responsive layout
js/script.js      search, seat map, class selection, validation, booking and cancel logic
```

## Run it
Download this folder and open `index.html` in a browser. No installation needed.

## Notes
- This is a frontend demo. Flights, trains, buses, fares and availability are generated sample data (airline and train names are made up). There is no server and no real payment.
- Bookings are saved in your browser only (localStorage).
- Part of my portfolio: https://habibullah-ansari.github.io/
