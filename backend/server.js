require('dotenv').config();

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const nodemailer = require('nodemailer');
const XLSX = require('xlsx');
const path = require('path');
const fs = require('fs');

const workbookPath = path.join(__dirname, '..', '..', 'submissions.xlsx');

const appointmentRoutes = require('./routes/appointmentRoutes');
const contactRoutes = require('./routes/contactRoutes'); 

const app = express();

app.use(cors());
app.use(express.json());

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

let workbook;
if (fs.existsSync(workbookPath)) {
  workbook = XLSX.readFile(workbookPath);
} else {
  workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet([['Form Type', 'Name', 'Email/Phone', 'Message', 'Timestamp']]), 'Submissions');
  XLSX.writeFile(workbook, workbookPath);
}

app.use((req, res, next) => {
  req.transporter = transporter;
  req.workbook = workbook;
  req.workbookPath = workbookPath;
  next();
});

mongoose.connect('mongodb://127.0.0.1:27017/appointmentDB')
  .then(() => console.log("✅ MongoDB connected"))
  .catch((err) => console.log("❌ MongoDB connection error:", err));

app.use('/app', appointmentRoutes);       
app.use('/contact-us', contactRoutes);

app.get('/', (req, res) => {
  res.send('Server is running!');
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`🚀 Server is running on port ${PORT}`);
});