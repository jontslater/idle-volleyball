# Twitch App Setup Guide

This guide will walk you through setting up a Twitch application for OAuth authentication.

## Step 1: Create a Twitch Developer Account

1. Go to [Twitch Developer Console](https://dev.twitch.tv/console)
2. Sign in with your Twitch account
3. If you don't have a developer account, you'll be prompted to create one

## Step 2: Register a New Application

1. Click on "Register Your Application" or go to the Applications section
2. Fill in the application details:
   - **Name**: Idle Volleyball (or your preferred name)
   - **OAuth Redirect URLs**: 
     - Development: `http://localhost:3000/auth/twitch/callback`
     - Production: `https://yourdomain.com/auth/twitch/callback`
   - **Category**: Game
   - **Description**: Idle volleyball game for Twitch streamers and viewers

3. Click "Create"

## Step 3: Get Your Credentials

After creating the application, you'll see:
- **Client ID**: A unique identifier for your app
- **Client Secret**: A secret key (keep this secure!)

## Step 4: Configure Environment Variables

### Backend (.env)

Add these to your `backend/.env` file:

```env
TWITCH_CLIENT_ID=your-client-id-here
TWITCH_CLIENT_SECRET=your-client-secret-here
TWITCH_REDIRECT_URI=http://localhost:3000/auth/twitch/callback
```

### Frontend (.env)

Add this to your `frontend/.env` file:

```env
VITE_TWITCH_CLIENT_ID=your-client-id-here
```

## Step 5: OAuth Scopes

The application currently requests the following scope:
- `user:read:email` - To get the user's email address

You can modify the scope in `backend/src/routes/auth.ts` if you need additional permissions.

## Step 6: Testing

1. Start your backend server: `cd backend && npm run dev`
2. Start your frontend server: `cd frontend && npm run dev`
3. Navigate to `http://localhost:3000`
4. Click "Login with Twitch"
5. You should be redirected to Twitch's authorization page
6. After authorizing, you'll be redirected back to the app

## Production Setup

For production:

1. Update the OAuth Redirect URL in your Twitch app to your production domain
2. Update the `TWITCH_REDIRECT_URI` in your backend `.env`
3. Make sure your production domain is using HTTPS (required by Twitch)

## Troubleshooting

### "Invalid redirect URI"
- Make sure the redirect URI in your Twitch app matches exactly what's in your `.env` file
- Check for trailing slashes or protocol mismatches (http vs https)

### "Invalid client"
- Verify your Client ID and Client Secret are correct
- Make sure you're using the right credentials for the right environment

### CORS errors
- Ensure your `FRONTEND_URL` in backend `.env` matches your frontend URL
- Check that CORS is properly configured in `backend/src/index.ts`

## Security Notes

- **Never commit** your `.env` files to version control
- Keep your Client Secret secure
- Use different applications for development and production
- Regularly rotate your Client Secret if it's compromised

