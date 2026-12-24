# Email dashboard

A website dashboard for compliance alerts. When a group is flagged as non-compliant, the dashboard finds a time when the group's members can meet and emails each of them a calendar invite.

This is a demo. The people, calendars, alerts and emails are all mock data, and no email is really sent.

## How it works

1. **Trigger an alert.** A button raises a non-compliance alert for a group. It stands in for a check that would run at the end of the day.
2. **Pick a time.** The dashboard compares the members' calendars and suggests three times. If no time suits everyone, it suggests the ones that the fewest people would miss.
3. **Send the invite.** The meeting appears on the schedule, and one invite per person appears in a mock outbox.
4. **Change the meeting.** Edit the time, length or people by hand, or ask the chatbot, for example "Move it to 3 PM tomorrow". Changes apply right away and can be undone.

## Status

- [x] Dashboard interface with mock data (built, not yet in this repository)
- [ ] Add the dashboard code to this repository
- [ ] Connect the chatbot to an AI model. Until then it follows simple requests using fixed rules.

## Built with

Next.js, React and TypeScript.
