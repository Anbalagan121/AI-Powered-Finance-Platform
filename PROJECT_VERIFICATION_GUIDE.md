
# Final Year Viva Handbook & Verification Guide

This document is your "cheat sheet" for the final project review. It covers what to say, what to show, and how the system works.

---

## 🎯 Part 1: Viva Preparation (What to Say)

### 1. Feature Summaries (Student Friendly)
*   **Email Alert:** "I implemented a background job that checks every hour if spending exceeds 80% of the budget. If it does, it sends an email automatically using the Resend API."
*   **Receipt Scanning:** "Users can upload a receipt image. The system uses Google Gemini AI to read the text, extract amount and date, and automatically saves it to the database so users don't have to type."
*   **AI Insights:** "Instead of just showing charts, I integrated GenAI to read transaction history and provide personalized financial advice in plain English."
*   **Budget Tracking:** "Users set a monthly limit. The system tracks expense progress in real-time and provides visual health indicators (Green/Yellow/Red)."

### 2. My Contribution ("What did YOU do?")
"My role in building this project included:
1.  **Database Design:** I designed the schema in Prisma to link Users, Accounts, and Transactions efficiently.
2.  **AI Integration:** I wrote the logic to send receipt images to Google Gemini and parse the JSON response.
3.  **Backend Logic:** I built the Server Actions in Next.js to handle secure data, ensuring money is deducted correctly using database transactions.
4.  **UI/UX:** I created the dashboard components to be responsive and interactive."

### 3. Unique Selling Points (USPs)
*   **Automated Data Entry:** Most finance apps require manual typing. Mine uses AI to auto-fill details from receipts.
*   **Proactive vs Reactive:** Standard apps just show history. My app proactively sends emails *before* you overspend.

### 4. Tech Stack Explanation (Beginner Friendly)
"I used:
*   **Next.js:** A full-stack framework that handles both the Frontend (UI) and Backend (API) in one project.
*   **Supabase (PostgreSQL):** A secure, scalability-ready database to store user records.
*   **Prisma ORM:** A tool that lets me write simple JavaScript code to interact with the complex SQL database.
*   **Google Gemini AI:** The intelligence layer that processes images and generates insights."

---

## 🔍 Part 2: Reality Check (Real vs Demo)

| Feature | Status | Explanation |
| :--- | :--- | :--- |
| **Database** | ✅ **REAL** | All data is saved to Supabase Postgres. |
| **Receipt Scan** | ✅ **REAL** | Actual image is sent to Google AI and parsed. |
| **Email Sending** | ✅ **REAL** | Uses Resend API to deliver actual emails. |
| **Cron Job** | ✅ **REAL** | Inngest runs the check every hour. |
| **Simulate Alert** | ⚠️ **DEMO** | The specific button "Simulate Alert" is a helper for the viva to *show* the email feature without waiting 1 hour. |

---

## 🚀 Part 3: Live Demo Guide (How to Show)

### A. Email Alert (Safe Demo)
**Goal:** Show email functionality instantly.
1.  Go to Dashboard > "Monthly Budget" card.
2.  Click **"Simulate Alert"**.
3.  Show the toast notification and Console Log (`[DEMO MODE]...`).
4.  (Optional) Open your email to show the received alert.

### B. Receipt Scanning (Proof)
**Goal:** Prove data is really being saved.
1.  Click "Scan Receipt" and upload an image.
2.  Wait for success toast.
3.  **Point to the "Recent Transactions" list** – the new entry appears instantly.
4.  Show Console: `[DB INSERT] Transaction Saved...` with the specific ID.

### C. Architecture Diagram
Draw this on the whiteboard if asked:
`User UI` → `Next.js Server` → `AI (Gemini)` → `Database (Prisma)`

---

## 🛠 Part 4: Technical Reference

### Database Tables (Prisma)
Run `npx prisma studio` to view.
*   **User:** `clerkUserId` (Auth), `email`
*   **Account:** `balance`, `type`
*   **Transaction:** `amount`, `category`, `receiptUrl` (The core data)
*   **Budget:** `amount`, `lastAlertSent` (For logic)

### Error Handling
If asked "What if it fails?", show the `console.error` logs in the code.
*   "I added explicit error logging (e.g., `[ERROR] [RECEIPT SCAN]`) to track failures without crashing the app."
