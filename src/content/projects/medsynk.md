---
title: MedSynk
summary: Real-time healthcare coordination platform for sharing ICU beds, ventilators and records across hospitals.
date: 2026-01-01
tags: [full-stack, real-time, healthcare]
stack: [MongoDB, Express.js, React, Node.js, Socket.io, JWT, AWS S3]
# liveUrl: https://...
# repoUrl: https://github.com/Tadashi269/...
featured: false
draft: false
---

## The problem

In an emergency, hospitals in the same network often can't see each other's free ICU beds, ventilators or stock levels.
MedSynk coordinates emergency resources across multiple hospital nodes in real time.

## What I built

- **MERN architecture** for managing emergency resource allocation across a network of hospitals.
- **Role-based access control**: separate Admin, Doctor and Patient portals secured with JWT, keeping medical records private.
- **Live occupancy tracking**: Socket.io pushes millisecond-latency updates on ICU bed and ventilator availability across the network.
- **Secure documents**: encrypted medical report uploads via Multer and AWS S3, plus automatic PDF prescription generation.
- **Notifications**: appointment reminders and low-stock inventory alerts through Nodemailer and Twilio.
