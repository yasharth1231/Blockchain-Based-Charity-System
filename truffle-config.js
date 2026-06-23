const path = require("path");

module.exports = {
  // See <http://truffleframework.com/docs/advanced/configuration>
  // for more about customizing your Truffle configuration!
  contracts_build_directory: path.join(__dirname, "build/contracts"),
  networks: {
    development: {
      host: "127.0.0.1",     // Localhost (default: Ganache UI uses 127.0.0.1)
      port: 7545,            // Standard Ganache UI port (check your Ganache settings if different)
      network_id: "5777",       // Any network (default: none)
      gas: 6721975,          // Gas limit (default: 6721975, often sufficient)
      gasPrice: 20000000000, // 20 Gwei (standard, adjust if your local chain needs higher)
      // from: "0x...",       // Account to send txs from (default: the first one)
      // websockets: true     // Enable websockets for faster event listening
    },
    // You can add other networks here, e.g., for Ropsten, Rinkeby, etc.
    // ropsten: {
    //   provider: () => new HDWalletProvider(mnemonic, `https://ropsten.infura.io/v3/YOUR_INFURA_PROJECT_ID`),
    //   network_id: 3,       // Ropsten's id
    //   gas: 5500000,        // Ropsten has a lower block limit than mainnet
    //   confirmations: 2,    // # of confs to wait between deployments. (default: 0)
    //   timeoutBlocks: 200,  // # of blocks before a deployment times out  (minimum/default: 50)
    //   skipDryRun: true     // Skip dry run (useful if you're having problems with a dry run)
    // },
  },

  // Set default mocha options here, use special reporters etc.
  mocha: {
    // timeout: 100000
  },

  // Configure your compilers
  compilers: {
    solc: {
      version: "0.8.20",    // Fetch exact version from solc-bin
      // docker: true,        // Use "0.5.1" you've installed locally with docker (default: false)
      settings: {          // See the solidity docs for advice about optimization and evmVersion
        optimizer: {
          enabled: false, // Set to true for production, false for development for faster compilation
          runs: 200
        },
        evmVersion: "london" // Use a recent EVM version compatible with 0.8.20
      }
    }
  },

  // Truffle DB is currently disabled by default; to enable it, change enabled: false to enabled: true
  //
  // db: {
  //   enabled: false
  // }
};
