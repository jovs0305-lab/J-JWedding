# Joven & Janice Wedding Invitation

The public invitation is published with GitHub Pages:

**https://jovs0305-lab.github.io/J-JWedding/**

The site includes a guest RSVP form and a prenup photo gallery. Guests can submit their reply and total guest count (including themselves). Only the couple’s authorized Supabase account can view RSVP details or upload and remove photos.

## Connect the backend

The front end is deployed, but the RSVP database and photo storage will not be active until a Supabase project is connected:

1. Create a Supabase project.
2. In the Supabase **SQL Editor**, run the contents of [`supabase-setup.sql`](supabase-setup.sql).
3. In **Authentication → Users**, create an account for the couple. Copy that user’s ID, then run this in the SQL Editor:

   ```sql
   insert into public.wedding_admins (user_id)
   values ('PASTE_THE_AUTH_USER_ID_HERE')
   on conflict do nothing;
   ```

4. Open **Project Settings → API** in Supabase. Copy the project URL and the public anon/publishable key into [`config.js`](config.js):

   ```js
   window.WEDDING_SUPABASE = {
     url: "https://YOUR_PROJECT_ID.supabase.co",
     anonKey: "YOUR_SUPABASE_ANON_KEY"
   };
   ```

5. Commit the updated `config.js` to the `main` branch. GitHub Pages will redeploy the connected RSVP form and gallery.

The browser key is public by design. **Never add a Supabase `service_role` or secret key to this repository.** Database row-level security limits public visitors to RSVP inserts and public photo viewing; only user IDs explicitly listed in `wedding_admins` can read RSVPs or manage photos. Uploaded prenup photos are public on the invitation. The storage bucket accepts JPG, PNG, and WebP files up to 10 MB each.

## Couple’s admin tools

Once configured, open the **Couple’s photo & RSVP manager** below the RSVP form and sign in with the Supabase account created above. The manager lists replies and allows the couple to upload or remove photos.
