# SalesTrackLive

**A comprehensive sales management platform by Adishtu Tec Lab**

SalesTrackLive is a powerful sales tracking and management solution designed for businesses to monitor field force activities, manage inventory, track orders, and analyze sales performance in real-time.

## About SalesTrackLive

SalesTrackLive is developed and maintained by **Adishtu Tec Lab**, a technology company specializing in business solutions and digital transformation.

### Key Features:
- **Real-time Field Force Tracking**: Monitor merchandiser activities and locations
- **Inventory Management**: Track product stock levels and movements
- **Order Management**: Process and track customer orders
- **Sales Analytics**: Comprehensive reporting and performance insights
- **Multi-role Access**: Admin, Manager, and Merchandiser roles
- **Mobile-First Design**: Responsive interface for all devices

## Authentication Setup in Supabase

To set up authentication for SalesTrackLive, follow these steps in your Supabase dashboard:

1. **Enable Email/Password Authentication**:
   - Go to the Authentication section in your Supabase dashboard
   - Select "Providers" tab
   - Enable "Email" provider
   - Configure settings for email confirmation and password security

2. **Configure OAuth Providers (Optional)**:
   - In the "Providers" tab, enable Google, GitHub or other providers you want to use
   - Follow the provider-specific instructions to get client IDs and secrets
   - Enter the credentials in your Supabase provider settings
   - Use the redirect URL format: `https://your-domain.com/auth/callback`

3. **Set Up Email Templates**:
   - Go to the "Email Templates" tab
   - Customize the templates for:
     - Confirmation emails
     - Magic link emails
     - Password reset emails
   - Add your company logo and branding

4. **Configure User Profiles Table**:
   - Create a `profiles` table with the following schema:
   ```sql
   create table profiles (
     id uuid references auth.users on delete cascade,
     fullname text,
     email text,
     role text check (role in ('merchandiser', 'distributor', 'manager', 'admin', 'user')),
     phone text,
     region text,
     avatar_url text,
     address text,
     city text,
     state text,
     postal_code text,
     experience_years text,
     education text,
     assigned_area text,
     transport_mode text,
     bank_details text,
     emergency_contact text,
     notes text,
     access_code text,
     created_at timestamp with time zone default timezone('utc'::text, now()) not null,
     updated_at timestamp with time zone default timezone('utc'::text, now()) not null,
     primary key (id)
   );
   ```

5. **Set Up a Trigger for New Users**:
   - Create a trigger function to automatically create a profile for new users:
   ```sql
   create or replace function public.handle_new_user() 
   returns trigger as $$
   begin
     insert into public.profiles (
       id, 
       fullname, 
       email, 
       role
     )
     values (
       new.id, 
       coalesce(new.raw_user_meta_data->>'fullname', new.email), 
       new.email,
       coalesce(new.raw_user_meta_data->>'role', 'user')
     );
     return new;
   end;
   $$ language plpgsql security definer;

   create trigger on_auth_user_created
     after insert on auth.users
     for each row execute procedure public.handle_new_user();
   ```

6. **Configure RLS Policies**:
   - Set up Row Level Security policies to protect your data:
   ```sql
   -- Enable RLS on profiles
   alter table profiles enable row level security;

   -- Allow users to read their own profile
   create policy "Users can view their own profile"
     on profiles for select
     using (auth.uid() = id);

   -- Allow users to update their own profile
   create policy "Users can update their own profile"
     on profiles for update
     using (auth.uid() = id)
     with check (auth.uid() = id);

   -- Allow admins to view all profiles
   create policy "Admins can view all profiles"
     on profiles for select
     using (auth.uid() in (
       select id from profiles where role = 'admin'
     ));
   ```

7. **Environment Variables**:
   - Make sure your application has these environment variables:
   ```
   NEXT_PUBLIC_SUPABASE_URL=your-supabase-url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
   ```

## Running the App

To run the application locally:

```bash
# Install dependencies
npm install

# Run the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
