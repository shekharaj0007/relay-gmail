# Relay

Relay is a Gmail outreach studio. You write **one message**, paste **many Gmail addresses**, and Relay sends a **private copy to each person**. You do not open Gmail and log in separately for every HR contact.

This repository is the hosted-ready version of that tool. Recipients never create an account. The owner signs in once, connects Gmail once, and then sends campaigns from a browser.

GitHub: [shekharaj0007/relay-gmail](https://github.com/shekharaj0007/relay-gmail)

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/shekharaj0007/relay-gmail)

## The problem it solves

A typical job search or HR follow-up looks like this:

1. Open Gmail and sign in.
2. Write a mail to `john@gmail.com`.
3. Send it.
4. Repeat the same mail for `diva@gmail.com`.
5. Do that again for every other address.

That is slow, easy to mistype, and easy to forget. Putting everyone in To/CC also exposes the full list. Relay keeps the message the same, keeps each inbox private, and turns the whole batch into one request.

## Who it is for

Relay is a **single-owner** tool. It is built for one person who needs to contact many people from their own Gmail account, for example:

- A student or job seeker writing to many HR teams
- A founder sending the same partnership note to several companies
- A coordinator sending a private reminder to a list of mentors or reviewers

It is not a public mailing list, not a marketing blast platform, and not a multi-user SaaS product.

## What you can do today

- Paste many addresses at once, including `Name <email>` and CSV rows
- Personalize with `{{firstName}}`, `{{name}}`, `{{email}}`, and `{{company}}`
- Preview the exact copy each person will receive
- Attach a resume or other files
- Send a separate email to each recipient
- BCC yourself on every send
- Save contacts, templates, and campaign history
- Search contacts and campaigns
- Watch live delivery status
- Retry only failed or skipped addresses
- Export a campaign report as CSV
- Lock a hosted copy with an owner access password

## How it was made

Relay is a full-stack Next.js app.

1. **Interface.** The screens are React pages: Overview, Compose, Contacts, Templates, History, and Settings. The visual system uses a warm paper background, a dark sidebar, and a serif headline so the tool feels like a correspondence desk rather than a generic admin panel.
2. **Recipient parsing.** Pasted text is cleaned into unique email addresses. The parser accepts one email per line, `Diva <diva@gmail.com>`, and CSV columns such as name, email, and company.
3. **Personalization.** Before each send, Relay replaces tokens in the subject and body. If a name is missing, it is inferred from the email address.
4. **Gmail delivery.** The server uses Nodemailer and Gmail SMTP (`smtp.gmail.com`). Authentication uses a Google **App Password**, never the normal Gmail password.
5. **Private sending.** Each recipient is placed in `To` on their own message. Other addresses are not visible.
6. **Live progress.** The send API streams newline-delimited JSON so the Compose screen can show pending, sent, failed, and skipped states while the campaign runs.
7. **Local or hosted storage.** Contacts, templates, campaigns, and uploads live in a `data/` folder, or in `DATA_DIR` when a host disk is attached.
8. **Owner lock.** In production, Relay requires `RELAY_ACCESS_PASSWORD`. A signed HTTP-only cookie keeps the owner signed in. This is what makes a public URL safe enough to use.
9. **Hosting.** `render.yaml` describes a Render Node web service. GitHub holds the source. Render builds with `npm ci && npm run build` and starts with `npm start`.

## Use cases

### Current use cases

- Send the same HR introduction to 20 or 200 Gmail addresses in one sitting
- Personalize the greeting and company name without rewriting the mail
- Attach one resume and deliver it privately to every recruiter
- Keep a reusable HR contact book instead of hunting through old chats
- Follow up only with people whose first mail failed
- Check later who actually received a campaign

### Future use cases

- Scheduled campaigns, so a follow-up goes out two days later
- Reply tracking, so a contact can be marked as responded
- Google OAuth instead of an App Password
- Shared team access with roles, if more than one owner needs the same workspace
- Bounce handling and automatic suppression of invalid addresses
- A/B subject lines for outreach experiments
- Calendar or spreadsheet import for large HR lists
- Delivery analytics over weeks, not just one campaign

Those future items are intentionally out of the current version. The present goal is reliable private sending from one Gmail account.

## Run it locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Local development does not require the owner password. Hosted production does.

## Connect Gmail once

Do **not** use your normal Gmail password, and do not paste any password into chat or into GitHub.

1. Turn on 2-Step Verification for the Google account.
2. Create an App Password named Relay.
3. Open **Settings** in the app, or set `GMAIL_ADDRESS` and `GMAIL_APP_PASSWORD` on the host.
4. Send a test email to yourself.

## Deploy on Render

Netlify is a poor fit here because Relay needs a long-running Node server, SMTP, file uploads, and campaign history. Render can run that Node service.

1. Push this repository to GitHub.
2. In Render, create a **Web Service** or a **Blueprint** from the repo.
3. Use:
   - Build command: `npm ci && npm run build`
   - Start command: `npm start`
   - Health check: `/api/health`
4. Set these environment variables:
   - `RELAY_ACCESS_PASSWORD` — the password you will type on the login screen
   - `RELAY_SESSION_SECRET` — a long random string
   - `GMAIL_ADDRESS` — optional if you prefer to connect Gmail in Settings
   - `GMAIL_APP_PASSWORD` — optional if you prefer to connect Gmail in Settings
   - `FROM_NAME` — optional display name
5. Open the Render URL, sign in with the access password, and send a test email.

Render free services sleep when idle and use an ephemeral disk. Contacts and history can disappear after a restart unless you attach a persistent disk and set `DATA_DIR` to that mount path.

## Environment variables

Copy `.env.example` if you want a local env file. Never commit real secrets.

| Variable | Purpose |
| --- | --- |
| `RELAY_ACCESS_PASSWORD` | Owner login for hosted use |
| `RELAY_SESSION_SECRET` | Signs the login cookie |
| `GMAIL_ADDRESS` | Gmail account that sends the mail |
| `GMAIL_APP_PASSWORD` | Google App Password |
| `FROM_NAME` | Display name on outgoing mail |
| `DATA_DIR` | Folder for contacts, history, and uploads |

## Notes

- A regular Gmail account can usually send about 500 messages a day.
- Relay keeps one Gmail connection open and sends several messages at once. An optional pause is available in Settings if Gmail starts limiting a campaign.
- Use this only for mail you are allowed to send. Do not use it for spam.
- Keep the access password and App Password private.
