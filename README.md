# Blockchain-Based Charity System

A decentralized and transparent charity donation platform built on the Ethereum blockchain. The system enables donors to contribute directly to verified nonprofit organizations while ensuring complete transparency, security, and traceability of every transaction through smart contracts.

---

## Overview

Traditional charity platforms often lack transparency, making it difficult for donors to verify how their contributions are utilized. This project leverages blockchain technology to create a secure and trustless environment where every donation is recorded on an immutable ledger.

### Objectives

* Ensure transparency and accountability in charitable donations.
* Eliminate intermediaries and reduce operational costs.
* Enable real-time tracking of donation transactions.
* Build trust between donors and nonprofit organizations.

---

## Features

### Donor Module

* Secure registration and login
* MetaMask wallet integration
* Browse active fundraising campaigns
* Donate ETH directly to campaigns
* View donation history and receipts
* Real-time campaign progress tracking

### Nonprofit Organization (NPO) Module

* Verified organization registration
* Create and manage fundraising campaigns
* Set fundraising goals and deadlines
* Monitor donations in real time
* Export transaction reports
* Campaign analytics dashboard

### Blockchain Features

* Smart contracts developed using Solidity
* Immutable transaction records
* Transparent donation tracking
* Secure peer-to-peer fund transfers
* Reduced dependency on intermediaries

---

## Technology Stack

| Layer                    | Technologies            |
| ------------------------ | ----------------------- |
| Frontend                 | HTML5, CSS3, JavaScript |
| Backend                  | Node.js, Express.js     |
| Blockchain               | Ethereum, Solidity      |
| Smart Contract Framework | Truffle                 |
| Local Blockchain         | Ganache                 |
| Wallet Integration       | MetaMask                |
| Database                 | MySQL                   |
| Web3 Integration         | Web3.js / Ethers.js     |

---

## System Architecture

The platform follows a Hybrid On-Chain and Off-Chain Architecture.

### On-Chain Components

* Donation transactions
* Campaign registration
* Smart contract execution
* Transaction verification

### Off-Chain Components

* User profiles
* Campaign descriptions
* Images and media
* Analytics and reports
* Database records

This architecture ensures scalability while maintaining transparency and security.

---

## Workflow

1. User connects a MetaMask wallet.
2. Donor browses available campaigns.
3. Donor selects a campaign and donates ETH.
4. Smart contract validates the transaction.
5. Transaction is recorded on the Ethereum blockchain.
6. Campaign progress updates automatically.
7. NPO monitors donations through the dashboard.

---

## Screenshots

### Home Page

![Home Page](screenshots/home_page.png)

### Authentication Page

![Authentication Page](screenshots/auth_page.png)

### Donor Dashboard

![Donor Dashboard](screenshots/donor_dashboard.png)

### NPO Dashboard

![NPO Dashboard](screenshots/npo_dashboard.png)

### Campaign Creation

![Campaign Creation](screenshots/create_campaign.png)

---

## Project Structure

```text
Blockchain-Charity-System/
│
├── contracts/
│   ├── Charity.sol
│
├── migrations/
│
├── test/
│
├── src/
│   ├── frontend/
│   ├── backend/
│
├── screenshots/
│   ├── home_page.png
│   ├── auth_page.png
│   ├── donor_dashboard.png
│   ├── npo_dashboard.png
│
├── package.json
├── truffle-config.js
└── README.md
```

---

## Installation

### Clone the Repository

### Install Dependencies

```bash
npm install
```

### Start Ganache

Launch Ganache and create a local Ethereum blockchain.

### Deploy Smart Contracts

```bash
truffle migrate --reset
```

### Run the Application

```bash
npm start
```

---

## Testing

### Unit Testing

```bash
truffle test
```

### Integration Testing

* Frontend ↔ Backend communication
* Backend ↔ Blockchain interaction
* MetaMask ↔ Smart Contract integration

### Security Testing

* Smart contract validation
* Transaction immutability verification
* Unauthorized access prevention

---

## Future Enhancements

* Stablecoin support (USDT, USDC)
* Layer-2 scaling using Polygon
* Mobile application development
* AI-based fraud detection
* NFT donor recognition badges
* Fiat payment integration (UPI, Cards)

---

## Results

* Improved transparency in donation management.
* Secure and immutable transaction storage.
* Real-time campaign monitoring.
* Reduced intermediary costs.
* Enhanced donor trust and accountability.

---

## Contributors

Developed as an academic project to demonstrate the application of Blockchain Technology in Charity and Crowdfunding Systems.

---

## License

This project is developed for educational and research purposes.
