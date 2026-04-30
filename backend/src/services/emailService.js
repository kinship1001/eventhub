const nodemailer = require('nodemailer')

// using nodemailer with gmail as a free alternative to sendgrid
// works the same way, just needs a gmail account with app password enabled
// to set up: google account -> security -> 2fa -> app passwords -> generate one
// then put it in .env as EMAIL_PASS

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
})

// sends booking confirmation to the attendee
async function sendBookingConfirmation(toEmail, userName, eventTitle, eventDate, eventLocation, quantity, totalPaid, bookingRef) {
  // skip if email not configured - dont crash the app just because email isnt set up
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    console.log('email not configured, skipping confirmation email')
    return
  }

  const formattedDate = new Date(eventDate).toLocaleDateString('en-GB', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
  })

  const formattedTime = new Date(eventDate).toLocaleTimeString('en-GB', {
    hour: '2-digit', minute: '2-digit'
  })

  const mailOptions = {
    from: `EventHub <${process.env.EMAIL_USER}>`,
    to: toEmail,
    subject: `Booking Confirmed — ${eventTitle}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; color: #1a1a1a;">
        <div style="background: #2563eb; padding: 28px 32px; border-radius: 12px 12px 0 0;">
          <h1 style="color: #fff; margin: 0; font-size: 24px;">Booking Confirmed!</h1>
        </div>

        <div style="background: #fff; padding: 32px; border: 1px solid #e8e8e8; border-top: none; border-radius: 0 0 12px 12px;">
          <p style="font-size: 16px; margin-bottom: 24px;">Hi ${userName}, your booking is confirmed. See you there!</p>

          <div style="background: #f8f9ff; border-radius: 10px; padding: 20px; margin-bottom: 24px;">
            <h2 style="font-size: 20px; margin: 0 0 16px 0; color: #2563eb;">${eventTitle}</h2>
            <p style="margin: 6px 0; font-size: 15px;">📅 ${formattedDate} at ${formattedTime}</p>
            <p style="margin: 6px 0; font-size: 15px;">📍 ${eventLocation || 'Location TBC'}</p>
            <p style="margin: 6px 0; font-size: 15px;">🎟 ${quantity} ticket${quantity > 1 ? 's' : ''}</p>
            <p style="margin: 6px 0; font-size: 15px;">💰 ${parseFloat(totalPaid) === 0 ? 'Free' : `£${parseFloat(totalPaid).toFixed(2)}`}</p>
          </div>

          <div style="background: #f0f0f0; border-radius: 8px; padding: 14px 18px; margin-bottom: 24px;">
            <p style="margin: 0; font-size: 13px; color: #666;">Booking Reference</p>
            <p style="margin: 4px 0 0 0; font-size: 14px; font-family: monospace; color: #1a1a1a;">${bookingRef}</p>
          </div>

          <p style="font-size: 13px; color: #888; margin: 0;">You can view your tickets in your account under My Tickets.</p>
        </div>
      </div>
    `
  }

  try {
    await transporter.sendMail(mailOptions)
    console.log(`confirmation email sent to ${toEmail}`)
  } catch (err) {
    // log the error but dont let it break the booking flow
    console.error('failed to send confirmation email:', err.message)
  }
}

module.exports = { sendBookingConfirmation }
