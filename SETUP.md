# Floor plan order site: setup

Everything here is free. Orders land in your own Google Drive and Google Sheet, and you get an email for each one.

## Files
- `index.html`: the whole website (one file). Settings are at the top of its script, in `CONFIG`:
  - `name`: business name shown on the site
  - `backend`: the Google script link (step 1 below). Empty = preview mode, nothing is sent.
  - `whatsapp`: your number with country code, digits only (e.g. 9198xxxxxxxx). Shows a WhatsApp button.
  - `videos`: the two sample walkthroughs, as a YouTube video id or a file in `videos/` (under 90 MB each).
- `apps-script/Code.gs`: the free order receiver that runs in your Google account.

## 1. Google script (you do this once, about 5 minutes, easiest on a computer)
1. Open script.google.com, signed in to the Google account that should receive orders. Press **New project**.
2. Delete the sample code and paste all of `Code.gs`. Press **Save**.
3. In the function menu at the top pick **setup**, press **Run**, and allow the permissions it asks for.
   Google warns that the app isn't verified because it's your own script: press **Advanced**, then **Go to project**.
4. Press **Deploy**, then **New deployment**. Type: **Web app**. Execute as: **Me**. Who has access: **Anyone**. Press **Deploy**.
5. Copy the **Web app URL** (it ends with `/exec`) and send it to Claude.

What you get in Drive: a folder **Floor plan orders**, one folder per order (floor plan, room photos, videos, and `order-details.txt`), and a sheet **Floor plan orders** with one row per order. Each finished order also emails you.

Limits on a free Google account: 15 GB Drive space, about 100 emails a day, and about 35 MB per uploaded file (bigger room videos are refused with a message asking for a shorter clip or WhatsApp).

## 2. Hosting (free): GitHub Pages
A public repository with `index.html` at the top, and Pages turned on (Settings > Pages > Deploy from branch > main). The site is then at `https://<github-user>.github.io/<repo>/`. A custom domain can be added later.

GitHub refuses files over 100 MB, so the 136 MB video goes on YouTube (and is embedded) or gets compressed first.

## 3. "Design your home" page (dwellwalk.com/design/)
Customers tap pictures (style, floor, sofa, TV wall, mandir, dining, kitchen, kids' beds, bed wall, shower, toilet, tiles), say who lives there, and get a mood board of their picks at the end.

- **Before the Google script is set up:** the Submit screen says sending is not switched on yet and offers a Copy button. Set up the script before sending the link to anyone.
- **After the Google script is set up:** paste the same `/exec` link into `backend` at the top of `design/design.js` (and `app.js` for orders). Submit then saves each brief into the **Design briefs** tab of the same sheet, with a folder per brief (answers + any pictures they added) and an email to you, and the page shows "Submitted". A "Say hi on Instagram" button opens a chat with @dwellwalk if they want it; nothing opens by itself.
- **Know who answered:** add a short code to the link you send, like `dwellwalk.com/design/?c=tower2b`. It shows in the sheet's "Link code" column and in the copied picks. Don't put the customer's name or address in the link.
- Answers stay on the customer's phone while they go, so they can close the page and continue later.
- Pictures are in `design/img/`, rendered in Blender from `design-tools/` (free, our own models).
