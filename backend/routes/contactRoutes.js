const express = require('express');
const router = express.Router();
const XLSX = require('xlsx');

router.post('/', async (req, res) => {
  const { fullname, email, message } = req.body;

  if (!fullname || !email || !message) {
    console.log("❌ Missing fields in contact form");
    return res.status(400).json({ error: 'All fields are required' });
  }

  console.log("📥 Incoming contact form data:", req.body);

  // Destructure transporter, workbook, and workbookPath from the request object,
  // which are configured in server.js and passed via middleware.
  const { transporter, workbook, workbookPath } = req;
  const ownerEmail = process.env.OWNER_EMAIL;

  try {
    // --- Excel Logging Functionality --- 
    // Retrieve the 'Submissions' worksheet. If it doesn't exist, create it with a header.
    let worksheet = workbook.Sheets['Submissions'];
    if (!worksheet) {
      // Define header row for the Excel sheet
      worksheet = XLSX.utils.aoa_to_sheet([['Form Type', 'Name', 'Email/Phone', 'Message', 'Timestamp']]);
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Submissions');
    }
    // Prepare new row data for the contact submission
    const newRow = ['Contact', fullname, email, message, new Date().toLocaleString()];
    // Append the new row to the worksheet. { origin: -1 } ensures it's added to the next available row.
    XLSX.utils.sheet_add_aoa(worksheet, [newRow], { origin: -1 });
    // Write the updated workbook back to the file system.
    XLSX.writeFile(workbook, workbookPath);
    // --- End Excel Logging Functionality ---

    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: ownerEmail,
      subject: `📩 New Contact Message from ${fullname}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #333; border-bottom: 2px solid #007bff; padding-bottom: 10px;">
            📩 New Contact Message
          </h2>

          <div style="background: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h3 style="color: #007bff; margin-top: 0;">Sender Details:</h3>
            <p><strong>👤 Name:</strong> ${fullname}</p>
            <p><strong>📧 Email:</strong> ${email}</p>
            <p><strong>💬 Message:</strong> ${message}</p>
            <p><strong>🕒 Received At:</strong> ${new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}</p>
          </div>

          <div style="background: #fff3cd; padding: 15px; border-radius: 8px; border-left: 4px solid #ffc107;">
            <p style="margin: 0; color: #856404;">
              <strong>Note:</strong> Please follow up with the user if necessary.
            </p>
          </div>
        </div>
      `
    };

    try {
      const info = await transporter.sendMail(mailOptions);
      console.log("✅ Email sent successfully:", info.messageId);
    } catch (emailError) {
      console.log("⚠️ Email sending failed:", emailError.message);
    }

    res.status(200).json({ 
      success: true, 
      message: 'Message sent successfully!',
      contactDetails: {
        fullname,
        email,
        message,
        sentAt: new Date().toISOString()
      }
    });

    console.log("✅ Contact message saved & emailed!");
    console.log("👤 Name:", fullname);
    console.log("📧 Email:", email);
    console.log("💬 Message:", message);
    console.log("📅 Date:", new Date().toLocaleString());

  } catch (error) {
    console.error("❌ Error sending contact message:", error.message);
    res.status(500).json({ error: 'Failed to send contact message' });
  }
});

module.exports = router;