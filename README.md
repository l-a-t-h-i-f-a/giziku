# Catatan Gizi Harian

Web app built with React (Vite) and Firebase (Auth and Firestore) to record clients' daily food intake. An admin enters the data and each client can view their own records in read-only mode.

## Features
- **Admin:** manage client profiles (add, edit, deactivate) and set daily targets for calories, protein, fat, carbohydrates and fiber.
- **Food database (TKPI / DKBM / DBMP / Manual):** search, add, edit and delete items. Bulk-import from **CSV, Excel (.xlsx) or JSON**.
- **Daily meal logs:** choose the client, date and meal (breakfast, snacks, lunch, dinner, other). Pick ingredients and set grams or household measures/exchange units. Add evaluation notes and food photos.
- **Client view (read-only, mobile-friendly):** see meals by date, admin notes, and a recap of totals vs. targets shown as numbers and percentages.

## Firebase setup (one-time)
1. Create a project at https://console.firebase.google.com.
2. **Authentication** → Sign-in method → enable **Email/Password**.
3. **Firestore Database** → create the database (production mode).
4. **Project settings → Your apps → Web app** → copy its config into `.env` (use `.env.example` as the template).
5. Upload the security rules: paste the contents of `firestore.rules` into Firestore → Rules → Publish
   (or run `firebase deploy --only firestore:rules`).
6. **Create the first admin:**
   - Authentication → Users → *Add user* (the admin's email and password).
   - Copy that user's **UID**.
   - Firestore → create the collection `admins` → document ID = **that UID** (any field works, for example `email`).
   - If you sign in before this step, the app shows your UID so you can copy it.

**Temporary registration:** the login page has a "Daftar" link. Every account created there automatically becomes an **admin**, so this is an easy alternative to step 6.

### Removing the registration (once your admin accounts exist)
Every related spot is marked with the comment `REGISTRASI SEMENTARA — HAPUS NANTI`:
1. Delete `src/pages/Register.jsx`.
2. In `src/App.jsx`: delete the `import Register` line, and replace the body of the `Guest()` function with `return <Login />;`.
3. In `firestore.rules`: delete the `allow create` line under `match /admins/{uid}` and change it back to `allow write: if false;`, then **Publish the rules again**. This is the most important step, because until the rules change anyone can still make themselves an admin through the API.

Client accounts are created by the admin from the **Clients** menu (fill in the email and initial password in the client form).

## Running the app
```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production output in dist/
```
Deploy to Firebase Hosting: `npm run build` then `firebase deploy` (`firebase.json` is already configured).

## Importing food data
The file needs one row per food item. Column names are recognized automatically (case-insensitive):

| Field | Accepted column names |
|---|---|
| Name (required) | `nama`, `nama bahan`, `name` |
| Source | `sumber` (TKPI/DKBM/DBMP/Manual). If blank, the default source chosen in the import window is used |
| Category | `kategori`, `kelompok`, `golongan` |
| Code | `kode` |
| Nutrients | `energi`/`kalori`, `protein`, `lemak`, `karbohidrat`/`kh`, `serat` |
| Basis | `basis_gram`: the weight the nutrient values refer to (default 100 g). Example: DKBM 1 exchange unit = 100 g of rice |
| Household measure/exchange unit | `urt` (unit name), `urt_gram` (grams per unit) |
| BDD | `bdd` |

Download the template from the **Import** button. If the source PDF is thick, clean up the extracted data before importing so the nutrient values and units are calculated accurately. Items with the same source + code (or name) are **updated**, not duplicated.

## Technical notes
- Food photos are compressed (max 800 px) and stored directly in the Firestore document, so **Firebase Storage / the Blaze plan is not needed**.
- Collections: `admins`, `clients`, `foods`, `logs`, `dailyNotes`. Each log stores a snapshot of the nutrient values, so editing or deleting a food item does not change existing logs.
- Clients can only read data where `clientUid` matches their own account (enforced by `firestore.rules`).
# giziku
