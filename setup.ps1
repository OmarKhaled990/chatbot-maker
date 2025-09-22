# Chatbot Platform Setup Script
Write-Host "Chatbot Platform - Simple Setup" -ForegroundColor Cyan
Write-Host "==================================" -ForegroundColor Cyan

# Check if we're in the right directory
if (-not (Test-Path "package.json")) {
    Write-Host "Please run this script from the chatbot-platform directory" -ForegroundColor Red
    exit 1
}

Write-Host "Found project files" -ForegroundColor Green

# Create .env file if it doesn't exist
if (-not (Test-Path "server\.env")) {
    Write-Host "Creating environment file..." -ForegroundColor Yellow
    Copy-Item "server\env.example" "server\.env"
    Write-Host "Created server\.env file" -ForegroundColor Green
    Write-Host "Please edit server\.env and update the configuration" -ForegroundColor Yellow
} else {
    Write-Host "Environment file already exists" -ForegroundColor Green
}

# Create database directory
if (-not (Test-Path "server\data")) {
    New-Item -ItemType Directory -Path "server\data" -Force | Out-Null
    Write-Host "Created database directory" -ForegroundColor Green
} else {
    Write-Host "Database directory already exists" -ForegroundColor Green
}

Write-Host ""
Write-Host "Setup completed!" -ForegroundColor Green
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Cyan
Write-Host "1. Install Node.js and npm on your system" -ForegroundColor White
Write-Host "2. Run: npm run install-all" -ForegroundColor White
Write-Host "3. Edit server\.env with your configuration" -ForegroundColor White
Write-Host "4. Run: npm run dev" -ForegroundColor White