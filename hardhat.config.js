require("@nomicfoundation/hardhat-toolbox");
require("dotenv").config();

/** @type import('hardhat/config').HardhatUserConfig */
module.exports = {
  solidity: {
    version: "0.8.20",
    settings: {
      optimizer: { enabled: true, runs: 200 },
    },
  },
  networks: {
    localhost: {
      url: process.env.HARDHAT_RPC_URL || "http://127.0.0.1:8545",
    },
    // TODO: Production — replace with permissioned network (Hyperledger Besu IBFT / Quorum)
    // besu: {
    //   url: "https://your-besu-node:8545",
    //   accounts: { mnemonic: "..." }   // or use HSM signer plugin
    // }
  },
  paths: {
    sources: "./contracts",
    tests: "./tests/solidity",
    cache: "./cache",
    artifacts: "./artifacts",
  },
};
