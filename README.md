# Joven & Janice Wedding Invitation (GitHub Pages)

## 1. Publish on GitHub Pages
1. Create a new repository on github.com (Public).
2. Click **Add file → Upload files** and drag in `index.html`, `gallery.json`, `README.md` and the `media` folder. Click **Commit changes**.
3. Go to **Settings → Pages**. Under *Branch*, choose `main` and `/ (root)`, then **Save**.
4. After a minute your site is live at `https://YOUR-USERNAME.github.io/REPO-NAME/`.

## 2. Turn on the RSVP (free, takes 2 minutes)
1. Sign up at https://formspree.io and click **New Form**.
2. Copy the form URL, like `https://formspree.io/f/abcd1234`.
3. In GitHub, open `index.html` → pencil icon (edit) → replace `https://formspree.io/f/YOUR_FORM_ID` near the bottom with your URL → **Commit changes**.
4. Every RSVP is emailed to you and saved in your Formspree dashboard, where you can view the full guest list and export it as CSV.

## 3. Add prenup photos and videos
1. In GitHub, open the `media` folder → **Add file → Upload files** → drag your photos/videos → **Commit changes**. (Web upload limit is 25 MB per file; compress long videos first.)
2. Open `gallery.json` → pencil icon → list the files, for example:
   ["media/prenup1.jpg", "media/prenup2.jpg", "media/prenup-video.mp4"]
3. **Commit changes.** The gallery updates in about a minute.
