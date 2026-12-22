Folders for people with more projects than fit on one screen. bb keeps drawing its own list of projects and threads; this plugin adds folder headings, a color line per folder and a thin line along each project's threads.

## What you get

- Folders with a name and one of seven colors. Click a folder to close it.
- A closed folder shows how many projects it holds and bb's own status mark if a thread inside is running, failed or unread.
- Projects without threads take one line.
- Projects you leave out of folders stay at the top.
- Folders are the same on every device. Which ones are closed is remembered per device.

## Set it up

Open the plugin's settings, add a folder and pick a folder for each project. Folders show when the sidebar is organized by project: open the ⋯ menu in the thread list, then Organize, then By project.

## Is it safe?

Every bb plugin runs with full access to bb, and bb does not review listings. So do not take our word for it:

- The code is under 500 lines, with no dependencies and no install scripts.
- It makes no network requests, opens no files and starts no processes. A short script in the repository checks this on every change.
- It stores folder names, colors and project ids inside your bb, and nothing else.
- To close folders correctly it reads bb's thread list: which project a thread is in, whether it is pinned and its status. It does not use titles or read messages.
- It never edits projects or threads. Disable or remove it and bb's normal list is back.

## Limits

It relies on the markup of bb's built-in thread list. If a bb update changes that markup, folders stop showing until the plugin is updated and the normal list shows instead.
