# Database Setup for Adishtu Sales App

This document outlines the key database configurations and triggers for the Adishtu Sales App.

## Automatic Profile Creation

When a new user signs up through the application, a profile is automatically created with the role "admin". This is handled by a database trigger.

### How it works:

1. When a new user is created in the `auth.users` table, a trigger automatically creates a corresponding entry in the `profiles` table
2. The profile is created with:
   - The same ID as the auth user
   - The role "admin"
   - A randomly generated access code
   - The user as their own admin (admin_id = user.id)

### Implementation:

Run the `auto_create_admin_profile.sql` script to set up this trigger.

## Merchandiser Profiles

Merchandisers don't need auth accounts. They are created directly in the `profiles` table with:
- Auto-generated UUIDs
- Role "merchandiser"
- An access code for mobile app login
- A reference to the admin who created them

### Implementation:

Run the `fix_merchandiser_profiles.sql` script to set up the database for merchandiser profiles.

## Foreign Key References

All tables in the database that previously referenced `auth.users` now reference the `profiles` table instead. This allows:
1. Merchandisers without auth accounts to be referenced by other tables
2. Users to be deleted from auth.users without violating foreign key constraints

### Implementation:

Run the `fix_all_references.sql` script to update all foreign key references.

## Important Notes

1. **Profile IDs**: For admin users, the profile ID matches their auth.users ID. For merchandisers, the profile ID is a generated UUID.

2. **Access Codes**: All users (admins and merchandisers) have access codes that can be used for mobile app login.

3. **Foreign Keys**: All tables reference the `profiles` table, not the `auth.users` table.

4. **Multi-Tenant**: The `admin_id` column ensures proper data isolation between different admin accounts. 