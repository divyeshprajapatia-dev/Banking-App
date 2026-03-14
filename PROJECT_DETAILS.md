# Vault - Project Documentation

## 📌 Project Overview
**Vault** is a modern, lightweight local banking application built for simplicity, speed, and elegance. Designed as a standalone platform, it provides a full suite of banking features—from peer-to-peer transfers to administrative auditing—all without the overhead of a traditional database system. It utilizes a local JSON-based storage engine, making it exceptionally easy to deploy and test.

---

## 🚀 Key Features

### 👤 For Regular Users
*   **Secure Authentication**: Streamlined registration and login system.
*   **Personal Dashboard**: Real-time balance updates at a glance.
*   **Fund Management**:
    *   **Deposits**: Easily add virtual funds to your account.
    *   **Withdrawals**: Securely remove funds (with automatic balance verification).
*   **Peer-to-Peer Transfers**: Direct fund transfers to other users using unique User IDs.
*   **Transaction Archives**: A complete, searchable history of all personal financial activity.

### 🛡️ For Administrative Users
*   **User Oversight**: Comprehensive list of all registered users and their current liquidity.
*   **Global Audit Engine**: A master ledger providing full transparency into every transaction on the platform.
*   **Automated Provisioning**: Self-initializing administrative credentials for immediate control.

---

## 🛠️ Technology Stack
Vault leverages a cutting-edge, high-performance tech stack:

*   **Backend Core**: [ASP.NET Core](https://dotnet.microsoft.com/en-us/apps/aspnet) (High-performance, cross-platform Web API).
*   **Frontend Engine**: 
    *   **HTML5 & CSS3**: Clean structure with a premium **Glassmorphism** UI design.
    *   **Vanilla JavaScript**: Responsive interaction without the bloat of heavy frameworks.
*   **Data Persistence**: Thread-safe **JSON Storage** (Local file-based system for zero-config deployment).
*   **Architecture Pattern**: Service-oriented architecture with Singleton data management and RESTful API endpoints.

---

## 🏗️ Architecture & Flow
1.  **Client-Side**: The browser serves a modern single-page interface that communicates with the API via the modern `fetch` interface.
2.  **API Layer**: ASP.NET Controllers (`Auth`, `User`, `Admin`) handle incoming requests, validate tokens, and manage business logic.
3.  **Data Service**: A thread-safe `DatabaseService` manages a shared lock on the `database.json` file, ensuring data integrity during concurrent operations.
4.  **Security**: Utilizes `sessionStorage` for state management and server-side validation for all financial movements.

---

## 🗺️ Future Roadmap
We are constantly looking to evolve Vault. Future updates will include:

- [ ] **Advanced Security**: Transition to JWT (JSON Web Tokens) and Argon2 password hashing.
- [ ] **Real-time Notifications**: Integrated **SignalR** for instant transaction alerts.
- [ ] **Multi-Currency Support**: Dynamic exchange rates and foreign currency handling.
- [ ] **Admin Analytics**: Visual dashboards for monitoring system-wide growth and trends.
- [ ] **Savings Goals**: User-defined targets with automatic round-up features.

---

## ⚙️ Quick Setup Guide
1.  **Clone/Download** the repository.
2.  Ensure you have the **.NET 10.0 SDK** (or latest) installed.
3.  Run the command: `dotnet run`
4.  Navigate to the provided `localhost` URL in your browser.
5.  Log in as **admin** (Password: `adminpassword`) to explore administrative features!
