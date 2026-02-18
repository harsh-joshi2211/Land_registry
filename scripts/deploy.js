/**
 * @file deploy.js
 * @description Deploy LandRegistry.sol to local Hardhat network.
 *              Writes the contract address to backend/.env and prints it.
 *
 * Usage:
 *   npx hardhat run scripts/deploy.js --network localhost
 */
const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  console.log("Deploying LandRegistry with account:", deployer.address);
  console.log("Account balance:", (await hre.ethers.provider.getBalance(deployer.address)).toString());

  const LandRegistry = await hre.ethers.getContractFactory("LandRegistry");
  const registry = await LandRegistry.deploy();
  await registry.waitForDeployment();

  const contractAddress = await registry.getAddress();
  console.log("LandRegistry deployed to:", contractAddress);

  // Write contract address to .env if it exists (append/replace CONTRACT_ADDRESS)
  const envPath = path.resolve(__dirname, "..", ".env");
  if (fs.existsSync(envPath)) {
    let envContent = fs.readFileSync(envPath, "utf8");
    if (envContent.includes("CONTRACT_ADDRESS=")) {
      envContent = envContent.replace(/CONTRACT_ADDRESS=.*/, `CONTRACT_ADDRESS=${contractAddress}`);
    } else {
      envContent += `\nCONTRACT_ADDRESS=${contractAddress}\n`;
    }
    fs.writeFileSync(envPath, envContent);
    console.log("Updated .env with CONTRACT_ADDRESS");
  }

  // Write ABI to backend for runtime use
  const artifactPath = path.resolve(
    __dirname,
    "..",
    "artifacts",
    "contracts",
    "LandRegistry.sol",
    "LandRegistry.json"
  );
  const backendAbiDir = path.resolve(__dirname, "..", "backend", "config");
  if (!fs.existsSync(backendAbiDir)) {
    fs.mkdirSync(backendAbiDir, { recursive: true });
  }
  if (fs.existsSync(artifactPath)) {
    const artifact = JSON.parse(fs.readFileSync(artifactPath, "utf8"));
    fs.writeFileSync(
      path.join(backendAbiDir, "LandRegistryABI.json"),
      JSON.stringify(artifact.abi, null, 2)
    );
    console.log("Wrote ABI to backend/config/LandRegistryABI.json");
  }

  // Also write a deploy info file
  const deployInfo = {
    address: contractAddress,
    deployer: deployer.address,
    network: hre.network.name,
    deployedAt: new Date().toISOString(),
  };
  fs.writeFileSync(
    path.resolve(__dirname, "..", "deploy-info.json"),
    JSON.stringify(deployInfo, null, 2)
  );
  console.log("Deploy info saved to deploy-info.json");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
