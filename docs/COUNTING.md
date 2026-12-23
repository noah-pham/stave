# Counting lessons

Stave counts how many people open each lesson and how far they get, to learn whether it helps. It doesn't know who they are.

## What is counted

A lesson has six counts per day: opened, started (one step done), a quarter, half and three quarters of the steps, and finished. Finished means the last step is done along with at least three quarters of the steps, so jumping to the end doesn't count.

Each count is sent once per browser. The browser works that out from the progress it already saves for the lesson. Nothing extra is stored on the device, and the request carries no cookie and no id: only the lesson and the stage. The database holds totals per day and lesson, nothing per person.

Someone who clears their browser or uses a second device is counted again. Tapping Next to the end counts as finishing.

## What keeps it safe

- **Lessons never wait for it.** A lost or refused report is ignored.
- **It can't use up the database.** D1's free plan allows 100,000 written rows a day for the whole account, and every query fails after that. Counting stops at 40,000 reports a day (`DAILY_COUNTS` in `worker/reach.ts`), one row each.
- **Bots and abuse.** Known bots, automated browsers and other sites are left out, one address can send 30 reports a minute, and only lessons in the library count. Someone determined could still inflate the totals, so read them as a guide.

## Where to read it

The admin page, `/#/admin`, under Numbers. Days are in UTC.

Without sign-in, run this in the console of the `stave-lessons` database in the Cloudflare dashboard:

```sql
SELECT lesson, SUM(opened), SUM(started), SUM(quarter), SUM(half), SUM(most), SUM(finished)
FROM reach GROUP BY lesson ORDER BY SUM(opened) DESC
```

## Why D1

Workers Analytics Engine is made for this and has its own limit, but reading it needs an API token as another secret, and it keeps data for three months. D1 is already here, keeps totals for good and needs no setup.
