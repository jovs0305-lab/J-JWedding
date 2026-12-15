# Joven & Janice Wedding Invitation

The public invitation is published with GitHub Pages:

**https://jovs0305-lab.github.io/J-JWedding/**

The site includes a guest RSVP form and a prenup photo gallery. Guests can submit their reply and total guest count (including themselves). Only the couple’s authorized Supabase account can view RSVP details or upload and remove photos.

## Supabase backend

The invitation is connected to its Supabase project through [`config.js`](config.js). The RSVP database and prenup gallery require the following setup in the Supabase dashboard:

1. In the Supabase **SQL Editor**, run the contents of [`supabase-setup.sql`](supabase-setup.sql).
2. In **Authentication → Users**, create an account for the couple. Copy that user’s ID, then run this in the SQL Editor:

   ```sql
   insert into public.wedding_admins (user_id)
   values ('PASTE_THE_AUTH_USER_ID_HERE')
   on conflict do nothing;
   ```

The Supabase publishable key in `config.js` is public by design. **Never add a Supabase `service_role` or secret key to this repository.** Database row-level security limits public visitors to RSVP inserts and public photo viewing; only user IDs explicitly listed in `wedding_admins` can read RSVPs or manage photos. Uploaded prenup media is public on the invitation. The storage bucket accepts JPG, PNG, and WebP photos up to 10 MB and MP4 videos up to 50 MB each. Re-run `supabase-setup.sql` after pulling changes to update an existing bucket's allowed file types and size limit.

## Couple’s admin tools

Once configured, open the **Couple’s photo & RSVP manager** below the RSVP form and sign in with the Supabase account created above. The manager lists replies and allows the couple to upload or remove photos.
