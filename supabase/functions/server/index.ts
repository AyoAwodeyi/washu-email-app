import { Hono } from "npm:hono";
import { cors } from "npm:hono/cors";
import { logger } from "npm:hono/logger";
import * as kv from "./kv_store.tsx";
const app = new Hono();

// Enable logger
app.use('*', logger(console.log));

// Enable CORS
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

// 1. Send verification code endpoint
app.post("/make-server-fa08b3cc/send-code", async (c) => {
  try {
    const { email } = await c.req.json();

    if (!email || !email.includes('@')) {
      return c.json({ error: 'Invalid email address' }, 400);
    }

    const emailLower = email.toLowerCase();
    if (!emailLower.endsWith('@wustl.edu') && !emailLower.endsWith('@washu.edu')) {
      return c.json({ error: 'Only WashU email addresses are allowed (@wustl.edu or @washu.edu)' }, 400);
    }

    const code = Math.floor(100000 + Math.random() * 900000).toString();
    await kv.set(email, code);

    const resendApiKey = Deno.env.get('RESEND_API_KEY');
    
    if (!resendApiKey) {
      console.log('RESEND_API_KEY not found, returning code in response');
      return c.json({ 
        success: true, 
        message: 'Code generated (check console for code)',
        code: code 
      });
    }

    const emailResponse = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: 'onboarding@resend.dev',
        to: email,
        subject: 'Your Verification Code',
        html: `<p>Your code is: <strong>${code}</strong></p>`
      })
    });

    return c.json({ success: true, message: 'Verification code sent' });

  } catch (error) {
    return c.json({ error: 'Failed to send code', details: error.message }, 500);
  }
});

// 2. New Verify code endpoint
app.post("/make-server-fa08b3cc/verify-code", async (c) => {
  try {
    const { email, code } = await c.req.json();

    if (!email || !code) {
      return c.json({ error: 'Email and code are required' }, 400);
    }

    // Retrieve the stored code from KV store
    const storedCode = await kv.get(email);

    if (!storedCode) {
      return c.json({ error: 'Code expired or not found. Please request a new one.' }, 400);
    }

    if (storedCode !== code) {
      return c.json({ error: 'Invalid verification code' }, 400);
    }

    // Success! Delete the code so it can't be used again
    await kv.del(email);

    return c.json({ 
      success: true, 
      message: 'Email verified successfully!' 
    });

  } catch (error) {
    return c.json({ error: 'Verification failed', details: error.message }, 500);
  }
});

Deno.serve(app.fetch);