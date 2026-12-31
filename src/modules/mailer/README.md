# Mailer module: mails from one Gmail that only sends

For the AI agent of **another project** that wants to send a mail when a person asks for it. Read only this folder: the module knows nothing of the
application it lives in (Ferrebress, ADR-0062), of its permissions, of its screens nor of what it sends. Copy `src/modules/mailer/` as it is.

## What it does

- **One mail per call:** one sender (with the name the use gives, if any), one recipient, one fixed text, plain and as HTML, and at most one attachment (PDF or image). No queue, no timer, no retry: who asked sees how it ended.
- **Uses are fixed in code** (`MailUse`): id, name, permission (the host checks it), subject, text and kind of attachment. There is no free mail.
- **What it knows is what it says:** `sent` is that Google took it, never that it arrived; `failed`, that it surely did not go out, with a fixed code;
  `unknown`, that Google did not answer or failed itself; `notSent`, that this installation does not send.
- **With `canSend: false` Google is never asked,** whatever keys there are.
- **Hostile text:** only ASCII leaves `buildMessage`. A name cannot add a header, a recipient nor a part.
- **Only `gmail.send`:** it needs a refresh token with that scope alone. Getting it (the consent) is the host's.

## Files and functions

```
shared/types.ts          MailUse<P>, MailState, MailFailure, ShownMail
server/
  mailHost.ts            MailHost (db, fetch, clock, newId, dayStart, limits), MailAccount
  sendMail.ts            sendMail({ ...host, canSend, account }, { use, params, to, targetId, attachment?, askedBy })
                         → { mail } | { refused: notConnected | badAddress | badAttachment | dayLimit }
  readMails.ts           readMails(host, { useId, targetId? }) → ShownMail[], the last one first
  settleMails.ts         settleMails(db, { now, before? }): what was left on its way becomes unknown
  sendThroughGmail.ts    Google's two requests: the access token and the message
  buildMessage.ts        the message, as text
  htmlOf.ts              the text as HTML: only an https address alone on its line is a link
  isMailAddress.ts       one address and nothing else
  mailerFixtures.ts      tests only: an invented Gmail and an in-memory database
migrations/202612311200_mailer_mail.ts
```

## Plugging it in

1. **Migrations:** the host's migrator calls `up(db, tableEnd)`. Merge `MailerTables` into the host's database type.
2. **At start,** before serving: `settleMails(db, { now })`.
3. **The Google project** is the mailbox's own, with the Gmail API on. The host keeps the refresh token out of the database, so it never goes in a backup.
4. **`failure: "cut"`** means that Google no longer honours the permission (revoked, password changed, six months unused): the host forgets the token and says so.
5. **Two taps** of the same request are the host's (an idempotency key). While a mail of one use and target is on its way, the module sends no other.
6. The host's audit treats `to_address`, `subject` and `attachment_name` as personal.

## Table

`mail`: `id`, `use_id`, `target_id`, `to_address`, `subject`, `attachment_name`, `asked_by`, `asked_at`, `state`, `failure`, `ended_at`. Text columns only. Neither the text nor the attachment is kept.
