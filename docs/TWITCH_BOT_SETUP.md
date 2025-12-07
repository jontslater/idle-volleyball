# Twitch Bot Setup Guide

This guide explains how to set up the Twitch chat bot for matchmaking queues.

## Overview

The Twitch bot allows viewers to join matchmaking queues via chat commands. Players can queue for 1v1, 2v2, 3v3, 4v4, or 5v5 matches.

## Commands

- `!queue 1v1` (or `!q 1v1`) - Join 1v1 queue
- `!queue 2v2` (or `!q 2v2`) - Join 2v2 queue
- `!queue 3v3` (or `!q 3v3`) - Join 3v3 queue
- `!queue 4v4` (or `!q 4v4`) - Join 4v4 queue
- `!queue 5v5` (or `!q 5v5`) - Join 5v5 queue
- `!leave` (or `!unqueue`) - Leave current queue
- `!queuestatus` (or `!qs`) - Check queue status

## Setup Steps

### 1. Create a Twitch Account for the Bot

1. Create a new Twitch account (or use an existing one)
2. This account will be the bot that joins chat channels

### 2. Get OAuth Token

1. Go to https://twitchapps.com/tmi/
2. Click "Connect" and authorize the application
3. Copy the OAuth token (starts with `oauth:`)

### 3. Configure Environment Variables

Add these to your `backend/.env` file:

```env
TWITCH_BOT_USERNAME=your-bot-username
TWITCH_OAUTH_TOKEN=oauth:your-oauth-token-here
TWITCH_CHANNELS=channel1,channel2,channel3
```

**Notes:**
- `TWITCH_BOT_USERNAME`: The Twitch username of your bot account
- `TWITCH_OAUTH_TOKEN`: The OAuth token from step 2
- `TWITCH_CHANNELS`: Comma-separated list of channel names (without #) where the bot should listen

### 4. Restart the Backend Server

After adding the environment variables, restart your backend server:

```bash
cd backend
npm run dev
```

You should see:
```
✅ Connected to Twitch chat as your-bot-username
```

## How It Works

1. **User Registration**: Players must first register via the web app (Twitch OAuth login)
2. **Player Creation**: Players need to create a character in the web app
3. **Queue Commands**: Players can use chat commands to join queues
4. **Auto-Matchmaking**: When a queue fills, teams are automatically balanced and a match starts
5. **Real-time Updates**: Queue status is broadcast via Socket.io to connected web clients

## Team Balancing

When a queue fills, players are automatically assigned to teams based on their total stats (power + speed + jump + technique + stamina). The system attempts to balance teams so matches are fair.

## API Endpoints

The queue system also has REST API endpoints:

- `GET /api/queue/status?type=1v1` - Get queue status
- `POST /api/queue/join` - Join a queue (requires auth)
- `POST /api/queue/leave` - Leave a queue (requires auth)
- `GET /api/queue/check/:playerId` - Check if player is in queue

## Socket.io Events

Real-time queue updates are broadcast via Socket.io:

- `queue:update` - Queue status changed
- `match:started` - Match is starting (queue filled)

## Troubleshooting

### Bot Not Connecting

- Verify OAuth token is correct (must start with `oauth:`)
- Check that bot username is correct
- Ensure channel names are correct (no # prefix, lowercase)

### Commands Not Working

- Verify user has registered via web app
- Check that user has created a player character
- Ensure bot is connected (check server logs)

### Queue Not Filling

- Check queue status with `!queuestatus`
- Verify players are using correct command format
- Ensure match type is valid (1v1, 2v2, 3v3, 4v4, 5v5)

## Security Notes

- The bot only responds to commands from registered users
- Players must authenticate via Twitch OAuth to use the web app
- Queue commands verify player ownership before allowing joins

