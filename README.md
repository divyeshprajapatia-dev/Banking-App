# Vault - Local Banking Application

Welcome to Vault, a beautiful, modern local banking application built with ASP.NET Core 8.0 Web API and a pristine Vanilla JS/HTML/CSS frontend.

This application stores all data locally in a `database.json` file, so there is no complex database setup required!

## Features

### For Administrative Users
- **Global Overview**: View a list of all registered users in the system and their current balances.
- **Global Audit**: View a master ledger of *all* transactions occurring across the entire platform.

### For Regular Users
- **Account Management**: Register a new account and log in securely.
- **Dashboard**: View your current real-time balance.
- **Transactions**:
  - **Deposit**: Add virtual funds to your account.
  - **Withdraw**: Remove virtual funds from your account (cannot exceed your balance).
  - **Transfer**: Send funds directly to another user by providing their User ID.
- **Transaction History**: View a detailed, chronological list of all your deposits, withdrawals, and transfers.

## How to Run the Application

1. **Prerequisites**: Ensure you have the [.NET 8.0 SDK](https://dotnet.microsoft.com/en-us/download/dotnet/8.0) installed on your machine.
2. **Open Terminal/PowerShell**: Navigate to the `LocalBankingApp` directory.
   ```bash
   cd c:\Users\divye\OneDrive\Projects\LocalBankingApp
   ```
3. **Run the App**:
   ```bash
   dotnet run
   ```
4. **Open in Browser**: The terminal will output a URL (usually `http://localhost:5000` or `https://localhost:5001`). Open this URL in your web browser. 
*(Note: As we configured `app.UseDefaultFiles()` and `app.UseStaticFiles()`, navigating to the root URL will automatically serve the banking web interface).*

## Default Administrator Account

Upon the very first run, the system automatically creates a `database.json` file and provisions a default Administrator account so you can access the admin features immediately.

- **Username**: `admin`
- **Password**: `adminpassword`

*(Note: If you wish to test user features, simply click the "Register" button on the login screen to create a new regular user account.)*

## Architecture

- **Backend**: C# ASP.NET Core Web API
  - Controllers handle routing and HTTP requests (`AuthController`, `UserController`, `AdminController`).
  - A thread-safe `DatabaseService` handles reading and writing to the local `database.json`.
- **Frontend**: Vanilla Javascript (`wwwroot/js/app.js`), HTML5, and pure CSS (`wwwroot/css/styles.css`).
  - Utilizes modern Glassmorphism UI design.
  - Uses `fetch` API to communicate with the C# backend.
  - Uses `sessionStorage` to keep users logged in across page reloads.

## Troubleshooting

- **Port in Use**: If `dotnet run` fails stating the port is in use, you can modify `Properties/launchSettings.json` to change the `applicationUrl` to a different port (e.g., `http://localhost:5005`).
- **Data Reset**: If you ever want to completely reset the application data, simply delete the `database.json` file in the project directory, and the app will generate a fresh one on the next startup.
