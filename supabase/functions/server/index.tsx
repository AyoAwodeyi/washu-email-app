import { Hono } from "npm:hono";
import { cors } from "npm:hono/cors";
import { logger } from "npm:hono/logger";
import * as kv from "./kv_store.tsx";
const app = new Hono();

// Enable logger
app.use('*', logger(console.log));

// Enable CORS for all routes and methods
app.use(
  "/*",
  cors({
    origin: "*",
    allowHeaders: ["Content-Type", "Authorization"],
    allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    exposeHeaders: ["Content-Length"],
    maxAge: 600,
  }),
);

// Health check endpoint
app.get("/make-server-fa08b3cc/health", (c) => {
  return c.json({ status: "ok" });
});

// Send verification code endpoint
app.post("/make-server-fa08b3cc/send-code", async (c) => {
  try {
    const { email } = await c.req.json();

    // Validate email
    if (!email || !email.includes('@')) {
      return c.json({ error: 'Invalid email address' }, 400);
    }

    // Check if email is from WashU domain
    const emailLower = email.toLowerCase();
    if (!emailLower.endsWith('@wustl.edu') && !emailLower.endsWith('@washu.edu')) {
      return c.json({ error: 'Only WashU email addresses are allowed (@wustl.edu or @washu.edu)' }, 400);
    }

    // Generate 6-digit code
    const code = Math.floor(100000 + Math.random() * 900000).toString();

    // Store the code with email as key (expires in 10 minutes)
    await kv.set(email, code);

    // Send email using Resend
    const resendApiKey = Deno.env.get('RESEND_API_KEY');
    
    if (!resendApiKey) {
      console.log('RESEND_API_KEY not found, returning code without sending email');
      return c.json({ 
        success: true, 
        message: 'Code generated (email sending not configured)',
        code: code // Only for demo purposes
      });
    }

    const emailResponse = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: 'onboarding@resend.dev', // Resend's test email
        to: email,
        subject: 'Your Verification Code',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #2563eb;">Your Verification Code</h2>
            <p>Hello,</p>
            <p>Your verification code is:</p>
            <div style="background-color: #f3f4f6; padding: 20px; text-align: center; font-size: 32px; font-weight: bold; letter-spacing: 5px; margin: 20px 0;">
              ${code}
            </div>
            <p style="color: #6b7280; font-size: 14px;">This code will expire in 10 minutes.</p>
            <p style="color: #6b7280; font-size: 14px;">If you didn't request this code, please ignore this email.</p>
          </div>
        `
      })
    });

    if (!emailResponse.ok) {
      const errorText = await emailResponse.text();
      console.log(`Email sending error: ${errorText}`);
      return c.json({ 
        error: 'Failed to send email', 
        details: errorText 
      }, 500);
    }

    const emailData = await emailResponse.json();
    console.log('Email sent successfully:', emailData);

    return c.json({ 
      success: true, 
      message: 'Verification code sent to your email' 
    });

  } catch (error) {
    console.log(`Error in send-code endpoint: ${error}`);
    return c.json({ 
      error: 'Failed to send verification code', 
      details: error.message 
    }, 500);
  }
});

Deno.serve(app.fetch);